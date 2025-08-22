'use client';

import { WagmiProvider, useChainId, useSwitchChain } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RainbowKitProvider } from '@rainbow-me/rainbowkit';
import { config } from '@/lib/wagmi/config';
import { type ReactNode } from 'react';
import '@rainbow-me/rainbowkit/styles.css';
import { useEffect } from 'react';

const queryClient = new QueryClient();

interface Web3ProviderProps {
  children: ReactNode;
}

export function Web3Provider({ children }: Web3ProviderProps) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider>
          <EnsureBscChain />
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
} 

function EnsureBscChain() {
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (chainId && chainId !== 97) {
      try {
        switchChain({ chainId: 97 });
      } catch (e) {
        // ignore; user may reject
      }
    }
  }, [chainId, switchChain]);

  return null;
}