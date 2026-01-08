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
  onSelectMode: (mode: GameMode, roomConfig?: BattleRoomConfig, roomId?: string) => void;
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
   * Handle room selection (Create)
   * @param roomConfig - Selected room configuration
   */
  const handleRoomSelected = (roomConfig: BattleRoomConfig) => {
    setShowRoomSelection(false);
    onSelectMode('BATTLE_ROYALE', roomConfig);
    onClose();
  };

  /**
   * Handle room join (Join by ID)
   * @param roomId - Custom room ID
   */
  const handleJoinRoom = (roomId: string) => {
    setShowRoomSelection(false);
    onSelectMode('BATTLE_ROYALE', undefined, roomId);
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
        onDailyChallenge={() => { }}
      />

      {/* Room Selection Modal for Battle Royale */}
      {/* 
          IMPORTANT: RoomSelectionModal supports onJoinRoom for custom ID joining.
      */}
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
    width: '96%', // Slightly wider relative to screen
    maxWidth: 500, // Increased max width
    minHeight: 450, // Reduced height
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
    padding: 24,
    paddingTop: 45, // Slightly reduced
    paddingBottom: 45, // Slightly reduced
    zIndex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 28, // Slightly smaller
    fontWeight: '900',
    color: '#fff',
    marginBottom: 20, // Reduced margin
    marginTop: 20,
    textAlign: 'center',
    textShadowColor: 'rgba(255, 216, 0, 0.6)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 15,
    fontStyle: 'italic',
    letterSpacing: 1,
  },
  modesContainer: {
    width: '100%',
    gap: 12, // Reduced gap
    alignItems: 'center',
  },
  modeButton: {
    width: '70%', // Reduced width further
    backgroundColor: 'rgba(20, 10, 0, 0.6)',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 216, 0, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  modeButtonPremium: {
    backgroundColor: 'rgba(40, 20, 10, 0.7)',
    borderColor: 'rgba(255, 216, 0, 0.5)',
    borderWidth: 1.5,
  },
  modeTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffd800',
    textAlign: 'center',
    marginBottom: 2,
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
    letterSpacing: 0.5,
  },
  modeDescription: {
    fontSize: 13,
    color: '#e0e0e0',
    textAlign: 'center',
    fontWeight: '500',
  },
  modeSubtext: {
    fontSize: 12,
    color: '#4CAF50', // Green for prize
    marginTop: 6,
    textAlign: 'center',
    fontWeight: '800',
    textTransform: 'uppercase',
    textShadowColor: 'rgba(0,0,0,1)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  walletRequired: {
    fontSize: 12,
    color: '#ff6b6b',
    marginTop: 8,
    fontWeight: 'bold',
    fontStyle: 'italic',
  },
  closeIconButton: {
    position: 'absolute',
    top: 35, // Moved inwards
    right: 35, // Moved inwards
    zIndex: 20,
    padding: 4,
    // Removed background and borders
  },
  closeIcon: {
    width: 40, // Increased size
    height: 40, // Increased size
  },
});

