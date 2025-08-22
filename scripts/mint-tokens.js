const { ethers } = require('ethers');
require('dotenv').config();

// Import ABIs
const MockERC20ABI = require('../src/lib/contracts/abis/MockERC20.json').abi;

// Configuration from environment variables
const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL;
const CHAIN_ID = process.env.NEXT_PUBLIC_DEFAULT_CHAIN_ID || 97;

// Contract addresses
const BEE_TOKEN_ADDRESS = process.env.NEXT_PUBLIC_BEE_TOKEN_ADDRESS;
const USDC_ADDRESS = process.env.NEXT_PUBLIC_STABLECOIN_ADDRESS;

// Owner private key
const OWNER_PRIVATE_KEY = process.env.PRIVATE_KEY_OWNER;

// Mint amounts (in wei - adjust as needed)
const BEE_MINT_AMOUNT = ethers.parseEther('10000000'); // 10 million BEE tokens
const USDC_MINT_AMOUNT = ethers.parseUnits('10000000', 6); // 10 million USDC (6 decimals)

async function mintTokens() {
  try {
    console.log('🚀 Starting token minting script...\n');

    // Validate environment variables
    if (!OWNER_PRIVATE_KEY) {
      throw new Error('OWNER_PRIVATE_KEY not found in environment variables');
    }
    if (!BEE_TOKEN_ADDRESS) {
      throw new Error('NEXT_PUBLIC_BEE_TOKEN_ADDRESS not found in environment variables');
    }
    if (!USDC_ADDRESS) {
      throw new Error('NEXT_PUBLIC_STABLECOIN_ADDRESS not found in environment variables');
    }

    // Setup provider and wallet
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const wallet = new ethers.Wallet(OWNER_PRIVATE_KEY, provider);
    const ownerAddress = wallet.address;

    console.log('📋 Configuration:');
    console.log(`   Network: Avalanche Fuji Testnet (Chain ID: ${CHAIN_ID})`);
    console.log(`   Owner Address: ${ownerAddress}`);
    console.log(`   BEE Token: ${BEE_TOKEN_ADDRESS}`);
    console.log(`   USDC Token: ${USDC_ADDRESS}`);
    console.log(`   BEE Amount: ${ethers.formatEther(BEE_MINT_AMOUNT)} tokens`);
    console.log(`   USDC Amount: ${ethers.formatUnits(USDC_MINT_AMOUNT, 6)} tokens\n`);

    // Create contract instances
    const beeContract = new ethers.Contract(BEE_TOKEN_ADDRESS, MockERC20ABI, wallet);
    const usdcContract = new ethers.Contract(USDC_ADDRESS, MockERC20ABI, wallet);

    // Check if owner has minting rights
    console.log('🔍 Checking minting permissions...');
    
    try {
      const beeOwner = await beeContract.owner();
      const usdcOwner = await usdcContract.owner();
      
      console.log(`   BEE Token Owner: ${beeOwner}`);
      console.log(`   USDC Token Owner: ${usdcOwner}`);
      
      if (beeOwner.toLowerCase() !== ownerAddress.toLowerCase()) {
        console.log('   ⚠️  Warning: Owner address is not the BEE token owner');
      }
      if (usdcOwner.toLowerCase() !== ownerAddress.toLowerCase()) {
        console.log('   ⚠️  Warning: Owner address is not the USDC token owner');
      }
    } catch (error) {
      console.log('   ⚠️  Could not verify token ownership (this is normal for some contracts)');
    }

    // Get current balances
    console.log('\n💰 Current balances:');
    try {
      const beeBalance = await beeContract.balanceOf(ownerAddress);
      const usdcBalance = await usdcContract.balanceOf(ownerAddress);
      
      console.log(`   BEE: ${ethers.formatEther(beeBalance)} tokens`);
      console.log(`   USDC: ${ethers.formatUnits(usdcBalance, 6)} tokens`);
    } catch (error) {
      console.log('   Could not fetch current balances');
    }

    // Mint BEE tokens
    console.log('\n🪙 Minting BEE tokens...');
    try {
      const beeTx = await beeContract.mint(ownerAddress, BEE_MINT_AMOUNT);
      console.log(`   Transaction hash: ${beeTx.hash}`);
      
      const beeReceipt = await beeTx.wait();
      console.log(`   ✅ BEE minting successful! Gas used: ${beeReceipt.gasUsed.toString()}`);
    } catch (error) {
      console.log(`   ❌ BEE minting failed: ${error.message}`);
    }

    // Mint USDC tokens
    console.log('\n💵 Minting USDC tokens...');
    try {
      const usdcTx = await usdcContract.mint(ownerAddress, USDC_MINT_AMOUNT);
      console.log(`   Transaction hash: ${usdcTx.hash}`);
      
      const usdcReceipt = await usdcTx.wait();
      console.log(`   ✅ USDC minting successful! Gas used: ${usdcReceipt.gasUsed.toString()}`);
    } catch (error) {
      console.log(`   ❌ USDC minting failed: ${error.message}`);
    }

    // Get updated balances
    console.log('\n💰 Updated balances:');
    try {
      const newBeeBalance = await beeContract.balanceOf(ownerAddress);
      const newUsdcBalance = await usdcContract.balanceOf(ownerAddress);
      
      console.log(`   BEE: ${ethers.formatEther(newBeeBalance)} tokens`);
      console.log(`   USDC: ${ethers.formatUnits(newUsdcBalance, 6)} tokens`);
    } catch (error) {
      console.log('   Could not fetch updated balances');
    }

    console.log('\n🎉 Bsc Testnet token minting script completed!');

  } catch (error) {
    console.error('\n❌ Script failed:', error.message);
    process.exit(1);
  }
}

// Run the script
if (require.main === module) {
  mintTokens();
}

module.exports = { mintTokens }; 