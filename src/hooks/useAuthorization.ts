/**
 * Custom hook for Solana Mobile Wallet Adapter authorization
 * Provides authorizeSession function to reuse existing sessions
 */

import { useCallback } from 'react';
import * as SecureStore from 'expo-secure-store';
import { PublicKey } from '@solana/web3.js';
import { getCurrentCluster } from '../utils/getCluster';

function base64ToUint8Array(base64: string): Uint8Array {
  const base64Clean = base64.replace(/[^A-Za-z0-9+/]/g, '');
  
  if (typeof atob !== 'undefined') {
    const binaryString = atob(base64Clean);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  } else {
    const Buffer = require('buffer').Buffer;
    return new Uint8Array(Buffer.from(base64Clean, 'base64'));
  }
}

let Web3MobileWalletType: any;

try {
  const mwa = require('@solana-mobile/mobile-wallet-adapter-protocol-web3js');
  Web3MobileWalletType = mwa.Web3MobileWallet;
} catch (error) {
  console.warn('Failed to load Solana Mobile Wallet Adapter:', error);
}

type Web3MobileWallet = any;

const AUTH_TOKEN_KEY = 'solana_auth_token';
const WALLET_ADDRESS_KEY = 'solana_wallet_address';

export interface AuthorizationResult {
  publicKey: string;
  authToken: string;
  address: string;
}

/**
 * Hook to manage wallet authorization and session reuse
 */
export function useAuthorization() {
  /**
   * Authorize session - reuses existing session if available
   * @param wallet - Web3MobileWallet instance
   * @returns Authorization result with publicKey, authToken, and address
   * @throws Error if authorization fails
   */
  const authorizeSession = useCallback(
    async (wallet: any): Promise<AuthorizationResult> => {
      if (!wallet || typeof wallet.authorize !== 'function') {
        throw new Error('Wallet is not available or does not support authorization');
      }

      const storedToken = await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
      const storedAddress = await SecureStore.getItemAsync(WALLET_ADDRESS_KEY);

      if (storedToken && storedAddress) {
        try {
          const authResult = await wallet.authorize({
            cluster: getCurrentCluster(),
            identity: {
              name: 'Block Puzzle',
              uri: 'https://blockpuzzle.solana.seeker',
              icon: 'icon.png',
            },
          });

          const account = authResult.accounts[0];
          if (!account) {
            throw new Error('No account found in authorization result');
          }

          let publicKey: string;
          if (typeof account === 'string') {
            publicKey = account;
          } else if (account.display_address) {
            publicKey = typeof account.display_address === 'string' 
              ? account.display_address 
              : account.display_address.toString();
          } else if (account.address) {
            const addr = typeof account.address === 'string' ? account.address : account.address.toString();
            if (addr.includes('+') || addr.includes('/') || addr.includes('=')) {
              const base64Decoded = base64ToUint8Array(addr);
              const pubKeyObj = new PublicKey(base64Decoded);
              publicKey = pubKeyObj.toBase58();
            } else {
              publicKey = addr;
            }
          } else if (account.publicKey) {
            const pk = typeof account.publicKey === 'string' ? account.publicKey : account.publicKey.toString();
            if (pk.includes('+') || pk.includes('/') || pk.includes('=')) {
              const base64Decoded = base64ToUint8Array(pk);
              const pubKeyObj = new PublicKey(base64Decoded);
              publicKey = pubKeyObj.toBase58();
            } else {
              publicKey = pk;
            }
          } else {
            publicKey = String(account);
          }

          try {
            const pubKeyObj = new PublicKey(publicKey);
            publicKey = pubKeyObj.toBase58();
          } catch (error: any) {
            throw new Error(`Invalid public key format: ${error.message}`);
          }

          if (authResult && authResult.auth_token) {
            await SecureStore.setItemAsync(AUTH_TOKEN_KEY, authResult.auth_token);
            await SecureStore.setItemAsync(WALLET_ADDRESS_KEY, publicKey);
          }

          return {
            publicKey,
            authToken: authResult.auth_token,
            address: publicKey,
          };
        } catch (error: any) {
          await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
          await SecureStore.deleteItemAsync(WALLET_ADDRESS_KEY);
          
          if (error?.code === -1 || error?.message?.includes('declined') || error?.message?.includes('rejected')) {
            throw new Error('Authorization request was declined. Please try again.');
          }
        }
      }

      const authResult = await wallet.authorize({
        cluster: getCurrentCluster(),
        identity: {
          name: 'Block Puzzle',
          uri: 'https://blockpuzzle.solana.seeker',
          icon: 'icon.png',
        },
      });

      const account = authResult.accounts[0];
      if (!account) {
        throw new Error('No account found in authorization result');
      }

      let publicKey: string;
      if (typeof account === 'string') {
        publicKey = account;
      } else if (account.display_address) {
        publicKey = typeof account.display_address === 'string' 
          ? account.display_address 
          : account.display_address.toString();
      } else if (account.address) {
        const addr = typeof account.address === 'string' ? account.address : account.address.toString();
        if (addr.includes('+') || addr.includes('/') || addr.includes('=')) {
          const base64Decoded = base64ToUint8Array(addr);
          const pubKeyObj = new PublicKey(base64Decoded);
          publicKey = pubKeyObj.toBase58();
        } else {
          publicKey = addr;
        }
      } else if (account.publicKey) {
        const pk = typeof account.publicKey === 'string' ? account.publicKey : account.publicKey.toString();
        if (pk.includes('+') || pk.includes('/') || pk.includes('=')) {
          const base64Decoded = base64ToUint8Array(pk);
          const pubKeyObj = new PublicKey(base64Decoded);
          publicKey = pubKeyObj.toBase58();
        } else {
          publicKey = pk;
        }
      } else {
        publicKey = String(account);
      }

      try {
        const pubKeyObj = new PublicKey(publicKey);
        publicKey = pubKeyObj.toBase58();
      } catch (error: any) {
        throw new Error(`Invalid public key format: ${error.message}`);
      }

      if (authResult && authResult.auth_token) {
        await SecureStore.setItemAsync(AUTH_TOKEN_KEY, authResult.auth_token);
        await SecureStore.setItemAsync(WALLET_ADDRESS_KEY, publicKey);
      }

      return {
        publicKey,
        authToken: authResult.auth_token,
        address: publicKey,
      };
    },
    []
  );

  /**
   * Clear authorization (logout)
   */
  const clearAuthorization = useCallback(async () => {
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
    await SecureStore.deleteItemAsync(WALLET_ADDRESS_KEY);
  }, []);

  return {
    authorizeSession,
    clearAuthorization,
  };
}



