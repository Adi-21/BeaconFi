'use client';

import { WagmiProvider as WagmiProviderV2, createConfig, http } from 'wagmi';
import { type ReactNode } from 'react';

// BSC Testnet chain config
const bscTestnet = {
  id: 97,
  name: 'BSC Testnet',
  network: 'bsc-testnet',
  nativeCurrency: {
    name: 'Binance Coin',
    symbol: 'tBNB',
    decimals: 18,
  },
  rpcUrls: {
    default: { http: ['https://data-seed-prebsc-1-s1.bnbchain.org:8545/'] },
    public: { http: ['https://data-seed-prebsc-1-s1.bnbchain.org:8545/'] },
  },
  blockExplorers: {
    default: { name: 'BscScan Testnet', url: 'https://testnet.bscscan.com' },
  },
};

const config = createConfig({
  chains: [bscTestnet],
  transports: {
    [bscTestnet.id]: http('https://data-seed-prebsc-1-s1.bnbchain.org:8545/'),
  },
});

export function WagmiProvider({ children }: { children: ReactNode }) {
  return <WagmiProviderV2 config={config}>{children}</WagmiProviderV2>;
} 