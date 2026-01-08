/**
 * Utility to detect Solana cluster from RPC URL
 * Supports mainnet, devnet, testnet, and custom RPC URLs
 */

import { Platform } from 'react-native';

/**
 * Detect cluster from RPC URL
 * @param rpcUrl - Solana RPC URL
 * @returns Cluster name ('mainnet-beta', 'devnet', 'testnet', or 'custom')
 */
export function getClusterFromRpcUrl(rpcUrl: string): string {
  if (!rpcUrl) {
    return 'devnet';
  }

  // Fix for Android Emulator accessing localhost
  // Use try-catch or Optional Chaining to prevent crashes if Platform is not available
  const isAndroid = Platform?.OS === 'android';

  if (isAndroid && (rpcUrl.includes('localhost') || rpcUrl.includes('127.0.0.1'))) {
    return 'custom';
  }

  const url = rpcUrl.toLowerCase();

  if (url.includes('mainnet') || url.includes('api.mainnet-beta.solana.com')) {
    return 'mainnet-beta';
  }

  if (url.includes('devnet') || url.includes('api.devnet.solana.com')) {
    return 'devnet';
  }

  if (url.includes('testnet') || url.includes('api.testnet.solana.com')) {
    return 'testnet';
  }

  return 'mainnet-beta';
}

/**
 * Get RPC URL from environment variables
 * @returns RPC URL string
 * @throws Error if EXPO_PUBLIC_SOLANA_RPC_URL is not configured
 */
export function getRpcUrl(): string {
  const rpcUrl = process.env.EXPO_PUBLIC_SOLANA_RPC_URL;
  if (!rpcUrl) {
    throw new Error('EXPO_PUBLIC_SOLANA_RPC_URL is not configured in .env.local');
  }

  // Maps localhost to 10.0.2.2 for Android Emulator
  const isAndroid = Platform?.OS === 'android';

  if (isAndroid && (rpcUrl.includes('localhost') || rpcUrl.includes('127.0.0.1'))) {
    const newUrl = rpcUrl.replace('localhost', '10.0.2.2').replace('127.0.0.1', '10.0.2.2');
    console.log('[getCluster] Remapped RPC URL for Android:', newUrl);
    return newUrl;
  }

  console.log('[getCluster] Using RPC URL:', rpcUrl);
  return rpcUrl;
}

/**
 * Get current cluster based on environment RPC URL
 * @returns Cluster name
 */
export function getCurrentCluster(): string {
  const rpcUrl = getRpcUrl();
  return getClusterFromRpcUrl(rpcUrl);
}

/**
 * Get Backend URL from environment variables
 * Handles Android Emulator localhost remapping
 * @returns Backend URL string
 */
export function getBackendUrl(): string {
  const backendUrl = process.env.EXPO_PUBLIC_BACKEND_URL;
  if (!backendUrl) {
    // Return a default or throw, but better to be safe
    return 'http://localhost:3000';
  }

  // Maps localhost to 10.0.2.2 for Android Emulator
  const isAndroid = Platform?.OS === 'android';
  if (isAndroid && (backendUrl.includes('localhost') || backendUrl.includes('127.0.0.1'))) {
    return backendUrl.replace('localhost', '10.0.2.2').replace('127.0.0.1', '10.0.2.2');
  }

  return backendUrl;
}




