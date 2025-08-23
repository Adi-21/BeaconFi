## BeaconFi Frontend — Architecture and Developer Guide

This document provides a thorough, high‑signal overview of the BeaconFi frontend codebase, how it is wired to BSC Testnet and BNB Greenfield, key flows, configuration, and common troubleshooting steps.

### Tech stack
- **Next.js 14** (App Router)
- **React 18**, **TypeScript**
- **Tailwind CSS** with a Binance palette (`#F0B90B` as primary)
- **Wagmi + Viem** for onchain interactions
- **RainbowKit** for wallet UI (wrapped by Privy login where needed)
- **Privy** for authentication and session signers (zero‑click tx flows)
- **BNB Greenfield JS SDK** for decentralized storage

### Networks
- Default EVM network: **BSC Testnet** (chainId 97)
- Storage network: **BNB Greenfield Testnet** (chainId 5600)

---

## Repository layout (frontend only)

- `src/app/`
  - `layout.tsx` and `globals.css`: global wrappers and CSS variables
  - `page.tsx`: public landing page and role selection
  - `dashboard/*`: supplier, LP, owner dashboards and nested pages
  - `api/*`: Next.js API routes (server) used for uploads, session signer utilities, and tx preparation

- `src/components/`
  - `providers/`
    - `WagmiProvider.tsx`: Wagmi/RainbowKit/Privy client setup
    - `Web3Provider.tsx`: app-level provider, includes chain auto‑switch to BSC Testnet
  - Business UIs under `borrow/`, `invoice/`, `repay/`, `contracts/`, `dashboard/`, `ui/`

- `src/hooks/`
  - Core hooks for contracts, invoices, staking, session signer, and Greenfield
  - Notable:
    - `useSessionSigner.ts`: batch & single zero‑click tx helpers (Privy session signers)
    - `useOneClick*` hooks: higher‑level, pre‑batched workflows
    - `useGreenfieldUpload.ts`: client‑side Greenfield upload flow

- `src/lib/`
  - `wagmi/config.ts`: chain configuration (BSC Testnet)
  - `contracts/abis/*.json`: ABIs
  - `contracts/config.ts`: deployed addresses per network
  - `greenfield/`: Greenfield client + helpers
    - `client.ts`: `Client.create()` and `getStorageProviders()`
    - `metamask.ts`: helper to suggest Greenfield chain to MetaMask
  - `privy-server.ts`: server‑side Privy client helpers

- `scripts/`: Node scripts for minting, funding Faucet, granting roles, etc.

---

## Environment variables

Set these in `.env.local` (Next.js) or `.env` as appropriate.

- Wallet/auth
  - `NEXT_PUBLIC_PRIVY_APP_ID`
  - `NEXT_PUBLIC_RPC_URL` (BSC Testnet RPC)

- Greenfield
  - `NEXT_PUBLIC_USE_GREENFIELD=true` to enable Greenfield UI paths
  - `NEXT_PUBLIC_GREENFIELD_RPC=https://gnfd-testnet-fullnode-tendermint-ap.bnbchain.org`
  - `NEXT_PUBLIC_GREENFIELD_CHAIN_ID=5600`
  - `NEXT_PUBLIC_GREENFIELD_BUCKET=<your-bucket>` (used by upload UI)

- Optional/advanced
  - `PINATA_JWT` (if using IPFS upload route)
  - `NEXT_PUBLIC_LOGS_LOOKBACK_BLOCKS=30000` (reduce noisy `eth_getLogs`)

Note: Contract addresses live in `src/lib/contracts/config.ts` and must match your BSC Testnet deployments.

---

## Styling and theming

Tailwind tokens in `globals.css` set primary to Binance yellow `#F0B90B`. Avoid hard‑coded colors in components; prefer the theme tokens or Tailwind classes already mapped to that palette.

---

## Providers and client wiring

- `src/components/providers/WagmiProvider.tsx`
  - Creates the Wagmi client bound to **BSC Testnet (97)**
  - Configures RainbowKit chains and Privy integration

- `src/components/providers/Web3Provider.tsx`
  - Wraps the app with Wagmi + RainbowKit UI
  - `EnsureBscChain` auto‑switches the user to BSC Testnet on mount to prevent chain mismatch

- `src/lib/wagmi/config.ts`
  - Central BSC Testnet chain config and transports

---

## Contracts and addresses

- ABIs: `src/lib/contracts/abis/*.json`
- Addresses per network: `src/lib/contracts/config.ts`
  - Includes `STAKING`, `LENDING_POOL`, `INVOICE_NFT`, `BORROW_REGISTRY`, and token addresses (`BEE`, `USDC`) for BSC Testnet

All hooks/components import addresses from this config to avoid drift.

---

## Auth and session signers (Privy)

- `src/app/layout.tsx` wires the `PrivyProvider` with `defaultChain=97` and appearance matching the theme.
- `src/hooks/useSessionSigner.ts`
  - Provides `executeSeamlessTransaction` and `executeSeamlessBatchTransactions`
  - Defaults to `chainId: 97` and uses Privy session signers for zero‑click flows where possible

If the user is not authorized for a given action, Privy will prompt one‑time; afterwards transactions can be executed server‑side or with session signer permissions as designed.

---

## API routes (server)

Located under `src/app/api/*`:

- `upload-to-ipfs/route.ts` — Uploads a file to Pinata. Expects `PINATA_JWT`. Hardened to return `401` when unauthorized.
- `upload-to-greenfield/route.ts` — Server path for zero‑click Greenfield uploads (if used in your branch). Uses server key or session signer identity to sign Greenfield txs.
- `grant-role/route.ts` — Utility route to grant roles on `InvoiceNFT`. Uses ethers v6 providers and BSC Testnet.
- `prepare-batch-*.ts` — Prepares batch transactions for borrow/repay/stake using session signers. Summaries include network labels (BSC Testnet).
- `session-signer/route.ts`, `test-session-signer/route.ts` — Diagnostics for Privy session signer setup.

