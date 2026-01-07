/**
 * Countdown Modal Component
 * Displays countdown (5-4-3-2-1) with blurred background before battle starts
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ImageBackground,
  BlurView,
  Dimensions,
} from 'react-native';
import { Images } from '../constants/assets';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface CountdownModalProps {
  /** Whether modal is visible */
  visible: boolean;
  /** Callback when countdown finishes */
  onFinish: () => void;
}

/**
 * Countdown Modal Component
 * @param props - Component props
 * @returns Rendered countdown modal
 */
export function CountdownModal({ visible, onFinish }: CountdownModalProps) {
  const [count, setCount] = useState(5);

  useEffect(() => {
    if (!visible) {
      setCount(5);
      return;
    }

    if (count <= 0) {
      onFinish();
      return;
    }

    const timer = setTimeout(() => {
      setCount(count - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [visible, count, onFinish]);

  if (!visible) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={() => {}}
    >
      <ImageBackground
        source={Images.background}
        style={styles.background}
        blurRadius={10}
      >
        <View style={styles.overlay}>
          <View style={styles.countdownContainer}>
            <Text style={styles.countdownText}>{count > 0 ? count : 'GO!'}</Text>
            {count > 0 && (
              <Text style={styles.countdownSubtext}>Get Ready!</Text>
            )}
          </View>
        </View>
      </ImageBackground>
    </Modal>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  countdownContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownText: {
    fontSize: Math.min(SCREEN_WIDTH * 0.3, 150),
    fontWeight: '900',
    color: '#ffd800',
    textShadowColor: '#000',
    textShadowOffset: { width: 4, height: 4 },
    textShadowRadius: 8,
    letterSpacing: 8,
  },
  countdownSubtext: {
    fontSize: Math.min(SCREEN_WIDTH * 0.06, 28),
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 20,
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
});

