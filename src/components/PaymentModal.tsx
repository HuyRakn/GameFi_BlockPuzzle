/**
 * Payment Modal Component
 * Displays payment confirmation for game transactions
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { GameMode } from '../types/game';
import { useWallet } from '../contexts/WalletContext';
import { CustomAlert } from './CustomAlert';

interface PaymentModalProps {
  /** Whether modal is visible */
  visible: boolean;
  /** Game mode */
  mode: GameMode;
  /** Payment amount in SOL */
  amount: number;
  /** Payment description */
  description: string;
  /** Callback when payment is confirmed */
  onConfirm: () => Promise<{ success: boolean; error?: string }>;
  /** Callback when payment is cancelled */
  onCancel: () => void;
  /** Callback when payment is completed */
  onComplete: (success: boolean) => void;
}

/**
 * Payment Modal Component
 * @param props - Component props
 * @returns Rendered payment modal
 */
export function PaymentModal({
  visible,
  mode,
  amount,
  description,
  onConfirm,
  onCancel,
  onComplete,
}: PaymentModalProps) {
  const { balance } = useWallet();
  const [isProcessing, setIsProcessing] = useState(false);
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

  /**
   * Handle payment confirmation
   */
  const handleConfirm = async () => {
    console.log('[PaymentModal] handleConfirm called', { balance, amount, disabled: balance < amount });
    
    if (balance < amount) {
      console.log('[PaymentModal] Insufficient balance');
      showAlert(
        'Insufficient Balance',
        `You need ${amount.toFixed(6)} SOL but only have ${balance.toFixed(6)} SOL.\n\nPlease add funds to your wallet.`
      );
      return;
    }

    console.log('[PaymentModal] Starting payment confirmation...');
    setIsProcessing(true);
    
    try {
      console.log('[PaymentModal] Calling onConfirm...');
      const result = await onConfirm();
      console.log('[PaymentModal] Payment result:', result);
      setIsProcessing(false);
      
      // Close modal first, then handle result
      if (result && result.success) {
        console.log('[PaymentModal] Payment successful, closing modal');
        onComplete(true);
      } else {
        console.log('[PaymentModal] Payment failed:', result?.error);
        onComplete(false);
        showAlert(
          'Payment Failed',
          result?.error || 'Transaction failed. Please try again.'
        );
      }
    } catch (error: any) {
      console.error('[PaymentModal] Payment error:', error);
      setIsProcessing(false);
      onComplete(false);
      showAlert(
        'Payment Error',
        error?.message || 'An error occurred. Please try again.'
      );
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContent}>
          <Text style={styles.title}>Confirm Payment</Text>
          
          <View style={styles.detailsContainer}>
            <Text style={styles.description}>{description}</Text>
            <Text style={styles.amount}>Amount: {amount} SOL</Text>
            <Text style={styles.balance}>Your Balance: {balance.toFixed(4)} SOL</Text>
          </View>

          {isProcessing ? (
            <View style={styles.processingContainer}>
              <ActivityIndicator size="large" color="#ffd800" />
              <Text style={styles.processingText}>Processing transaction...</Text>
              <Text style={styles.processingSubtext}>Please approve in your wallet</Text>
            </View>
          ) : (
            <View style={styles.buttonsContainer}>
              <TouchableOpacity
                style={[styles.button, styles.confirmButton, balance < amount && styles.buttonDisabled]}
                onPress={handleConfirm}
                disabled={balance < amount || isProcessing}
                activeOpacity={balance < amount ? 1 : 0.7}
              >
                <Text style={[styles.confirmButtonText, balance < amount && styles.confirmButtonTextDisabled]}>
                  {balance < amount ? 'Insufficient Balance' : 'Confirm'}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={onCancel}
                disabled={isProcessing}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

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
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'rgba(40, 40, 40, 0.95)',
    borderRadius: 16,
    padding: 24,
    width: '85%',
    maxWidth: 400,
    borderWidth: 2,
    borderColor: 'rgba(255, 216, 0, 0.5)',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffd800',
    marginBottom: 20,
    textAlign: 'center',
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  detailsContainer: {
    marginBottom: 24,
    padding: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 12,
  },
  description: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 12,
    textAlign: 'center',
  },
  amount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffd800',
    marginBottom: 8,
    textAlign: 'center',
  },
  balance: {
    fontSize: 14,
    color: '#ccc',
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
    textAlign: 'center',
  },
  processingSubtext: {
    marginTop: 8,
    fontSize: 12,
    color: '#ccc',
    textAlign: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
    backgroundColor: 'rgba(255, 216, 0, 0.3)',
  },
  confirmButtonTextDisabled: {
    color: '#999',
  },
  buttonsContainer: {
    gap: 12,
  },
  button: {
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



