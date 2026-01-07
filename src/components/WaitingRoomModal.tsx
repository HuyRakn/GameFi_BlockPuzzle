/**
 * Waiting Room Modal Component
 * Displays players waiting for battle and shows eliminated players dimmed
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
  ActivityIndicator,
} from 'react-native';
import { Images } from '../constants/assets';
import { BattleRoomState, BattlePlayer } from '../types/game';
import { useWallet } from '../contexts/WalletContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface WaitingRoomModalProps {
  /** Whether modal is visible */
  visible: boolean;
  /** Battle room state */
  roomState: BattleRoomState | null;
  /** Callback when ready to proceed */
  onReady?: () => void;
  /** Callback when modal is closed */
  onClose?: () => void;
}

/**
 * Waiting Room Modal Component
 * @param props - Component props
 * @returns Rendered waiting room modal
 */
export function WaitingRoomModal({ visible, roomState, onReady, onClose }: WaitingRoomModalProps) {
  const { publicKey } = useWallet();

  if (!roomState) {
    return null;
  }

  const currentPlayer = roomState.players.find(p => p.address === publicKey?.toBase58());
  const isEliminated = currentPlayer?.eliminated || false;
  const canProceed = roomState.isFull && roomState.allPaid && !roomState.started;

  /**
   * Get display text for player
   * @param player - Player info
   * @returns Display text
   */
  const getPlayerDisplay = (player: BattlePlayer): string => {
    if (player.nickname) {
      return player.nickname;
    }
    return `${player.address.slice(0, 4)}...${player.address.slice(-4)}`;
  };

  /**
   * Get round display text
   * @returns Round text
   */
  const getRoundText = (): string => {
    if (roomState.currentRound === 1) {
      return 'Round 1';
    }
    if (roomState.config.size === 2) {
      return 'Final';
    }
    if (roomState.currentRound === 2) {
      return 'Semi-Final';
    }
    if (roomState.currentRound === 3) {
      return 'Final';
    }
    return `Round ${roomState.currentRound}`;
  };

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
        disabled={!onClose}
      >
        <TouchableOpacity
          style={styles.modalContent}
          activeOpacity={1}
          onPress={(e) => e.stopPropagation()}
        >
          <Image source={Images.msgBox} style={styles.modalFrame} resizeMode="stretch" />
          
          {onClose && (
            <TouchableOpacity style={styles.closeButton} onPress={onClose} activeOpacity={0.7}>
              <Image source={Images.btnExit} style={styles.closeIcon} resizeMode="contain" />
            </TouchableOpacity>
          )}

          <View style={styles.content}>
            <Text style={styles.title}>Waiting Room</Text>
            
            {roomState.finished ? (
              <View style={styles.finishedContainer}>
                <Text style={styles.finishedText}>
                  {roomState.winner === publicKey?.toBase58() ? 'You Won!' : 'Battle Finished'}
                </Text>
                {roomState.winner && roomState.winner !== publicKey?.toBase58() && (
                  <Text style={styles.winnerText}>
                    Winner: {getPlayerDisplay(roomState.players.find(p => p.address === roomState.winner)!)}
                  </Text>
                )}
              </View>
            ) : (
              <>
                <View style={styles.roundContainer}>
                  <Text style={styles.roundText}>{getRoundText()}</Text>
                  <Text style={styles.roomInfo}>
                    {roomState.players.filter(p => !p.eliminated).length} / {roomState.config.size} Players
                  </Text>
                </View>

                <View style={styles.playersContainer}>
                  {roomState.players.map((player, index) => {
                    const isCurrentPlayer = player.address === publicKey?.toBase58();
                    const isEliminatedPlayer = player.eliminated;
                    
                    return (
                      <View
                        key={player.address}
                        style={[
                          styles.playerItem,
                          isEliminatedPlayer && styles.playerItemEliminated,
                          isCurrentPlayer && styles.playerItemCurrent,
                        ]}
                      >
                        <Text
                          style={[
                            styles.playerName,
                            isEliminatedPlayer && styles.playerNameEliminated,
                            isCurrentPlayer && styles.playerNameCurrent,
                          ]}
                        >
                          {isCurrentPlayer ? 'You' : getPlayerDisplay(player)}
                        </Text>
                        {player.paid && (
                          <Text style={styles.playerPaid}>✓ Paid</Text>
                        )}
                        {isEliminatedPlayer && (
                          <Text style={styles.playerEliminated}>Eliminated</Text>
                        )}
                        {player.hasBye && (
                          <Text style={styles.playerBye}>🎁 Bye (Auto Advance)</Text>
                        )}
                        {!isEliminatedPlayer && roomState.started && (
                          <Text style={styles.playerScore}>Score: {player.score.toLocaleString()}</Text>
                        )}
                      </View>
                    );
                  })}
                </View>

                {!roomState.isFull && (
                  <View style={styles.waitingContainer}>
                    <ActivityIndicator size="small" color="#ffd800" />
                    <Text style={styles.waitingText}>
                      Waiting for {roomState.config.size - roomState.players.length} more player(s)...
                    </Text>
                  </View>
                )}

                {roomState.isFull && !roomState.allPaid && (
                  <View style={styles.waitingContainer}>
                    <ActivityIndicator size="small" color="#ffd800" />
                    <Text style={styles.waitingText}>
                      Waiting for all players to pay...
                    </Text>
                  </View>
                )}

                {canProceed && !isEliminated && !currentPlayer?.hasBye && (
                  <TouchableOpacity
                    style={styles.readyButton}
                    onPress={onReady}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.readyButtonText}>Ready to Start</Text>
                  </TouchableOpacity>
                )}

                {roomState.started && currentPlayer?.hasBye && (
                  <View style={styles.byeContainer}>
                    <Text style={styles.byeText}>
                      🎁 You have a BYE! You automatically advance to the next round.
                    </Text>
                    <Text style={styles.byeSubtext}>
                      Waiting for other matches to complete...
                    </Text>
                  </View>
                )}
              </>
            )}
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
  modalContent: {
    width: '90%',
    maxWidth: 450,
    minHeight: 400,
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
  closeButton: {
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
  content: {
    width: '100%',
    padding: 32,
    paddingTop: 60,
    paddingBottom: 40,
    zIndex: 1,
    alignItems: 'center',
  },
  title: {
    fontSize: Math.min(SCREEN_WIDTH * 0.07, 28),
    fontWeight: 'bold',
    color: '#ffd800',
    marginBottom: 20,
    textAlign: 'center',
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  roundContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 20,
    padding: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 8,
  },
  roundText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffd800',
    marginBottom: 4,
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  roomInfo: {
    fontSize: 14,
    color: '#fff',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  playersContainer: {
    width: '100%',
    gap: 8,
    marginBottom: 20,
    maxHeight: 300,
  },
  playerItem: {
    backgroundColor: 'rgba(139, 115, 85, 0.6)',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 216, 0, 0.5)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  playerItemEliminated: {
    opacity: 0.4,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderColor: 'rgba(100, 100, 100, 0.3)',
  },
  playerItemCurrent: {
    borderColor: '#ffd800',
    borderWidth: 2,
    backgroundColor: 'rgba(255, 216, 0, 0.2)',
  },
  playerName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    flex: 1,
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  playerNameEliminated: {
    color: '#999',
    textDecorationLine: 'line-through',
  },
  playerNameCurrent: {
    color: '#ffd800',
    fontWeight: 'bold',
  },
  playerPaid: {
    fontSize: 12,
    color: '#4CAF50',
    marginLeft: 8,
    fontWeight: '600',
  },
  playerEliminated: {
    fontSize: 12,
    color: '#ff6b6b',
    marginLeft: 8,
    fontWeight: '600',
  },
  playerScore: {
    fontSize: 12,
    color: '#ffd800',
    marginLeft: 8,
    fontWeight: '600',
  },
  waitingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  waitingText: {
    fontSize: 14,
    color: '#fff',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  readyButton: {
    backgroundColor: '#ffd800',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
    marginTop: 20,
    minWidth: 200,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#ffd800',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  readyButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  finishedContainer: {
    alignItems: 'center',
    padding: 20,
  },
  finishedText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffd800',
    marginBottom: 12,
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  winnerText: {
    fontSize: 16,
    color: '#fff',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  byeContainer: {
    width: '100%',
    marginTop: 20,
    padding: 16,
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#4CAF50',
    alignItems: 'center',
  },
  byeText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4CAF50',
    textAlign: 'center',
    marginBottom: 8,
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  byeSubtext: {
    fontSize: 14,
    color: '#fff',
    textAlign: 'center',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
});

