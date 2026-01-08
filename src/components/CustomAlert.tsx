/**
 * Custom Alert Component
 * Beautiful alert modal using game assets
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
import { Images } from '../constants/assets';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface CustomAlertProps {
  /** Whether alert is visible */
  visible: boolean;
  /** Alert title */
  title: string;
  /** Alert message */
  message: string;
  /** Callback when alert is closed (Cancel action) */
  onClose: () => void;
  /** Optional button text (default: "OK") */
  buttonText?: string;
  /** Callback for confirm action (if present, shows two buttons) */
  onConfirm?: () => void;
  /** Text for confirm button */
  confirmText?: string;
}

/**
 * Custom Alert Component
 * @param props - Component props
 * @returns Rendered custom alert
 */
export function CustomAlert({
  visible,
  title,
  message,
  onClose,
  buttonText = 'Cancel',
  onConfirm,
  confirmText = 'OK',
}: CustomAlertProps) {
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
          style={styles.alertContent}
          activeOpacity={1}
          onPress={(e) => e.stopPropagation()}
        >
          <Image source={Images.msgBox} style={styles.alertFrame} resizeMode="stretch" />

          <View style={styles.content}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.message}>{message}</Text>

            <View style={styles.buttonContainer}>
              {onConfirm ? (
                <>
                  <TouchableOpacity
                    style={[styles.button, styles.cancelButton]}
                    onPress={onClose}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.buttonText}>{buttonText}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.button, styles.confirmButton]}
                    onPress={onConfirm}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.buttonText, { color: '#000' }]}>{confirmText}</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity
                  style={styles.button}
                  onPress={onClose}
                  activeOpacity={0.7}
                >
                  <Text style={styles.buttonText}>{buttonText === 'Cancel' ? 'OK' : buttonText}</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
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
  alertContent: {
    width: '85%',
    maxWidth: 380,
    minHeight: 220,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertFrame: {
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
    padding: 32,
    paddingTop: 40,
    paddingBottom: 32,
    zIndex: 1,
    alignItems: 'center',
  },
  title: {
    fontSize: Math.min(SCREEN_WIDTH * 0.06, 26),
    fontWeight: 'bold',
    color: '#ffd800',
    marginBottom: 16,
    textAlign: 'center',
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  message: {
    fontSize: Math.min(SCREEN_WIDTH * 0.045, 18),
    color: '#fff',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: Math.min(SCREEN_WIDTH * 0.06, 24),
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'center', // Changed from space-between to center for single button, or verify via flex
    gap: 16,
    width: '100%',
  },
  button: {
    backgroundColor: '#ffd800',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
    minWidth: 100,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#ffd800',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  cancelButton: {
    backgroundColor: '#333',
    borderWidth: 1,
    borderColor: '#666',
    elevation: 0,
    shadowOpacity: 0,
  },
  confirmButton: {
    backgroundColor: '#00ff44', // Green for positive action
    shadowColor: '#00ff44',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff', // Default white, override to black for confirm if needed
  },
});


