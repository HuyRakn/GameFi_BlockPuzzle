/**
 * Home Screen Component
 * Main menu screen with original assets
 * Refactored How to Play section with perfect alignment
 */

import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ImageBackground, Dimensions } from 'react-native';
import { Images } from '../constants/assets';
import { soundManager } from '../utils/soundManager';
import { GameMode, BattleRoomConfig } from '../types/game';
import { ModeSelectorModal } from '../components/ModeSelectorModal';
import { DailyChallengeModal } from '../components/DailyChallengeModal';
import { SettingsModal } from '../components/SettingsModal';
import { useWallet } from '../contexts/WalletContext';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface HomeScreenProps {
  /** Callback when play button is pressed with selected mode */
  onPlay: (mode: GameMode, roomConfig?: BattleRoomConfig, initialRoomId?: string) => void;
}

/**
 * Home Screen Component
 * @param props - Component props
 * @returns Rendered home screen
 */
export function HomeScreen({ onPlay }: HomeScreenProps) {
  const [showModeSelector, setShowModeSelector] = useState(false);
  const [showDailyChallenge, setShowDailyChallenge] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  /**
   * Initialize sound on mount
   */
  useEffect(() => {
    const initSounds = async () => {
      try {
        await soundManager.initialize();
        await soundManager.preloadSounds();
        setTimeout(() => {
          soundManager.playSound('soundtrack', { loop: true, volume: 0.4 }).catch(() => { });
        }, 500);
      } catch (error) {
        console.warn('Failed to initialize sounds:', error);
      }
    };

    initSounds();

    return () => {
      soundManager.stopSound('soundtrack').catch(() => { });
    };
  }, []);


  /**
   * Handle play button with sound
   */
  const handlePlay = () => {
    soundManager.playSound('click').catch(() => { });
    setShowModeSelector(true);
  };

  /**
   * Handle mode selection
   * @param mode - Selected game mode
   */
  const handleSelectMode = (mode: GameMode, roomConfig?: BattleRoomConfig, initialRoomId?: string) => {
    soundManager.playSound('click').catch(() => { });
    onPlay(mode, roomConfig, initialRoomId);
  };

  const handleDailyChallenge = () => {
    soundManager.playSound('click').catch(() => { });
    setShowDailyChallenge(true);
  };

  return (
    <View style={styles.container}>
      <ImageBackground
        source={Images.menu}
        style={styles.backgroundImage}
        resizeMode="cover"
      >
        <View style={styles.content}>
          {/* Settings Button - Top Right */}
          <TouchableOpacity
            style={styles.settingsButton}
            onPress={() => {
              soundManager.playSound('click').catch(() => { });
              setShowSettings(true);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.settingsIcon}>⚙️</Text>
          </TouchableOpacity>

          {/* Logo */}
          <View style={styles.logoContainer}>
            <Image
              source={Images.logoMenu}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>

          {/* Subtitle */}
          <View style={styles.subtitleContainer}>
            <Text style={styles.subtitle}>Match blocks to clear lines!</Text>
          </View>

          {/* Play Button */}
          <View style={styles.playButtonContainer}>
            <TouchableOpacity
              style={styles.playButton}
              onPress={handlePlay}
              activeOpacity={0.8}
            >
              <Image
                source={Images.btnPlay}
                style={styles.playButtonImage}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </View>

          {/* How to Play Section - Perfectly aligned */}
          <View style={styles.howToPlaySection}>
            <Image
              source={Images.msgBox}
              style={styles.howToPlayFrame}
              resizeMode="stretch"
            />

            <View style={styles.howToPlayContent}>
              <Text style={styles.howToPlayTitle}>How to Play</Text>

              <Text style={styles.instructionParagraph}>
                Drag or tap blocks to place them on the board. Fill complete lines to clear them and score points. The game ends when blocks reach the top.
              </Text>
            </View>
          </View>
        </View>

        {/* Game Mode Selector Modal */}
        <ModeSelectorModal
          visible={showModeSelector}
          onSelectMode={handleSelectMode}
          onClose={() => {
            setShowModeSelector(false);
            soundManager.playSound('click').catch(() => { });
          }}
        />

        {/* Settings Modal */}
        <SettingsModal
          visible={showSettings}
          onClose={() => {
            setShowSettings(false);
            soundManager.playSound('click').catch(() => { });
          }}
          onDailyChallenge={() => {
            setShowDailyChallenge(true);
          }}
        />

        {/* Daily Challenge Modal */}
        <DailyChallengeModal
          visible={showDailyChallenge}
          onClose={() => {
            setShowDailyChallenge(false);
            soundManager.playSound('click').catch(() => { });
          }}
        />
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%'
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: SCREEN_HEIGHT * 0.08,
    paddingHorizontal: 20,
    paddingBottom: 20
  },
  settingsButton: {
    position: 'absolute',
    top: SCREEN_HEIGHT * 0.08 + 20,
    right: 20,
    zIndex: 10,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderWidth: 2,
    borderColor: '#ffd800',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#ffd800',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  settingsIcon: {
    fontSize: 28,
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  logoContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 16,
    maxHeight: SCREEN_HEIGHT * 0.2
  },
  logo: {
    width: Math.min(SCREEN_WIDTH * 0.8, 400),
    height: Math.min(SCREEN_HEIGHT * 0.15, 200),
    maxWidth: '100%'
  },
  subtitleContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 24,
    paddingHorizontal: 20
  },
  subtitle: {
    fontSize: Math.min(SCREEN_WIDTH * 0.05, 20),
    color: '#ffd800',
    textAlign: 'center',
    fontWeight: 'bold',
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
    maxWidth: '90%'
  },
  playButtonContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 0
  },
  playButton: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8
  },
  playButtonImage: {
    width: Math.min(SCREEN_WIDTH * 0.85, 400),
    height: Math.min(SCREEN_HEIGHT * 0.18, 180)
  },
  howToPlaySection: {
    width: '100%',
    maxWidth: Math.min(SCREEN_WIDTH * 0.88, 450),
    minHeight: SCREEN_HEIGHT * 0.28,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: -10
  },
  howToPlayFrame: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%'
  },
  howToPlayContent: {
    width: '100%',
    paddingTop: 0,
    paddingBottom: 24,
    paddingHorizontal: 24,
    zIndex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  howToPlayTitle: {
    fontSize: Math.min(SCREEN_WIDTH * 0.065, 28),
    fontWeight: 'bold',
    color: '#025cce',
    marginBottom: 15,
    textAlign: 'center',
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
    width: '100%'
  },
  instructionParagraph: {
    width: '95%',
    fontSize: Math.min(SCREEN_WIDTH * 0.042, 17),
    color: '#fff',
    lineHeight: Math.min(SCREEN_WIDTH * 0.06, 22),
    textAlign: 'center',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
    paddingHorizontal: 16,
    alignSelf: 'center'
  }
});
