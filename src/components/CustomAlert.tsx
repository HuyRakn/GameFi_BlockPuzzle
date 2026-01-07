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
  /** Callback when alert is closed */
  onClose: () => void;
  /** Optional button text (default: "OK") */
  buttonText?: string;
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
  buttonText = 'OK',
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
            
            <TouchableOpacity
              style={styles.button}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <Text style={styles.buttonText}>{buttonText}</Text>
            </TouchableOpacity>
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
    width: '80%',
    maxWidth: 360,
    minHeight: 200,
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
  button: {
    backgroundColor: '#ffd800',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 32,
    minWidth: 120,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#ffd800',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
  },
});


