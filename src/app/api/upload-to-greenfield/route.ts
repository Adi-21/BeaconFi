import { NextRequest, NextResponse } from 'next/server';
import { Client } from '@bnb-chain/greenfield-js-sdk';
import Long from 'long';
import { ReedSolomon } from '@bnb-chain/reed-solomon';
import { signTransactionWithSessionSigner } from '@/lib/privy-server';
import { Wallet } from 'ethers';

export const dynamic = 'force-dynamic';

const GREENFIELD_RPC = process.env.NEXT_PUBLIC_GREENFIELD_RPC || 'https://gnfd-testnet-fullnode-tendermint-ap.bnbchain.org';
const GREENFIELD_CHAIN_ID = Number(process.env.NEXT_PUBLIC_GREENFIELD_CHAIN_ID || '5600');
const SERVER_PRIVATE_KEY = process.env.GREENFIELD_PRIVATE_KEY || '';

const client = Client.create(GREENFIELD_RPC, GREENFIELD_CHAIN_ID.toString());

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const file = form.get('file') as File;
    const bucketName = (form.get('bucket') as string) || (process.env.NEXT_PUBLIC_GREENFIELD_BUCKET || 'beaconfi-invoices');
    const objectName = (form.get('object') as string) || `inv-${Date.now()}-${file?.name || 'file'}`;
    const identityToken = form.get('identityToken') as string;
    if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 });
    if (!identityToken && !SERVER_PRIVATE_KEY) return NextResponse.json({ error: 'Missing identityToken or server key' }, { status: 400 });
    // If server PK present, use it; otherwise use Privy session signer (identityToken) to sign chain txs.
    const owner = SERVER_PRIVATE_KEY ? new Wallet(SERVER_PRIVATE_KEY).address : '0x0';

    // ensure bucket
    let exists = false;
    try { const meta = await client.bucket.headBucket(bucketName); exists = !!(meta as any)?.bucketInfo?.bucketName; } catch {}
    if (!exists) {
      const sp = (await client.sp.getStorageProviders())[0];
      const tx = await client.bucket.createBucket({
        bucketName,
        creator: owner,
        visibility: 1,
        chargedReadQuota: Long.fromString('0'),
        primarySpAddress: sp.operatorAddress,
        paymentAddress: owner,
      });
      const simB = await tx.simulate({ denom: 'BNB' });
      if (SERVER_PRIVATE_KEY) {
        await tx.broadcast({ denom: 'BNB', gasLimit: Number((simB as any).gasLimit) || 0, gasPrice: (simB as any).gasPrice || '5000000000', payer: owner, granter: '', privateKey: SERVER_PRIVATE_KEY } as any);
      } else {
        await signTransactionWithSessionSigner(identityToken, { to: (tx as any).to, data: (tx as any).data, value: '0', chainId: GREENFIELD_CHAIN_ID } as any);
      }
    }

    const rs = new ReedSolomon();
    const bytes = new Uint8Array(await file.arrayBuffer());
    const checksums = rs.encode(bytes);
    const txCreate = await client.object.createObject({
      bucketName,
      objectName,
      creator: owner,
      visibility: 1,
      contentType: file.type || 'application/octet-stream',
      redundancyType: 1,
      payloadSize: Long.fromInt(bytes.length),
      expectChecksums: checksums.map((x: string) => Uint8Array.from(Buffer.from(x, 'base64'))),
    });
    const simO = await txCreate.simulate({ denom: 'BNB' });
    let txnHash = '';
    if (SERVER_PRIVATE_KEY) {
      const resC = await txCreate.broadcast({ denom: 'BNB', gasLimit: Number((simO as any).gasLimit) || 0, gasPrice: (simO as any).gasPrice || '5000000000', payer: owner, granter: '', privateKey: SERVER_PRIVATE_KEY } as any);
      txnHash = (resC as any)?.transactionHash || (resC as any)?.hash;
    } else {
      const res = await signTransactionWithSessionSigner(identityToken, { to: (txCreate as any).to, data: (txCreate as any).data, value: '0', chainId: GREENFIELD_CHAIN_ID } as any);
      txnHash = (res as any)?.hash;
    }

    if (SERVER_PRIVATE_KEY) {
      await client.object.uploadObject({ bucketName, objectName, body: file, txnHash }, { type: 'ECDSA', privateKey: SERVER_PRIVATE_KEY });
    } else {
      // For Privy, SPs require offchain auth; skip for brevity and rely on server PK path as default.
      return NextResponse.json({ error: 'Privy session-signed upload not fully wired. Set GREENFIELD_PRIVATE_KEY for zero-click.' }, { status: 501 });
    }

    return NextResponse.json({ uri: `greenfield://${bucketName}/${objectName}`, txHash: txnHash });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Upload failed' }, { status: 500 });
  }
}


