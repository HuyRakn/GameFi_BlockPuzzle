import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Image,
} from 'react-native';
import { GameMode, BattleRoomConfig } from '../types/game';
import { Images } from '../constants/assets';
import { useWallet } from '../contexts/WalletContext';
import { SettingsModal } from './SettingsModal';
import { RoomSelectionModal } from './RoomSelectionModal';

interface ModeSelectorModalProps {
  /** Whether modal is visible */
  visible: boolean;
  /** Callback when mode is selected */
  onSelectMode: (mode: GameMode, roomConfig?: BattleRoomConfig) => void;
  /** Callback when modal is closed */
  onClose: () => void;
}

export function ModeSelectorModal({ visible, onSelectMode, onClose }: ModeSelectorModalProps) {
  const { connected } = useWallet();
  const [showSettings, setShowSettings] = React.useState(false);
  const [showRoomSelection, setShowRoomSelection] = React.useState(false);

  const handleSelectMode = (mode: GameMode) => {
    if (!connected) {
      setShowSettings(true);
      return;
    }

    if (mode === 'BATTLE_ROYALE') {
      setShowRoomSelection(true);
    } else {
      onSelectMode(mode);
      onClose();
    }
  };

  /**
   * Handle room selection
   * @param roomConfig - Selected room configuration
   */
  const handleRoomSelected = (roomConfig: BattleRoomConfig) => {
    setShowRoomSelection(false);
    onSelectMode('BATTLE_ROYALE', roomConfig);
    onClose();
  };

  return (
    <Modal
      visible={visible}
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
            <Text style={styles.title}>Select Game Mode</Text>
            
            <View style={styles.modesContainer}>
              <TouchableOpacity
                style={[styles.modeButton, styles.modeButtonPremium]}
                onPress={() => handleSelectMode('SURVIVAL')}
                activeOpacity={0.7}
              >
                <Text style={styles.modeTitle}>Survival Mode</Text>
                {!connected && <Text style={styles.walletRequired}>Wallet required</Text>}
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modeButton, styles.modeButtonPremium]}
                onPress={() => handleSelectMode('BATTLE_ROYALE')}
                activeOpacity={0.7}
              >
                <Text style={styles.modeTitle}>Battle Royale</Text>
                <Text style={styles.modeDescription}>Dual - 10 Players</Text>
                <Text style={styles.modeSubtext}>Prize: +0.01 SOL</Text>
                {!connected && <Text style={styles.walletRequired}>Wallet required</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>

      {/* Settings Modal for wallet connection */}
      <SettingsModal
        visible={showSettings}
        onClose={() => {
          setShowSettings(false);
        }}
        onDailyChallenge={() => {}}
      />

      {/* Room Selection Modal for Battle Royale */}
      <RoomSelectionModal
        visible={showRoomSelection}
        onSelectRoom={handleRoomSelected}
        onClose={() => {
          setShowRoomSelection(false);
        }}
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
    width: '94%',
    maxWidth: 450,
    minHeight: 550,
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
    paddingBottom: 60,
    zIndex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#ffd800',
    marginBottom: 28,
    marginTop: 8,
    textAlign: 'center',
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  modesContainer: {
    width: '100%',
    gap: 12,
    marginBottom: 0,
    alignItems: 'center',
  },
  modeButton: {
    backgroundColor: 'rgba(139, 115, 85, 0.5)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: 'rgba(255, 216, 0, 0.6)',
    minHeight: 60,
    justifyContent: 'center',
    alignItems: 'center',
    width: '75%',
  },
  modeButtonPremium: {
    borderColor: 'rgba(255, 216, 0, 0.8)',
    backgroundColor: 'rgba(139, 115, 85, 0.5)',
  },
  modeTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#ffd800',
    textAlign: 'center',
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 3,
  },
  modeDescription: {
    fontSize: 15,
    color: '#fff',
    marginTop: 6,
    textAlign: 'center',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  modeSubtext: {
    fontSize: 13,
    color: '#ffd800',
    marginTop: 4,
    textAlign: 'center',
    fontWeight: '600',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  walletRequired: {
    fontSize: 12,
    color: '#ff6b6b',
    marginTop: 8,
    fontWeight: '600',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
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
});

