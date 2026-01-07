/**
 * Connect Wallet Screen Component
 * UI for connecting Solana wallet
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useWallet } from '../contexts/WalletContext';

interface ConnectWalletScreenProps {
  /** Callback when wallet is connected */
  onConnected?: () => void;
}

/**
 * Connect Wallet Screen Component
 * @param props - Component props
 * @returns Rendered connect wallet screen
 */
export function ConnectWalletScreen({ onConnected }: ConnectWalletScreenProps) {
  const { connect, connected, publicKey, balance, loading } = useWallet();
  const [isConnecting, setIsConnecting] = useState(false);

  /**
   * Handle wallet connection
   */
  const handleConnect = async () => {
    try {
      setIsConnecting(true);
      await connect();
      if (onConnected) {
        onConnected();
      }
    } catch (error: any) {
      Alert.alert(
        'Connection Failed',
        error.message || 'Failed to connect wallet. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsConnecting(false);
    }
  };

  if (connected && publicKey) {
    return (
      <View style={styles.container}>
        <View style={styles.connectedContainer}>
          <Text style={styles.connectedLabel}>Wallet Connected</Text>
          <Text style={styles.addressText}>
            {publicKey.toBase58().slice(0, 8)}...{publicKey.toBase58().slice(-8)}
          </Text>
          <Text style={styles.balanceText}>
            Balance: {balance.toFixed(4)} SOL
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Connect Wallet</Text>
      <Text style={styles.description}>
        Connect your Solana wallet to play premium game modes
      </Text>

      <TouchableOpacity
        style={[styles.connectButton, (loading || isConnecting) && styles.connectButtonDisabled]}
        onPress={handleConnect}
        disabled={loading || isConnecting}
      >
        {loading || isConnecting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.connectButtonText}>Connect Wallet</Text>
        )}
      </TouchableOpacity>

      <Text style={styles.note}>
        Make sure you have Seeker Vault or Mock Wallet installed
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffd800',
    marginBottom: 12,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 32,
    paddingHorizontal: 20,
  },
  connectButton: {
    backgroundColor: '#ffd800',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    minWidth: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connectButtonDisabled: {
    opacity: 0.6,
  },
  connectButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  note: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginTop: 24,
    paddingHorizontal: 20,
  },
  connectedContainer: {
    alignItems: 'center',
  },
  connectedLabel: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginBottom: 12,
  },
  addressText: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  balanceText: {
    fontSize: 18,
    color: '#ffd800',
    fontWeight: 'bold',
  },
});