All routes run on the server; anything requiring secrets (e.g., Pinata, server wallets) must remain here.

---

## Core hooks

This is a partial list of the most important hooks:

- `useLendingPool.ts`, `useBorrow.ts`, `useRepay.ts`
  - Encapsulate LendingPool interactions: approve, deposit, borrow, repay

- `useInvoice.ts`, `useInvoiceNFT.ts`
  - Invoice creation, metadata handling, event queries
  - `useInvoiceNFT.ts` bounds `getLogs` with a configurable look‑back to avoid RPC rate limits

- `useStaking.ts`, `useStakingHistory.ts`
  - Staking flows and history on BSC Testnet

- `useOneClick*` hooks
  - Opinionated flows for zero‑click or reduced‑click experiences combining multiple steps

- `useGreenfieldUpload.ts`
  - Handles the full client‑side Greenfield flow:
    1) Ensures OffChainAuth keypair is generated and uploaded to SPs
    2) Ensures bucket exists (creates on chain if needed)
    3) Calculates Reed‑Solomon checksums and calls `createObject`
    4) Polls for object metadata visibility
    5) Uploads data to the SP via EDDSA

  Implementation notes:
  - Client: `greenfieldClient` from `src/lib/greenfield/client.ts`
  - OffChainAuth: `genOffChainAuthKeyPairAndUpload` with `sps: [{ address, endpoint }]` derived from SP list
  - Head calls: `headBucket(bucketName)`, `headObject(bucketName, objectName)`
  - Checksums: `bytesFromBase64` from the SDK + Reed‑Solomon
  - Upload: `object.uploadObject(..., { type: 'EDDSA', domain, seed, address })`

---

## Greenfield client and helpers

- `src/lib/greenfield/client.ts`
  - `Client.create(GREENFIELD_RPC, GREENFIELD_CHAIN_ID)`
  - `getStorageProviders()` filters the SP list and returns viable providers

- `src/lib/greenfield/metamask.ts`
  - Helper to add Greenfield Testnet to MetaMask

---

## UI components and theming

- All shared UI components live under `src/components/ui/*`
- Dashboard cards and tables are in `src/components/dashboard/*`
- Invoice, borrow, staking, repay flows each have their own components directory

Theme tokens are preferred over raw color codes. The primary color is Binance yellow.

---

## Scripts

Under `scripts/`:
- `mint-tokens*.js/ts` — Mint test tokens to a wallet
- `fund-faucet.js` — Mint/approve and deposit BEE/USDC into the Faucet contract
- `grant-roles.ts` — Grant `MINTER_ROLE` or other roles to contracts as needed

Run with Node 18+ or bun, depending on the script and your environment.

---

## Running locally

1) Ensure env vars are set (see above)
2) Install deps
   - Using npm: `npm i`
   - Using bun (recommended with Greenfield SDK): `bun install`
3) Start dev server: `npm run dev` or `bun run dev`
4) Open the app at `http://localhost:3000`

Build: `npm run build` (Next.js)

---

## Deployment (Vercel)

1) Push to a Git provider and import the repo into Vercel
2) Set the same environment variables in Vercel project settings
3) Ensure `NEXT_PUBLIC_*` values do not expose secrets; server secrets (e.g., `PINATA_JWT`) should be regular, non‑public envs
4) Trigger a deployment

Static assets (e.g., intro videos) should be placed under `public/` and referenced by absolute paths (e.g., `/intro.mp4`).

---

## Error handling and troubleshooting

- “Chain ID 5115 is not supported”
  - Ensure all providers and hooks use `chainId: 97` (BSC Testnet). This is already handled in providers and session signer hooks.

- Faucet empty / minting fails
  - Use `scripts/fund-faucet.js` to mint and deposit Faucet liquidity.

- `eth_getLogs` too large or rate limited
  - `useInvoiceNFT.ts` limits the look‑back; tune `NEXT_PUBLIC_LOGS_LOOKBACK_BLOCKS`.

- Pinata “Not Authorized”
  - Ensure `PINATA_JWT` is present; the upload route will 401 with a clear error if missing.

- Greenfield OffChainAuth errors
  - The flow requests account access, switches to chain 5600 if necessary, then generates keys. Make sure the Greenfield account is funded (DCellar → Transfer In) and the page can call `window.ethereum`.

- “Requested account/method has not been authorized” (Privy)
  - The first call may require user consent. After one‑time approval, session signers enable zero‑click tx flows.

---

## Security notes

- Do not expose server wallets or third‑party keys in `NEXT_PUBLIC_*` variables
- Keep heavy on‑chain privileges (e.g., minting, role grants) in server routes or scripts
- Validate all user inputs server‑side where applicable

---

## Glossary

- BEE: Rebranded ERC‑20 utility token used in staking and testing flows
- Session Signer: A Privy concept allowing server‑authorized signatures without user popups for a bounded period
- Greenfield: BNB Chain’s decentralized storage layer used for invoice documents (metadata on chain 5600)

---

## Quick reference (paths)

- Providers: `src/components/providers/*`
- Wagmi chain: `src/lib/wagmi/config.ts`
- Contracts: `src/lib/contracts/*`
- Greenfield: `src/lib/greenfield/*`, `src/hooks/useGreenfieldUpload.ts`
- APIs: `src/app/api/*`
- Dashboards: `src/app/dashboard/*`
- Styles: `src/app/globals.css`

If you need deeper details on a specific flow, search for the corresponding hook/component and follow the call sites from the dashboard pages.


