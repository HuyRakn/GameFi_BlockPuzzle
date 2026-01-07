/**
 * Settings Modal Component
 * Displays wallet info, balance, logout
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Images } from '../constants/assets';
import { useWallet } from '../contexts/WalletContext';
import { CustomAlert } from './CustomAlert';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface SettingsModalProps {
  /** Whether modal is visible */
  visible: boolean;
  /** Callback when modal is closed */
  onClose: () => void;
  /** Callback when daily challenge is opened */
  onDailyChallenge: () => void;
}

/**
 * Settings Modal Component
 * @param props - Component props
 * @returns Rendered settings modal
 */
export function SettingsModal({ visible, onClose, onDailyChallenge }: SettingsModalProps) {
  const { connected, publicKey, balance, disconnect, refreshBalance, connect } = useWallet();
  const [alertVisible, setAlertVisible] = React.useState(false);
  const [alertTitle, setAlertTitle] = React.useState('');
  const [alertMessage, setAlertMessage] = React.useState('');

  /**
   * Handle logout/disconnect
   */
  const handleLogout = async () => {
    try {
      await disconnect();
      onClose();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  /**
   * Handle refresh balance
   */
  const handleRefreshBalance = async () => {
    try {
      await refreshBalance();
    } catch (error) {
      console.error('Refresh balance error:', error);
    }
  };

  /**
   * Show custom alert
   */
  const showAlert = (title: string, message: string) => {
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertVisible(true);
  };

  /**
   * Handle copy address to clipboard
   */
  const handleCopyAddress = async () => {
    if (publicKey) {
      try {
        await Clipboard.setStringAsync(publicKey.toBase58());
        showAlert('Copied', 'Wallet address copied to clipboard');
      } catch (error) {
        console.error('Copy error:', error);
        showAlert('Error', 'Failed to copy address');
      }
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity
          style={[styles.modalContent, !connected && styles.modalContentSmall]}
          activeOpacity={1}
          onPress={(e) => e.stopPropagation()}
        >
          <Image source={Images.msgBox} style={styles.modalFrame} resizeMode="stretch" />
          
          <TouchableOpacity style={styles.closeButton} onPress={onClose} activeOpacity={0.7}>
            <Image source={Images.btnExit} style={styles.closeIcon} resizeMode="contain" />
          </TouchableOpacity>

          <View style={styles.content}>
            <Text style={styles.title}>Settings</Text>

            {connected && publicKey ? (
              <>
                {/* Wallet Address Section */}
                <View style={styles.section}>
                  <Text style={styles.sectionLabel}>Wallet Address</Text>
                  <View style={styles.addressRow}>
                    <Text style={styles.walletAddress} numberOfLines={1}>
                      {publicKey.toBase58().slice(0, 8)}...{publicKey.toBase58().slice(-8)}
                    </Text>
                    <TouchableOpacity onPress={handleCopyAddress} activeOpacity={0.7} style={styles.copyButton}>
                      <View style={styles.copyIcon}>
                        <View style={styles.copyIconRect1} />
                        <View style={styles.copyIconRect2} />
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Balance Section */}
                <View style={styles.section}>
                  <View style={styles.balanceHeader}>
                    <Text style={styles.sectionLabel}>Balance</Text>
                    <TouchableOpacity onPress={handleRefreshBalance} activeOpacity={0.7} style={styles.refreshButton}>
                      <View style={styles.refreshIcon}>
                        <View style={styles.refreshArrow} />
                      </View>
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.balanceValue}>{balance.toFixed(4)} SOL</Text>
                </View>
              </>
            ) : (
              <View style={styles.notConnectedContainer}>
                <Text style={styles.notConnectedText}>Wallet not connected</Text>
                <Text style={styles.notConnectedDescription}>
                  Connect your Solana wallet to play premium game modes
                </Text>
                <TouchableOpacity
                  style={styles.connectButton}
                  onPress={async () => {
                    try {
                      await connect();
                    } catch (error) {
                      console.error('Connect error:', error);
                      showAlert('Error', 'Failed to connect wallet');
                    }
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.connectButtonText}>Connect Wallet</Text>
                </TouchableOpacity>
                <Text style={styles.noteText}>
                  Make sure you have Seeker Vault or Mock Wallet installed
                </Text>
              </View>
            )}

            {/* Logout Button - Positioned in bottom area of asset */}
            {connected && publicKey && (
              <TouchableOpacity
                style={styles.logoutButton}
                onPress={handleLogout}
                activeOpacity={0.7}
              >
                <Text style={styles.logoutButtonText}>Logout</Text>
              </TouchableOpacity>
            )}
          </View>
        </TouchableOpacity>
      </TouchableOpacity>

      {/* Custom Alert */}
      <CustomAlert
        visible={alertVisible}
        title={alertTitle}
        message={alertMessage}
        onClose={() => setAlertVisible(false)}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 420,
    minHeight: 400,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalContentSmall: {
    minHeight: 320,
  },
  modalFrame: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  closeButton: {
    position: 'absolute',
    top: 24,
    right: 24,
    zIndex: 10,
    padding: 8,
  },
  closeIcon: {
    width: 32,
    height: 32,
  },
  content: {
    width: '100%',
    padding: 50,
    paddingTop: 70,
    paddingBottom: 120,
    zIndex: 1,
    alignItems: 'center',
  },
  title: {
    fontSize: Math.min(SCREEN_WIDTH * 0.07, 32),
    fontWeight: 'bold',
    color: '#ffd800',
    marginBottom: 24,
    textAlign: 'center',
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  section: {
    width: '85%',
    marginBottom: 18,
  },
  sectionLabel: {
    fontSize: 15,
    color: '#ffd800',
    fontWeight: '600',
    marginBottom: 3,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  walletAddress: {
    flex: 1,
    fontSize: 14,
    color: '#fff',
    fontFamily: 'monospace',
    letterSpacing: 0.5,
  },
  copyButton: {
    padding: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  copyIcon: {
    width: 18,
    height: 18,
    position: 'relative',
  },
  copyIconRect1: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 12,
    height: 12,
    borderWidth: 1.5,
    borderColor: '#ffd800',
    borderRadius: 2,
  },
  copyIconRect2: {
    position: 'absolute',
    top: 6,
    left: 6,
    width: 12,
    height: 12,
    borderWidth: 1.5,
    borderColor: '#ffd800',
    borderRadius: 2,
    backgroundColor: 'transparent',
  },
  balanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 1,
  },
  refreshButton: {
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  refreshIcon: {
    width: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  refreshArrow: {
    width: 16,
    height: 16,
    borderWidth: 2,
    borderColor: '#ffd800',
    borderRadius: 9,
    borderTopColor: 'transparent',
    borderRightColor: 'transparent',
    position: 'relative',
  },
  balanceValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  logoutButton: {
    position: 'absolute',
    bottom: 70,
    width: 150,
    backgroundColor: '#dc3545',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    shadowColor: '#dc3545',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  logoutButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  notConnectedContainer: {
    width: '100%',
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  notConnectedText: {
    fontSize: 20,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 12,
    fontWeight: '600',
  },
  notConnectedDescription: {
    fontSize: 15,
    color: '#ccc',
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 20,
    lineHeight: 22,
  },
  noteText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginTop: 16,
    paddingHorizontal: 20,
  },
  connectButton: {
    backgroundColor: '#ffd800',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 180,
    shadowColor: '#ffd800',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  connectButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
});

