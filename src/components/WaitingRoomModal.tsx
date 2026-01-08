/**
 * Waiting Room Modal Component
 * Displays players waiting for battle and shows eliminated players dimmed
 * Modern Dark/Neon Style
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
  Platform,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Images } from '../constants/assets';
import { BattleRoomState, BattlePlayer } from '../types/game';
import { useWallet } from '../contexts/WalletContext';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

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
  const insets = useSafeAreaInsets();

  if (!roomState) {
    return null;
  }

  const currentPlayer = roomState.players.find(p => p.address === publicKey?.toBase58());
  const isEliminated = currentPlayer?.eliminated || false;
  // Can proceed if full, all paid, and not started (or if started and we are viewing results/bye)
  const isFull = roomState.isFull;
  const allPaid = roomState.allPaid;

  // Logic to determine status message
  let statusMessage = "Waiting for players...";
  let statusColor = "#ffd800"; // Gold

  if (!isFull) {
    statusMessage = `Waiting for ${roomState.config.size - roomState.players.length} Player(s)...`;
  } else if (!allPaid) {
    statusMessage = "Waiting for Payments...";
    statusColor = "#00E0FF"; // Cyan
  } else if (!roomState.started) {
    statusMessage = "Ready to Start!";
    statusColor = "#4CAF50"; // Green
  }

  /**
   * Get display text for player
   */
  const getPlayerDisplay = (player: BattlePlayer): string => {
    if (player.nickname) return player.nickname;
    return `${player.address.slice(0, 4)}...${player.address.slice(-4)}`;
  };

  return (
    <View style={[styles.overlay, StyleSheet.absoluteFill]} pointerEvents="auto">
      <View style={[styles.modalContainer, { marginTop: insets.top + 20 }]}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>BATTLE ARENA</Text>

          {/* Custom Room ID Display */}
          {roomState.customId && (
            <View style={styles.customIdContainer}>
              <Text style={styles.customIdLabel}>ROOM ID</Text>
              <TouchableOpacity
                style={styles.customIdBadge}
                activeOpacity={0.8}
              // Could add copy to clipboard here later
              >
                <Text style={styles.customIdText}>{roomState.customId}</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.badgeContainer}>
            <View style={[styles.statusBadge, { borderColor: statusColor }]}>
              <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
              <Text style={[styles.statusText, { color: statusColor }]}>{statusMessage}</Text>
            </View>
            <View style={styles.roomInfoBadge}>
              <Text style={styles.roomInfoText}>Fee: {roomState.config.entryFee} SOL</Text>
            </View>
          </View>
        </View>

        {/* Players Grid with ScrollView */}
        <View style={styles.gridContainer}>
          <ScrollView
            style={{ flexGrow: 0 }} // Ensure the ScrollView itself doesn't force expansion
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.playersGrid}>
              {Array.from({ length: roomState.config.size }).map((_, index) => {
                const player = roomState.players[index];

                // Determine layout columns
                const size = roomState.config.size;
                let columns = 2;
                if (size > 4) columns = 3;
                if (size > 9) columns = 4;

                // Simple percentage width calculation with gap accounting
                // 2 cols: ~48% | 3 cols: ~31% | 4 cols: ~23%
                const widthPercent = columns === 2 ? '48%' : columns === 3 ? '31%' : '23%';

                const isSlotEmpty = !player;

                if (isSlotEmpty) {
                  return (
                    <View
                      key={`empty-${index}`}
                      style={[
                        styles.playerCard,
                        styles.playerCardEmpty,
                        { width: widthPercent }
                      ]}
                    >
                      <ActivityIndicator color="rgba(255,255,255,0.2)" />
                      <Text style={styles.emptyText}>Wait...</Text>
                    </View>
                  );
                }

                const isCurrentPlayer = player.address === publicKey?.toBase58();
                const isPaid = player.paid;
                const isEliminatedPlayer = player.eliminated;
                const isWinner = roomState.winner === player.address;

                return (
                  <View
                    key={player.address}
                    style={[
                      styles.playerCard,
                      isCurrentPlayer && styles.playerCardCurrent,
                      isEliminatedPlayer && styles.playerCardEliminated,
                      isWinner && styles.playerCardWinner,
                      { width: widthPercent }
                    ]}
                  >
                    <View style={styles.avatarContainer}>
                      <Image
                        source={isCurrentPlayer ? Images.cell01 : Images.cell02}
                        style={styles.avatar}
                        resizeMode="contain"
                      />
                      {isPaid && <View style={styles.paidBadge}><Text style={styles.checkMark}>✓</Text></View>}
                    </View>

                    <Text style={[styles.playerName, isCurrentPlayer && styles.playerNameCurrent]} numberOfLines={1}>
                      {isCurrentPlayer ? 'YOU' : getPlayerDisplay(player)}
                    </Text>

                    {isEliminatedPlayer ? (
                      <Text style={styles.statusLabelEliminated}>ELIMINATED</Text>
                    ) : isWinner ? (
                      <Text style={styles.statusLabelWinner}>WINNER</Text>
                    ) : (
                      <Text style={styles.statusLabelReady}>{isPaid ? 'READY' : 'UNPAID'}</Text>
                    )}
                  </View>
                );
              })}
            </View>
          </ScrollView>
        </View>

        {/* Footer Actions */}
        <View style={styles.footer}>
          {isFull && !allPaid && (
            <Text style={styles.footerHint}>
              {currentPlayer?.paid
                ? "Waiting for opponents to complete payment..."
                : "Please complete payment to join."}
            </Text>
          )}

          {allPaid && !roomState.started && onReady && (
            <TouchableOpacity
              style={styles.actionButton}
              onPress={onReady}
              activeOpacity={0.8}
            >
              <Text style={styles.actionButtonText}>ENTER BATTLE</Text>
            </TouchableOpacity>
          )}

          {onClose && (
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={styles.closeButtonText}>LEAVE ROOM</Text>
            </TouchableOpacity>
          )}
        </View>

      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 5, 10, 0.9)', // Deep dark background
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalContainer: {
    width: '90%',
    maxWidth: 400,
    backgroundColor: 'rgba(20, 20, 30, 0.95)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 216, 0, 0.2)',
    overflow: 'hidden',
    padding: 24,
    shadowColor: '#ffd800',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
    maxHeight: '80%',
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 1,
    textShadowColor: 'rgba(255, 216, 0, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
    marginBottom: 16,
    fontStyle: 'italic',
  },
  customIdContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  customIdLabel: {
    color: '#888',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginBottom: 4,
  },
  customIdBadge: {
    backgroundColor: 'rgba(255, 216, 0, 0.15)',
    borderWidth: 1,
    borderColor: '#ffd800',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
  },
  customIdText: {
    color: '#ffd800',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 4,
    textShadowColor: 'rgba(255, 216, 0, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  badgeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    gap: 8,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  roomInfoBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  roomInfoText: {
    color: '#ccc',
    fontSize: 12,
    fontWeight: '600',
  },

  // Players Grid
  gridContainer: {
    marginBottom: 20,
    width: '100%',
    flexGrow: 0,
    flexShrink: 1, // Ensure it shrinks if max height is reached
  },
  scrollContent: {
    paddingVertical: 4,
    flexGrow: 0,
  },
  playersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center', // Center alignment implies fewer gaps issues
    gap: 8,
  },
  playerCard: {
    // width set dynamically
    // aspectRatio removed to allow auto-height based on content
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center', // Center content vertically
    gap: 8, // Consistent spacing between elements (Avatar, Name, Status)
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  playerCardEmpty: {
    borderStyle: 'dashed',
    justifyContent: 'center',
    minHeight: 110, // Ensure minimum height for consistency
    gap: 8,
  },
  playerCardCurrent: {
    borderColor: '#ffd800',
    backgroundColor: 'rgba(255, 216, 0, 0.05)',
  },
  playerCardEliminated: {
    opacity: 0.5,
    backgroundColor: 'rgba(20, 0, 0, 0.5)',
  },
  playerCardWinner: {
    borderColor: '#4CAF50',
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
  },

  emptyText: {
    color: 'rgba(255, 255, 255, 0.3)',
    fontSize: 12,
    fontWeight: '600',
  },
  avatarContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#333',
    marginBottom: 4, // Reduced margin
    position: 'relative',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: 24,
  },
  paidBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#4CAF50',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#1e1e1e',
  },
  checkMark: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  playerName: {
    color: '#aaa',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  playerNameCurrent: {
    color: '#fff',
    fontWeight: 'bold',
  },
  statusLabelReady: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#666',
    letterSpacing: 1,
  },
  statusLabelEliminated: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#ff4444',
  },
  statusLabelWinner: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#4CAF50',
  },

  // Footer
  footer: {
    alignItems: 'center',
    gap: 16,
  },
  footerHint: {
    color: '#888',
    fontSize: 13,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  actionButton: {
    width: '100%',
    backgroundColor: '#ffd800',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#ffd800',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 5,
  },
  actionButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1,
  },
  closeButton: {
    padding: 12,
  },
  closeButtonText: {
    color: '#ff4444', // Red for destructive action
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 1,
  }
});
