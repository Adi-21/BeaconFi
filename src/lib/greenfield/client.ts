import { Client } from '@bnb-chain/greenfield-js-sdk';

// Reads from env (provide sensible defaults for testnet)
const GREENFIELD_RPC = process.env.NEXT_PUBLIC_GREENFIELD_RPC || 'https://gnfd-testnet-fullnode-tendermint-ap.bnbchain.org';
const GREENFIELD_CHAIN_ID = process.env.NEXT_PUBLIC_GREENFIELD_CHAIN_ID || '5600';

export const greenfieldClient = Client.create(GREENFIELD_RPC, GREENFIELD_CHAIN_ID);

export const getStorageProviders = async () => {
  const sps = await greenfieldClient.sp.getStorageProviders();
  return (sps ?? []).filter((sp: any) => sp?.description?.moniker !== 'QATest');
};


