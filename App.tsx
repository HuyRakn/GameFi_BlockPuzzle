/**
 * Main App Component
 * Block Puzzle - React Native Game
 */

import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { WalletProvider } from './src/contexts/WalletContext';
import { HomeScreen } from './src/screens/HomeScreen';
import { GameScreen } from './src/screens/GameScreen';

import { GameMode, BattleRoomConfig } from './src/types/game';

type Screen = 'HOME' | 'GAME';

/**
 * Main App Component
 * @returns Rendered app
 */
export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('HOME');
  const [selectedMode, setSelectedMode] = useState<GameMode>('CLASSIC');
  const [battleRoomConfig, setBattleRoomConfig] = useState<BattleRoomConfig | null>(null);

  /**
   * Handle navigation to game screen with selected mode
   * @param mode - Selected game mode
   * @param roomConfig - Battle room configuration (for BATTLE_ROYALE mode)
   */
  const handlePlay = (mode: GameMode, roomConfig?: BattleRoomConfig) => {
    setSelectedMode(mode);
    setBattleRoomConfig(roomConfig || null);
    setCurrentScreen('GAME');
  };

  /**
   * Handle navigation back to home screen
   */
  const handleBack = () => {
    setCurrentScreen('HOME');
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <WalletProvider>
        <View style={styles.container}>
          <StatusBar hidden={false} style="light" translucent={true} />
          {currentScreen === 'HOME' ? (
            <HomeScreen onPlay={handlePlay} />
          ) : (
              <GameScreen 
                onBack={handleBack} 
                gameMode={selectedMode}
                battleRoomConfig={battleRoomConfig}
              />
          )}
        </View>
        </WalletProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000'
  }
});
