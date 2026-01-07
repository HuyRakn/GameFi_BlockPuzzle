/**
 * Battle Results Modal Component
 * Displays battle results and allows claiming prize
 */

import React, { useState } from 'react';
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
import { CustomAlert } from './CustomAlert';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface BattleResultsModalProps {
  /** Whether modal is visible */
  visible: boolean;
  /** Battle room state */
  roomState: BattleRoomState | null;
  /** Player's final score */
  playerScore: number;
  /** Callback when prize is claimed */
  onClaimPrize: () => Promise<{ success: boolean; error?: string }>;
  /** Callback when modal is closed */
  onClose: () => void;
}

/**
 * Battle Results Modal Component
 * @param props - Component props
 * @returns Rendered battle results modal
 */
export function BattleResultsModal({
  visible,
  roomState,
  playerScore,
  onClaimPrize,
  onClose,
}: BattleResultsModalProps) {
  const { publicKey } = useWallet();
  const [isClaiming, setIsClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');

  if (!roomState || !publicKey) {
    return null;
  }

  const currentPlayer = roomState.players.find(p => p.address === publicKey.toBase58());
  const isWinner = roomState.winner === publicKey.toBase58();
  const prizeAmount = isWinner ? roomState.config.prizePool : 0;

  /**
   * Get player rank
   * @returns Player rank (1 = winner)
   */
  const getPlayerRank = (): number => {
    if (!currentPlayer) return 0;
    const sortedPlayers = [...roomState.players]
      .filter(p => !p.eliminated || p.address === publicKey.toBase58())
      .sort((a, b) => b.score - a.score);
    return sortedPlayers.findIndex(p => p.address === publicKey.toBase58()) + 1;
  };

  const rank = getPlayerRank();

  /**
   * Show custom alert
   */
  const showAlert = (title: string, message: string) => {
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertVisible(true);
  };

  /**
   * Handle claim prize
   */
  const handleClaimPrize = async () => {
    if (claimed || !isWinner || prizeAmount === 0) {
      return;
    }

    setIsClaiming(true);
    try {
      const result = await onClaimPrize();
      setIsClaiming(false);
      
      if (result.success) {
        setClaimed(true);
        showAlert('Success', `You have claimed ${prizeAmount.toFixed(4)} SOL!`);
      } else {
        showAlert('Claim Failed', result.error || 'Failed to claim prize. Please try again.');
      }
    } catch (error: any) {
      setIsClaiming(false);
      showAlert('Claim Error', error.message || 'An error occurred. Please try again.');
    }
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
      >
        <TouchableOpacity
          style={styles.modalContent}
          activeOpacity={1}
          onPress={(e) => e.stopPropagation()}
        >
          <Image source={Images.msgBox} style={styles.modalFrame} resizeMode="stretch" />
          
          <TouchableOpacity style={styles.closeButton} onPress={onClose} activeOpacity={0.7}>
            <Image source={Images.btnExit} style={styles.closeIcon} resizeMode="contain" />
          </TouchableOpacity>

          <View style={styles.content}>
            <Text style={styles.title}>Battle Results</Text>
            
            <View style={styles.resultContainer}>
              {isWinner ? (
                <>
                  <Text style={styles.winnerText}>🏆 You Won! 🏆</Text>
                  <Text style={styles.rankText}>Rank: #{rank}</Text>
                  <Text style={styles.scoreText}>Your Score: {playerScore.toLocaleString()}</Text>
                  <Text style={styles.prizeText}>Prize: {prizeAmount.toFixed(4)} SOL</Text>
                </>
              ) : (
                <>
                  <Text style={styles.loserText}>Game Over</Text>
                  <Text style={styles.rankText}>Rank: #{rank}</Text>
                  <Text style={styles.scoreText}>Your Score: {playerScore.toLocaleString()}</Text>
                  {roomState.winner && (
                    <Text style={styles.winnerInfo}>
                      Winner: {roomState.players.find(p => p.address === roomState.winner)?.nickname || 'Unknown'}
                    </Text>
                  )}
                </>
              )}
            </View>

            {/* Leaderboard */}
            <View style={styles.leaderboardContainer}>
              <Text style={styles.leaderboardTitle}>Final Rankings</Text>
              {roomState.players
                .sort((a, b) => b.score - a.score)
                .map((player, index) => {
                  const isCurrentPlayer = player.address === publicKey.toBase58();
                  return (
                    <View
                      key={player.address}
                      style={[
                        styles.leaderboardItem,
                        isCurrentPlayer && styles.leaderboardItemCurrent,
                      ]}
                    >
                      <Text style={styles.leaderboardRank}>#{index + 1}</Text>
                      <Text style={[styles.leaderboardName, isCurrentPlayer && styles.leaderboardNameCurrent]}>
                        {isCurrentPlayer ? 'You' : (player.nickname || `${player.address.slice(0, 4)}...${player.address.slice(-4)}`)}
                      </Text>
                      <Text style={styles.leaderboardScore}>{player.score.toLocaleString()}</Text>
                    </View>
                  );
                })}
            </View>

            {/* Claim Button */}
            {isWinner && prizeAmount > 0 && (
              <TouchableOpacity
                style={[styles.claimButton, (claimed || isClaiming) && styles.claimButtonDisabled]}
                onPress={handleClaimPrize}
                disabled={claimed || isClaiming}
                activeOpacity={0.7}
              >
                {isClaiming ? (
                  <ActivityIndicator size="small" color="#000" />
                ) : (
                  <Text style={styles.claimButtonText}>
                    {claimed ? 'Prize Claimed ✓' : `Claim ${prizeAmount.toFixed(4)} SOL`}
                  </Text>
                )}
              </TouchableOpacity>
            )}
          </View>
        </TouchableOpacity>
      </TouchableOpacity>

      {/* Custom Alert */}
      <CustomAlert
        visible={alertVisible}
        title={alertTitle}
        message={alertMessage}
        onClose={() => setAlertVisible(false)}
      />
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
    minHeight: 500,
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
    marginBottom: 24,
    textAlign: 'center',
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  resultContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 24,
    padding: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 12,
  },
  winnerText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffd800',
    marginBottom: 12,
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  loserText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ff6b6b',
    marginBottom: 12,
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  rankText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  scoreText: {
    fontSize: 16,
    color: '#ffd800',
    marginBottom: 8,
    fontWeight: '600',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  prizeText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginTop: 8,
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  winnerInfo: {
    fontSize: 14,
    color: '#ccc',
    marginTop: 8,
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  leaderboardContainer: {
    width: '100%',
    marginBottom: 20,
    maxHeight: 200,
  },
  leaderboardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffd800',
    marginBottom: 12,
    textAlign: 'center',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  leaderboardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    marginBottom: 6,
    backgroundColor: 'rgba(139, 115, 85, 0.4)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 216, 0, 0.3)',
  },
  leaderboardItemCurrent: {
    borderColor: '#ffd800',
    borderWidth: 2,
    backgroundColor: 'rgba(255, 216, 0, 0.2)',
  },
  leaderboardRank: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#ffd800',
    width: 40,
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  leaderboardName: {
    fontSize: 14,
    color: '#fff',
    flex: 1,
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  leaderboardNameCurrent: {
    color: '#ffd800',
    fontWeight: 'bold',
  },
  leaderboardScore: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffd800',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  claimButton: {
    backgroundColor: '#ffd800',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 32,
    minWidth: 200,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#ffd800',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  claimButtonDisabled: {
    opacity: 0.6,
    backgroundColor: '#4CAF50',
  },
  claimButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
});

