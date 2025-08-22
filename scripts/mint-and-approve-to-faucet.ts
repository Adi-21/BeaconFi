import { JsonRpcProvider, Wallet, Contract, parseUnits } from "ethers";
import * as dotenv from "dotenv";
import beeAbi from "../src/lib/contracts/abis/MockERC20.json";
import usdcAbi from "../src/lib/contracts/abis/MockERC20.json";

dotenv.config();

const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL!;
const PRIVATE_KEY = process.env.PRIVATE_KEY_OWNER!;
const BEE_ADDRESS = process.env.NEXT_PUBLIC_BEE_TOKEN_ADDRESS!;
const USDC_ADDRESS = process.env.NEXT_PUBLIC_STABLECOIN_ADDRESS!;
const FAUCET_ADDRESS = process.env.NEXT_PUBLIC_FAUCET_ADDRESS!;

// Set the amount to mint and approve (as string, e.g., "1000000")
const BEE_AMOUNT = "9999000000";
const USDC_AMOUNT = "9999000000";

async function main() {
  const provider = new JsonRpcProvider(RPC_URL);
  const wallet = new Wallet(PRIVATE_KEY, provider);

  // Mint BEE
  const bee = new Contract(BEE_ADDRESS, beeAbi.abi, wallet);
  const beeDecimals = 18;
  const beeAmount = parseUnits(BEE_AMOUNT, beeDecimals);
  console.log(`Minting ${BEE_AMOUNT} BEE to ${wallet.address}...`);
  let tx = await bee.mint(wallet.address, beeAmount);
  await tx.wait();
  console.log(`Minted BEE. Tx: ${tx.hash}`);

  // Approve BEE to Faucet (full 1,000,000 BEE)
  console.log(`Approving Faucet to spend ${BEE_AMOUNT} BEE...`);
  tx = await bee.approve(FAUCET_ADDRESS, beeAmount);
  await tx.wait();
  console.log(`Approved BEE. Tx: ${tx.hash}`);

  // Mint USDC
  const usdc = new Contract(USDC_ADDRESS, usdcAbi.abi, wallet);
  const usdcDecimals = 6;
  const usdcAmount = parseUnits(USDC_AMOUNT, usdcDecimals);
  console.log(`Minting ${USDC_AMOUNT} USDC to ${wallet.address}...`);
  tx = await usdc.mint(wallet.address, usdcAmount);
  await tx.wait();
  console.log(`Minted USDC. Tx: ${tx.hash}`);

  // Approve USDC to Faucet (full 1,000,000 USDC)
  console.log(`Approving Faucet to spend ${USDC_AMOUNT} USDC...`);
  tx = await usdc.approve(FAUCET_ADDRESS, usdcAmount);
  await tx.wait();
  console.log(`Approved USDC. Tx: ${tx.hash}`);

  console.log("Done!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
}); 