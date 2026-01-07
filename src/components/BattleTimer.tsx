/**
 * Battle Timer Component
 * Displays countdown timer below NEXT block preview
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
} from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface BattleTimerProps {
  /** Initial time in seconds */
  initialTime: number;
  /** Callback when timer reaches 0 */
  onTimeUp: () => void;
  /** Whether timer is paused */
  paused?: boolean;
}

/**
 * Battle Timer Component
 * @param props - Component props
 * @returns Rendered battle timer
 */
export function BattleTimer({ initialTime, onTimeUp, paused = false }: BattleTimerProps) {
  const [timeLeft, setTimeLeft] = useState(initialTime);

  useEffect(() => {
    if (paused || timeLeft <= 0) {
      if (timeLeft <= 0) {
        onTimeUp();
      }
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          onTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, paused, onTimeUp]);

  /**
   * Format time as MM:SS
   * @param seconds - Time in seconds
   * @returns Formatted time string
   */
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const isLowTime = timeLeft <= 30;
  const isCriticalTime = timeLeft <= 10;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Time</Text>
      <View style={[styles.timerBox, isCriticalTime && styles.timerBoxCritical, isLowTime && styles.timerBoxLow]}>
        <Text style={[styles.timerText, isCriticalTime && styles.timerTextCritical]}>
          {formatTime(timeLeft)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    marginTop: 12,
    paddingHorizontal: 4,
  },
  label: {
    fontSize: Math.min(SCREEN_WIDTH * 0.035, 14),
    fontWeight: 'bold',
    color: '#ffd800',
    marginBottom: 6,
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  timerBox: {
    backgroundColor: 'rgba(139, 115, 85, 0.8)',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 2,
    borderColor: 'rgba(255, 216, 0, 0.6)',
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerBoxLow: {
    borderColor: '#ffa500',
    backgroundColor: 'rgba(255, 165, 0, 0.3)',
  },
  timerBoxCritical: {
    borderColor: '#ff0000',
    backgroundColor: 'rgba(255, 0, 0, 0.3)',
    borderWidth: 3,
  },
  timerText: {
    fontSize: Math.min(SCREEN_WIDTH * 0.04, 18),
    fontWeight: 'bold',
    color: '#ffd800',
    fontFamily: 'monospace',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  timerTextCritical: {
    color: '#ff0000',
    fontSize: Math.min(SCREEN_WIDTH * 0.045, 20),
  },
});

