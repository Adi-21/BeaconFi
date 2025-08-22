/*
  Fund the Faucet with BEE and USDC so anyone can claim.
  Requirements:
  - NEXT_PUBLIC_RPC_URL
  - PRIVATE_KEY_OWNER
  - NEXT_PUBLIC_BEE_TOKEN_ADDRESS
  - NEXT_PUBLIC_STABLECOIN_ADDRESS
  - NEXT_PUBLIC_FAUCET_ADDRESS
*/

const { JsonRpcProvider, Wallet, Contract, parseUnits } = require('ethers');
require('dotenv').config();

const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL;
const PRIVATE_KEY = process.env.PRIVATE_KEY_OWNER;
const BEE_ADDRESS = process.env.NEXT_PUBLIC_BEE_TOKEN_ADDRESS;
const USDC_ADDRESS = process.env.NEXT_PUBLIC_STABLECOIN_ADDRESS;
const FAUCET_ADDRESS = process.env.NEXT_PUBLIC_FAUCET_ADDRESS;

const beeAbi = require('../src/lib/contracts/abis/MockERC20.json').abi;
const usdcAbi = require('../src/lib/contracts/abis/MockERC20.json').abi;
const faucetAbi = [
  { inputs: [{ name: 'token', type: 'address' }, { name: 'amount', type: 'uint256' }], name: 'deposit', outputs: [], stateMutability: 'nonpayable', type: 'function' },
];

// Default funding amounts (change via env if desired)
const BEE_AMOUNT = process.env.FAUCET_BEE_AMOUNT || '1000000'; // 1,000,000 BEE
const USDC_AMOUNT = process.env.FAUCET_USDC_AMOUNT || '1000000'; // 1,000,000 USDC

async function main() {
  if (!RPC_URL || !PRIVATE_KEY || !BEE_ADDRESS || !USDC_ADDRESS || !FAUCET_ADDRESS) {
    throw new Error('Missing required env vars. Please set NEXT_PUBLIC_RPC_URL, PRIVATE_KEY_OWNER, NEXT_PUBLIC_BEE_TOKEN_ADDRESS, NEXT_PUBLIC_STABLECOIN_ADDRESS, NEXT_PUBLIC_FAUCET_ADDRESS');
  }

  const provider = new JsonRpcProvider(RPC_URL);
  const wallet = new Wallet(PRIVATE_KEY, provider);

  const bee = new Contract(BEE_ADDRESS, beeAbi, wallet);
  const usdc = new Contract(USDC_ADDRESS, usdcAbi, wallet);
  const faucet = new Contract(FAUCET_ADDRESS, faucetAbi, wallet);

  const beeAmount = parseUnits(BEE_AMOUNT, 18);
  const usdcAmount = parseUnits(USDC_AMOUNT, 6);

  console.log('Funder:', wallet.address);
  console.log('Faucet:', FAUCET_ADDRESS);

  // Ensure we have balances; if token supports mint(address,uint256), mint to owner
  try {
    const ownerBee = await bee.balanceOf(wallet.address);
    if (ownerBee < beeAmount && bee.mint) {
      console.log(`Minting ${BEE_AMOUNT} BEE to owner...`);
      const tx = await bee.mint(wallet.address, beeAmount);
      await tx.wait();
    }
  } catch (_) {}
  try {
    const ownerUsdc = await usdc.balanceOf(wallet.address);
    if (ownerUsdc < usdcAmount && usdc.mint) {
      console.log(`Minting ${USDC_AMOUNT} USDC to owner...`);
      const tx = await usdc.mint(wallet.address, usdcAmount);
      await tx.wait();
    }
  } catch (_) {}

  // Approve faucet to pull tokens
  console.log(`Approving faucet for ${BEE_AMOUNT} BEE...`);
  let tx = await bee.approve(FAUCET_ADDRESS, beeAmount);
  await tx.wait();
  console.log('Approved BEE');

  console.log(`Approving faucet for ${USDC_AMOUNT} USDC...`);
  tx = await usdc.approve(FAUCET_ADDRESS, usdcAmount);
  await tx.wait();
  console.log('Approved USDC');

  // Deposit into faucet (transfersFrom owner -> faucet)
  console.log('Depositing BEE into faucet...');
  tx = await faucet.deposit(BEE_ADDRESS, beeAmount);
  await tx.wait();
  console.log('Deposited BEE');

  console.log('Depositing USDC into faucet...');
  tx = await faucet.deposit(USDC_ADDRESS, usdcAmount);
  await tx.wait();
  console.log('Deposited USDC');

  // Log final faucet balances
  const faucetBee = await bee.balanceOf(FAUCET_ADDRESS);
  const faucetUsdc = await usdc.balanceOf(FAUCET_ADDRESS);
  console.log('Faucet balances:', {
    bee: faucetBee.toString(),
    usdc: faucetUsdc.toString(),
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});


