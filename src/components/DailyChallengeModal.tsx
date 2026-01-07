import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Images } from '../constants/assets';
import { useWallet } from '../contexts/WalletContext';
import { useGameTransactions } from '../hooks/useGameTransactions';
import { CustomAlert } from './CustomAlert';

interface DailyChallengeModalProps {
  visible: boolean;
  onClose: () => void;
}

export function DailyChallengeModal({ visible, onClose }: DailyChallengeModalProps) {
  const { connected, balance } = useWallet();
  const { stakeDailyChallenge, isProcessing } = useGameTransactions();
  const [showPayment, setShowPayment] = useState(false);
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');

  /**
   * Show custom alert
   */
  const showAlert = (title: string, message: string) => {
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertVisible(true);
  };

  const handleStake = async () => {
    if (!connected) {
      showAlert('Wallet Required', 'Please connect your wallet to participate in Daily Challenge');
      return;
    }

    if (balance < 0.0005) {
      showAlert(
        'Insufficient Balance',
        `You need 0.0005 SOL but only have ${balance.toFixed(4)} SOL`
      );
      return;
    }

    setShowPayment(true);
  };

  const handleConfirmStake = async () => {
    try {
      const result = await stakeDailyChallenge();
      setShowPayment(false);
      
      if (result.success) {
        showAlert(
          'Stake Successful',
          'You have successfully staked for Daily Challenge. Complete challenges for 7 consecutive days to unlock rewards!'
        );
        setTimeout(() => {
          setAlertVisible(false);
          onClose();
        }, 2000);
      } else {
        showAlert(
          'Stake Failed',
          result.error || 'Transaction failed. Please try again.'
        );
      }
    } catch (error: any) {
      setShowPayment(false);
      showAlert(
        'Stake Error',
        error.message || 'An error occurred. Please try again.'
      );
    }
  };

  return (
    <>
      <Modal
        visible={visible && !showPayment}
        transparent={true}
        animationType="fade"
        onRequestClose={onClose}
      >
        <View style={styles.overlay}>
          <View style={styles.modalContent}>
            <Image
              source={Images.msgBox}
              style={styles.modalFrame}
              resizeMode="stretch"
            />
            
            <TouchableOpacity
              style={styles.closeIconButton}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <Image
                source={Images.btnExit}
                style={styles.closeIcon}
                resizeMode="contain"
              />
            </TouchableOpacity>

            <View style={styles.content}>
              <Text style={styles.title}>Daily Challenge</Text>
              
              <View style={styles.challengeInfo}>
                <Text style={styles.infoTitle}>7-Day Consecutive Challenge</Text>
                <Text style={styles.infoText}>
                  Stake 0.0005 SOL per day for 7 consecutive days
                </Text>
                <Text style={styles.infoText}>
                  Complete daily challenges to unlock rewards
                </Text>
                <Text style={styles.infoText}>
                  Missing a day will reset your progress
                </Text>
              </View>

              <View style={styles.stakeInfo}>
                <Text style={styles.stakeLabel}>Daily Stake:</Text>
                <Text style={styles.stakeAmount}>0.0005 SOL</Text>
              </View>

              {!connected ? (
                <View style={styles.warningContainer}>
                  <Text style={styles.warningText}>Wallet required to participate</Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.stakeButton}
                  onPress={handleStake}
                  activeOpacity={0.8}
                >
                  <Text style={styles.stakeButtonText}>Stake Now</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {showPayment && (
        <Modal
          visible={showPayment}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowPayment(false)}
        >
          <View style={styles.overlay}>
            <View style={styles.paymentContent}>
              <Text style={styles.paymentTitle}>Confirm Stake</Text>
              
              <View style={styles.paymentDetails}>
                <Text style={styles.paymentText}>Amount: 0.0005 SOL</Text>
                <Text style={styles.paymentText}>Your Balance: {balance.toFixed(4)} SOL</Text>
              </View>

              {isProcessing ? (
                <View style={styles.processingContainer}>
                  <ActivityIndicator size="large" color="#ffd800" />
                  <Text style={styles.processingText}>Processing transaction...</Text>
                </View>
              ) : (
                <View style={styles.paymentButtons}>
                  <TouchableOpacity
                    style={[styles.paymentButton, styles.confirmButton]}
                    onPress={handleConfirmStake}
                    disabled={isProcessing || balance < 0.0005}
                  >
                    <Text style={styles.confirmButtonText}>Confirm</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.paymentButton, styles.cancelButton]}
                    onPress={() => setShowPayment(false)}
                    disabled={isProcessing}
                  >
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        </Modal>
      )}

      {/* Custom Alert */}
      <CustomAlert
        visible={alertVisible}
        title={alertTitle}
        message={alertMessage}
        onClose={() => setAlertVisible(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 400,
    minHeight: 400,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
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
  content: {
    width: '100%',
    padding: 28,
    paddingTop: 40,
    paddingBottom: 40,
    zIndex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIconButton: {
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
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffd800',
    marginBottom: 24,
    textAlign: 'center',
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  challengeInfo: {
    width: '100%',
    backgroundColor: 'rgba(139, 115, 85, 0.3)',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: 'rgba(255, 216, 0, 0.4)',
  },
  infoTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffd800',
    marginBottom: 12,
    textAlign: 'center',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  infoText: {
    fontSize: 14,
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
    lineHeight: 20,
  },
  stakeInfo: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 20,
    padding: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 12,
  },
  stakeLabel: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 4,
  },
  stakeAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffd800',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  warningContainer: {
    width: '100%',
    padding: 16,
    backgroundColor: 'rgba(255, 107, 107, 0.2)',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#ff6b6b',
  },
  warningText: {
    fontSize: 14,
    color: '#ff6b6b',
    textAlign: 'center',
    fontWeight: '600',
  },
  stakeButton: {
    width: '100%',
    paddingVertical: 16,
    backgroundColor: '#ffd800',
    borderRadius: 12,
    alignItems: 'center',
  },
  stakeButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  paymentContent: {
    backgroundColor: 'rgba(40, 40, 40, 0.95)',
    borderRadius: 16,
    padding: 24,
    width: '85%',
    maxWidth: 400,
    borderWidth: 2,
    borderColor: 'rgba(255, 216, 0, 0.5)',
  },
  paymentTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffd800',
    marginBottom: 20,
    textAlign: 'center',
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  paymentDetails: {
    marginBottom: 24,
    padding: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 12,
  },
  paymentText: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
  },
  processingContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  processingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#fff',
  },
  paymentButtons: {
    gap: 12,
  },
  paymentButton: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
  },
  confirmButton: {
    backgroundColor: '#ffd800',
  },
  confirmButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  cancelButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  cancelButtonText: {
    fontSize: 16,
    color: '#fff',
  },
});



