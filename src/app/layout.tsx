'use client';

import { Inter } from "next/font/google";
import "./globals.css";
import { Web3Provider } from "@/components/providers/Web3Provider";
import { ReactNode } from 'react';
import { WagmiProvider } from '../components/providers/WagmiProvider';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { PrivyProvider } from '@privy-io/react-auth';

const inter = Inter({ subsets: ["latin"] });

const bscTestnet = {
  id: 97,
  name: 'BSC Testnet',
  rpcUrls: {
    default: { http: ['https://data-seed-prebsc-1-s1.bnbchain.org:8545/'] },
    public: { http: ['https://data-seed-prebsc-1-s1.bnbchain.org:8545/'] },
  },
  blockExplorers: {
    default: { name: 'BscScan Testnet', url: 'https://testnet.bscscan.com' },
  },
  nativeCurrency: {
    name: 'Binance Coin',
    symbol: 'tBNB',
    decimals: 18,
  },
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning className={inter.className}>
        <PrivyProvider
          appId={process.env.NEXT_PUBLIC_PRIVY_APP_ID || "cmd45wlum039ql20myccjcwpv"}
          config={{
            loginMethods: ['email'],
            appearance: {
              theme: 'light',
              accentColor: '#F0B90B',
            },
            supportedChains: [bscTestnet],
            // Ensure proper user isolation
            defaultChain: bscTestnet,
            embeddedWallets: {
              createOnLogin: 'users-without-wallets',
              showWalletUIs: true, // Enable wallet confirmation modals
            },
            // Use embedded wallets instead of session signers for now
            // sessionSigners: {
            //   enabled: true,
            // },
          }}
        >
        <WagmiProvider>
          <Web3Provider>
            {children}
            <ToastContainer
              position="top-right"
              autoClose={5000}
              hideProgressBar={false}
              newestOnTop={false}
              closeOnClick
              rtl={false}
              pauseOnFocusLoss
              draggable
              pauseOnHover
              theme="light"
            />
          </Web3Provider>
        </WagmiProvider>
        </PrivyProvider>
      </body>
    </html>
  );
}
