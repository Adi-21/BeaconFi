import { useCallback, useState } from 'react';
import { greenfieldClient, getStorageProviders } from '@/lib/greenfield/client';
import { bytesFromBase64 } from '@bnb-chain/greenfield-js-sdk';
import Long from 'long';
import { ReedSolomon } from '@bnb-chain/reed-solomon';

export function useGreenfieldUpload() {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ensureOffChainAuth = useCallback(async (address: string, provider?: any) => {
    const sps = await getStorageProviders();
    const sp = sps?.[0];
    if (!sp) throw new Error('No storage provider available');
    // Use wallet for signing (window.ethereum)
    // Expire in 5 days
    const wallet = provider || (window as any).ethereum;
    try { await wallet?.request?.({ method: 'eth_requestAccounts' }); } catch (_) {}
    // Ensure Greenfield chain is active
    const chainIdHex = '0x15E0';
    try {
      await wallet?.request?.({ method: 'wallet_switchEthereumChain', params: [{ chainId: chainIdHex }] });
    } catch (err: any) {
      if (err?.code === 4902) {
        try {
          await wallet.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: chainIdHex,
              chainName: 'BNB Greenfield Testnet',
              nativeCurrency: { name: 'tBNB', symbol: 'tBNB', decimals: 18 },
              rpcUrls: ['https://gnfd-testnet-fullnode-tendermint-ap.bnbchain.org'],
              blockExplorerUrls: ['https://greenfieldscan.com'],
            }],
          });
        } catch (_) {}
      }
    }
    const res = await greenfieldClient.offchainauth.genOffChainAuthKeyPairAndUpload({
      sps: (sps || []).map((p: any) => ({ address: p.operatorAddress, endpoint: p.endpoint })),
      chainId: Number(process.env.NEXT_PUBLIC_GREENFIELD_CHAIN_ID || '5600'),
      expirationMs: 5 * 24 * 60 * 60 * 1000,
      domain: window.location.origin,
      address,
    }, wallet);
    const seed = (res as any)?.seedString ?? (res as any)?.seed;
    return { seed, sp };
  }, []);

  const upload = useCallback(async (params: {
    owner: string;
    bucketName: string;
    objectName: string;
    file: File;
    visibility?: number; // 0 public_read, 1 private
    provider?: any;
  }) => {
    setIsUploading(true);
    setError(null);
    try {
      const { owner, bucketName, objectName, file } = params;
      const visibility = params.visibility ?? 1; // private by default

      // Ensure account exists on Greenfield (must have tBNB transferred in)
      try {
        await greenfieldClient.account.getAccount(owner);
      } catch (e: any) {
        throw new Error('Your Greenfield account is not initialized on chain 5600. Transfer a small amount of tBNB to Greenfield (DCellar → Transfer In), then try again.');
      }

      const { seed, sp } = await ensureOffChainAuth(owner, params.provider);

      // Ensure bucket exists; if not, create it
      let bucketExists = false;
      try {
        const meta = await greenfieldClient.bucket.headBucket(bucketName);
        bucketExists = !!meta?.bucketInfo?.bucketName;
      } catch (_) {}

      if (!bucketExists) {
        const createBucketTx = await greenfieldClient.bucket.createBucket({
          bucketName,
          creator: owner,
          visibility,
          chargedReadQuota: Long.fromString('0'),
          primarySpAddress: sp.operatorAddress,
          paymentAddress: owner,
        });
        const sim = await createBucketTx.simulate({ denom: 'BNB' });
        await createBucketTx.broadcast({
          denom: 'BNB',
          gasLimit: Number(sim.gasLimit),
          gasPrice: sim.gasPrice || '5000000000',
          payer: owner,
          granter: '',
        });
      }

      // Prepare checksums for object
      const rs = new ReedSolomon();
      const bytes = new Uint8Array(await file.arrayBuffer());
      const expectChecksums = rs.encode(bytes);

      const createObjectTx = await greenfieldClient.object.createObject({
        bucketName,
        objectName,
        creator: owner,
        visibility,
        contentType: file.type || 'application/octet-stream',
        redundancyType: 1, // EC
        payloadSize: Long.fromInt(bytes.length),
        expectChecksums: expectChecksums.map((x: string) => bytesFromBase64(x)),
      });
      const simObj = await createObjectTx.simulate({ denom: 'BNB' });
      const txRes = await createObjectTx.broadcast({
        denom: 'BNB',
        gasLimit: Number(simObj.gasLimit),
        gasPrice: simObj.gasPrice || '5000000000',
        payer: owner,
        granter: '',
      });

      const txnHash = (txRes as any)?.transactionHash || (txRes as any)?.hash;

      // Wait until object metadata is visible (avoid race with SP)
      for (let i = 0; i < 10; i++) {
        try {
          const head = await greenfieldClient.object.headObject(bucketName, objectName);
          if (head?.objectInfo?.objectName) break;
        } catch (_) {}
        await new Promise((res) => setTimeout(res, 1500));
      }

      // Upload to SP
      await greenfieldClient.object.uploadObject({
        bucketName,
        objectName,
        body: file,
        txnHash,
      }, {
        type: 'EDDSA',
        domain: window.location.origin,
        seed,
        address: owner,
      });

      return { bucketName, objectName, uri: `greenfield://${bucketName}/${objectName}` };
    } catch (e: any) {
      let message = e?.message || 'Greenfield upload failed';
      if (message.includes('not been authorized') || e?.code === 4001) {
        message = 'Signature request was rejected. Please approve the Privy/Wallet popup to continue.';
      }
      setError(message);
      throw new Error(message);
    } finally {
      setIsUploading(false);
    }
  }, [ensureOffChainAuth]);

  return { upload, isUploading, error };
}


