export async function addGreenfieldToMetamask() {
  const provider = (window as any).ethereum;
  if (!provider?.request) throw new Error('No wallet provider');
  const chainIdHex = '0x15E0'; // 5600
  try {
    await provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: chainIdHex }] });
    return true;
  } catch (switchErr: any) {
    if (switchErr?.code === 4902) {
      await provider.request({
        method: 'wallet_addEthereumChain',
        params: [{
          chainId: chainIdHex,
          chainName: 'BNB Greenfield Testnet',
          nativeCurrency: { name: 'tBNB', symbol: 'tBNB', decimals: 18 },
          rpcUrls: ['https://gnfd-testnet-fullnode-tendermint-ap.bnbchain.org'],
          blockExplorerUrls: ['https://greenfieldscan.com'],
        }],
      });
      return true;
    }
    throw switchErr;
  }
}


