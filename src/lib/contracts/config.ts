import { type Address } from 'viem';
import stakingAbi from '../../lib/contracts/abis/Staking.json';
import lendingPoolAbi from '../../lib/contracts/abis/LendingPool.json';
import invoiceNFTAbi from '../../lib/contracts/abis/InvoiceNFT.json';
import mockERC20Abi from '../../lib/contracts/abis/MockERC20.json';
import borrowRegistryAbi from '../../lib/contracts/abis/BorrowRegistry.json';


// These addresses will be updated after deployment for citrea
export const CONTRACT_ADDRESSES = {
  STAKING: '0x749eC2d29dd848DF5665Bc0F1AEDFF2F319b85d8' as Address,
  LENDING_POOL: '0x091564da837331575cED4FE995A2F52BceBCe62E' as Address,
  INVOICE_NFT: '0x9B60E37F3B1468eC277a3eDe9FCe4b79F405D7F4' as Address,
  BEE_TOKEN: '0x1E882986155F0164eF4243E1D5D876E561C7CC1f' as Address,
  USDC: '0x0dD51695b4df9Ca5abc175aa15F8b8758443Acb3' as Address,
  BORROW_REGISTRY: '0x017f7D1cCCa1d6D35389f1DD58c5E19D5c25bD27' as Address,
} as const;

export const CONTRACT_ABIS = {
  STAKING: stakingAbi.abi,
  LENDING_POOL: lendingPoolAbi.abi,
  INVOICE_NFT: invoiceNFTAbi.abi,
  MOCK_ERC20: mockERC20Abi.abi,
  BORROW_REGISTRY: borrowRegistryAbi.abi,
} as const;

export const SUPPORTED_CHAINS = [
  {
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
  },
] as const;