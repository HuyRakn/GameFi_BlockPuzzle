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
  const [initialRoomId, setInitialRoomId] = useState<string | undefined>(undefined);

  /**
   * Handle navigation to game screen with selected mode
   * @param mode - Selected game mode
   * @param roomConfig - Battle room configuration (for BATTLE_ROYALE mode)
   * @param roomId - Optional room ID to join directly
   */
  const handlePlay = (mode: GameMode, roomConfig?: BattleRoomConfig, roomId?: string) => {
    setSelectedMode(mode);
    setBattleRoomConfig(roomConfig || null);
    setInitialRoomId(roomId);
    setCurrentScreen('GAME');
  };

  /**
   * Handle navigation back to home screen
   */
  const handleBack = () => {
    setCurrentScreen('HOME');
    setInitialRoomId(undefined); // Reset room ID on back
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
                initialRoomId={initialRoomId}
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
