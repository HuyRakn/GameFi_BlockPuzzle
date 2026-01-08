/**
 * Game Screen Component
 * Main gameplay screen with controls using original assets
 * Refactored: Level in header, enlarged stats and game board, fixed bottom row visibility
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ImageBackground,
  Modal,
  Dimensions,
  Platform,
  Alert
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWallet } from '../contexts/WalletContext';
import { GameBoard } from '../components/GameBoard';
import { NextBlockPreview } from '../components/NextBlockPreview';
import { LevelGrid } from '../components/LevelGrid';
import { useBlockPuzzle } from '../hooks/useBlockPuzzle';
import { DEFAULT_CONFIG } from '../utils/gameLogic';
import { Images } from '../constants/assets';
import { soundManager } from '../utils/soundManager';
import { GRID_X, GRID_Y } from '../utils/blockTypes';
import { GameMode, BattleRoomConfig } from '../types/game';
import { useGameTransactions, calculateSurvivalFee, calculateClassicFee, getBattleRoyaleEntryFee } from '../hooks/useGameTransactions';
import { PaymentModal } from '../components/PaymentModal';
import { useBattleGame } from '../hooks/useBattleGame';
import { WaitingRoomModal } from '../components/WaitingRoomModal';
import { CountdownModal } from '../components/CountdownModal';
import { BattleTimer } from '../components/BattleTimer';
import { BattleResultsModal } from '../components/BattleResultsModal';
import { CustomAlert } from '../components/CustomAlert';
import * as userService from '../services/userService';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const MAX_BOARD_WIDTH = SCREEN_WIDTH * 0.70;
const NEXT_PREVIEW_WIDTH = SCREEN_WIDTH * 0.25;
const HEADER_HEIGHT = 46;
const STATS_ROW_HEIGHT = 90;
const CONTROLS_HEIGHT = 140;
const AVAILABLE_HEIGHT = SCREEN_HEIGHT - HEADER_HEIGHT - STATS_ROW_HEIGHT - CONTROLS_HEIGHT;
const BOARD_FRAME_BORDER = 6;
const GRID_BORDER = 4;
const CELL_SIZE_BY_WIDTH = Math.floor((MAX_BOARD_WIDTH - BOARD_FRAME_BORDER - GRID_BORDER) / GRID_X);
const FRAME_IMAGES_HEIGHT = 60;
const CELL_SIZE_BY_HEIGHT = Math.floor((AVAILABLE_HEIGHT - BOARD_FRAME_BORDER - GRID_BORDER - FRAME_IMAGES_HEIGHT) / GRID_Y);
const FINAL_CELL_SIZE = Math.min(CELL_SIZE_BY_WIDTH, CELL_SIZE_BY_HEIGHT);
const NEXT_CELL_SIZE = Math.min(SCREEN_WIDTH * 0.025, SCREEN_HEIGHT * 0.015);

interface GameScreenProps {
  /** Callback when back button is pressed */
  onBack: () => void;
  /** Selected game mode */
  gameMode: GameMode;
  /** Battle room configuration when in Battle Royale mode */
  battleRoomConfig?: BattleRoomConfig | null;
  /** Optional initial room ID to join (for Custom Rooms) */
  initialRoomId?: string;
}

/**
 * Game Screen Component
 * @param props - Component props
 * @returns Rendered game screen
 */
export function GameScreen({ onBack, gameMode, battleRoomConfig, initialRoomId }: GameScreenProps) {
  const insets = useSafeAreaInsets();

  const isBattleMode = gameMode === 'BATTLE_ROYALE';
  const battleGame = useBattleGame();
  const { publicKey } = useWallet();

  // Determine if we should show the waiting room logic (Lobby Phase)
  // This phase includes Waiting for players AND Payment phase.
  // We ONLY show the game board when we reach COUNTDOWN or PLAYING or RESULTS.
  const isLobbyPhase = isBattleMode && (
    battleGame.gameState === 'WAITING_ROOM' ||
    battleGame.gameState === 'PAYMENT'
  );

  const {
    gameState,
    newGame,
    moveBlock,
    rotateBlock,
    dropBlock,
    togglePause,
    setBestScore
  } = useBlockPuzzle(DEFAULT_CONFIG, !isLobbyPhase);

  // Load High Score
  useEffect(() => {
    if (!publicKey) return;

    const loadHighScore = async () => {
      try {
        const getModeKey = () => {
          if (gameMode === 'SURVIVAL') return 'survival';
          if (gameMode === 'CLASSIC') return 'classic';
          return null;
        };
        const modeKey = getModeKey();
        if (!modeKey) return;

        // 1. Try Load from DB
        let dbScore = 0;
        try {
          const userProfile = await userService.getUserProfile(publicKey.toBase58());
          dbScore = userProfile.highScores[modeKey] || 0;
        } catch (e) {
          // Silent fail or minimal warn
        }

        // 2. Also check local AsyncStorage as backup/sync (optimization)
        const localKey = `highscore_${gameMode}_${publicKey}`;
        const localScoreStr = await AsyncStorage.getItem(localKey);
        const localScore = localScoreStr ? parseInt(localScoreStr, 10) : 0;

        // Use maximum of both (Sync logic)
        const finalBest = Math.max(dbScore, localScore);

        setBestScore(finalBest);

        // If DB is stale compared to local, sync up
        if (localScore > dbScore) {
          userService.updateHighScore(publicKey.toBase58(), gameMode as any, localScore);
        }

      } catch (error) {
        console.warn('Failed to load high score:', error);
      }
    };

    loadHighScore();
  }, [publicKey, gameMode, setBestScore]);

  // Save High Score on Game Over or New Record
  useEffect(() => {
    if (!publicKey || !gameState.gameOver) return;

    const saveHighScore = async () => {
      try {
        const key = `highscore_${gameMode}_${publicKey}`;
        const currentHigh = await AsyncStorage.getItem(key);
        const savedVal = currentHigh ? parseInt(currentHigh, 10) : 0;

        if (gameState.score > savedVal) {
          await AsyncStorage.setItem(key, gameState.score.toString());
        }
      } catch (error) {
        console.warn('Failed to save high score:', error);
      }
    };

    saveHighScore();
  }, [gameState.gameOver, gameState.score, publicKey, gameMode]);

  const { paySurvivalFee, payClassicFee, payBattleRoyaleEntry, stakeDailyChallenge, isProcessing } = useGameTransactions();



  const [showGameOver, setShowGameOver] = useState(false);
  const [showPauseModal, setShowPauseModal] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentConfig, setPaymentConfig] = useState<{
    amount: number;
    description: string;
    onConfirm: () => Promise<{ success: boolean; error?: string }>;
  } | null>(null);
  const [hasPaidEntry, setHasPaidEntry] = useState(false);
  const [lastPaidLevel, setLastPaidLevel] = useState(0);

  // Game Loop
  const [lastTime, setLastTime] = useState(0);
  const animationFrameId = useRef<number>(0);

  // Custom Alert State
  const [showExitAlert, setShowExitAlert] = useState(false);

  const [battleTimer, setBattleTimer] = useState(180);
  const [battleTimerActive, setBattleTimerActive] = useState(false);

  const actualAvailableHeight = SCREEN_HEIGHT - insets.top - insets.bottom - HEADER_HEIGHT - STATS_ROW_HEIGHT - CONTROLS_HEIGHT;
  const cellSizeByWidth = Math.floor((MAX_BOARD_WIDTH - BOARD_FRAME_BORDER - GRID_BORDER) / GRID_X);
  const adjustedCellSize = Math.min(
    cellSizeByWidth,
    Math.floor((actualAvailableHeight - BOARD_FRAME_BORDER - GRID_BORDER - FRAME_IMAGES_HEIGHT) / GRID_Y)
  );
  const gameAreaHeight = adjustedCellSize * GRID_Y + BOARD_FRAME_BORDER + GRID_BORDER + FRAME_IMAGES_HEIGHT;
  const boardFrameHeight = adjustedCellSize * GRID_Y + GRID_BORDER;

  /**
   * Initialize sound manager
   */
  useEffect(() => {
    const initSounds = async () => {
      try {
        await soundManager.initialize();
        await soundManager.preloadSounds();
        setTimeout(() => {
          // Only play soundtrack if we are active game (or handle lobby music differently later)
          if (!isLobbyPhase) {
            soundManager.playSound('soundtrack', { loop: true, volume: 0.4 }).catch(() => { });
          }
        }, 500);
      } catch (error) {
        console.warn('Failed to initialize sounds:', error);
      }
    };

    initSounds();

    return () => {
      soundManager.stopSound('soundtrack').catch(() => { });
      soundManager.cleanup().catch(() => { });
    };
  }, [isLobbyPhase]);

  /**
   * Handle game over
   */
  useEffect(() => {
    if (gameState.gameOver && !showGameOver && !isLobbyPhase) {
      setShowGameOver(true);
      soundManager.playSound('gameOver').catch(() => { });
    }
  }, [gameState.gameOver, showGameOver, isLobbyPhase]);

  // ... (Keeping payment logic for Classic/Survival)
  /**
   * Handle classic mode level up payment (after level 7)
   */
  useEffect(() => {
    if (gameMode === 'CLASSIC' && gameState.level === 8 && lastPaidLevel < 8 && !gameState.paused) {
      const fee = calculateClassicFee(gameState.level);
      if (fee > 0) {
        setPaymentConfig({
          amount: fee,
          description: `Classic Mode - Level ${gameState.level}\nFree until level 7. Pay ${fee.toFixed(6)} SOL to continue`,
          onConfirm: async () => {
            return await payClassicFee(gameState.level);
          },
        });
        setShowPaymentModal(true);
        togglePause();
      }
    }
  }, [gameState.level, gameState.paused, gameMode, lastPaidLevel, payClassicFee, togglePause]);

  /**
  * Handle survival mode level up payment
  */
  useEffect(() => {
    if (gameMode === 'SURVIVAL' && gameState.level > 5 && gameState.level !== lastPaidLevel) {
      const fee = calculateSurvivalFee(gameState.level);
      const previousFee = calculateSurvivalFee(gameState.level - 1);

      if (fee > previousFee && !gameState.paused) {
        setPaymentConfig({
          amount: fee,
          description: `Survival Mode - Level ${gameState.level}\nPay ${fee.toFixed(6)} SOL to continue`,
          onConfirm: async () => {
            return await paySurvivalFee(gameState.level);
          },
        });
        setShowPaymentModal(true);
        togglePause();
      }
    }
  }, [gameState.level, gameState.paused, gameMode, lastPaidLevel, paySurvivalFee, togglePause]);


  /**
   * Initialize battle game when room config is provided
   */
  const joinAttempted = React.useRef(false);

  /**
   * Initialize battle game: Join existing room or Create new one
   */
  useEffect(() => {
    if (!isBattleMode || battleGame.roomState || joinAttempted.current) return;

    const initGame = async () => {
      joinAttempted.current = true; // Mark as attempted
      try {
        if (initialRoomId) {
          // Join existing room
          await battleGame.joinRoom(initialRoomId);
        } else if (battleRoomConfig) {
          if (battleRoomConfig.customId) {
            // If config has customId, it means specific room join (from Custom Join Tab)
            await battleGame.joinRoom(battleRoomConfig.customId);
          } else {
            // Create new room
            await battleGame.initializeBattle(battleRoomConfig);
          }
        }
      } catch (error: any) {
        console.error('[GameScreen] Failed to init battle:', error);
        // Fallback alert just in case, but modal usually catches this now.
        // We still keep it to prevent getting stuck in a "loading" state if something weird happens.
        Alert.alert(
          'Error',
          'Failed to join the room. Returning to menu.',
          [{ text: 'OK', onPress: onBack }]
        );
      }
    };

    initGame();
  }, [isBattleMode, battleRoomConfig, initialRoomId, battleGame, onBack]);

  /**
   * Handle battle payment when room is full
   */
  useEffect(() => {
    if (
      isBattleMode &&
      battleGame.showPayment &&
      battleGame.roomState &&
      battleRoomConfig &&
      !paymentConfig
    ) {
      const currentPlayer = battleGame.roomState.players.find(
        p => p.address === publicKey?.toBase58()
      );

      if (currentPlayer && !currentPlayer.paid) {
        const entryFee = battleRoomConfig.entryFee;
        setPaymentConfig({
          amount: entryFee,
          description: `Battle Royale Entry\nPay ${entryFee} SOL to join ${battleRoomConfig.size}-player match`,
          onConfirm: async () => {
            const result = await payBattleRoyaleEntry(entryFee);
            if (result.success && result.signature) {
              await battleGame.handlePaymentComplete(result.signature);
            }
            return result;
          },
        });
        setShowPaymentModal(true);
        // We don't need to pause game here because `isActive` is false during Lobby Phase
      }
    }
  }, [
    isBattleMode,
    battleGame.showPayment,
    battleGame.roomState,
    battleRoomConfig,
    paymentConfig,
    payBattleRoyaleEntry,
    battleGame,
    publicKey,
  ]);

  /**
   * Start battle timer when game starts
   */
  useEffect(() => {
    if (isBattleMode && battleGame.gameState === 'PLAYING' && !battleTimerActive) {
      setBattleTimerActive(true);
      newGame();
    }
  }, [isBattleMode, battleGame.gameState, battleTimerActive, newGame]);


  /**
   * Handle back button press
   */
  /**
   * Handle back button press with Safe Exit
   */
  const handleBack = () => {
    // If lobby or battle mode, normal behavior (or handle differently)
    if (isLobbyPhase || isBattleMode) {
      onBack();
      return;
    }

    // Single player modes: Confirm exit and save
    if (!gameState.gameOver) {
      togglePause(); // Ensure paused
      setShowExitAlert(true);
    } else {
      onBack();
    }
  };

  /**
   * Handle pause button
   */
  const handlePause = () => {
    if (gameState.paused) {
      togglePause();
      setShowPauseModal(false);
    } else {
      togglePause();
      setShowPauseModal(true);
    }
  };

  /**
   * Handle continue from pause
   */
  const handleContinue = () => {
    togglePause();
    setShowPauseModal(false);
  };

  /**
   * Handle exit from pause
   */
  const handleExit = () => {
    setShowPauseModal(false);
    setShowExitAlert(true);
    soundManager.playSound('click').catch(() => { });
  };

  // Logic for saving and quitting
  const handleSaveAndQuit = async () => {
    setShowExitAlert(false);
    if (publicKey) {
      const key = `highscore_${gameMode}_${publicKey}`;
      const currentHigh = await AsyncStorage.getItem(key);
      const savedVal = currentHigh ? parseInt(currentHigh, 10) : 0;

      if (gameState.score > savedVal) {
        await AsyncStorage.setItem(key, gameState.score.toString());
        userService.updateHighScore(publicKey.toBase58(), gameMode as any, gameState.score)
          .catch(err => console.warn('Exit Save Error:', err));
      }
    }
    onBack();
  };

  /**
   * Handle new game from game over
   */
  const handleNewGame = () => {
    setShowGameOver(false);
    setHasPaidEntry(false);
    setLastPaidLevel(0);
    newGame();
    soundManager.playSound('click').catch(() => { });
  };

  /**
   * Handle move with sound
   */
  const handleMove = (direction: 'left' | 'right' | 'down') => {
    if (moveBlock(direction)) {
      soundManager.playSound('click').catch(() => { });
    }
  };

  /**
   * Handle rotate with sound
   */
  const handleRotate = () => {
    if (rotateBlock()) {
      soundManager.playSound('shiftPiece').catch(() => { });
    }
  };

  /**
   * Handle drop with sound
   */
  const handleDrop = () => {
    if (dropBlock()) {
      soundManager.playSound('click').catch(() => { });
    }
  };

  /**
   * Toggle mute
   */
  const handleToggleMute = async () => {
    const newMuted = !muted;
    setMuted(newMuted);
    await soundManager.setMuted(newMuted);
    soundManager.playSound('click').catch(() => { });
  };

  // --------------------------------------------------------------------------
  // LOBBY PHASE RENDERING
  // If we are in the Waiting or Payment phase of Battle Royale, we show only the 
  // WaitingRoom view and PaymentModal overlay. We DO NOT render the Game Board.
  // --------------------------------------------------------------------------
  if (isLobbyPhase) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <ImageBackground
          source={Images.background} // Or a specific Lobby background
          style={styles.backgroundImage}
          resizeMode="cover"
        >
          {/* 
                  WaitingRoomModal is now designed as a full-screen view (no longer conditional on visibility within a modal). 
                  It handles displaying the grid of players.
                */}
          <WaitingRoomModal
            visible={true} // Always visible in this phase
            roomState={battleGame.roomState}
            onReady={() => {
              // In new flow, onReady might not be manually clicked if we auto-start, 
              // but if we keep it, it triggers countdown check.
              if (battleGame.roomState?.allPaid) {
                battleGame.startCountdown();
              }
            }}
            onClose={onBack}
          />

          {/* Payment Modal Overlay */}
          {paymentConfig && (
            <PaymentModal
              visible={showPaymentModal}
              mode={gameMode}
              amount={paymentConfig.amount}
              description={paymentConfig.description}
              onConfirm={paymentConfig.onConfirm}
              onCancel={() => {
                setShowPaymentModal(false);
                onBack(); // Leave if cancelled
              }}
              onComplete={(success) => {
                setShowPaymentModal(false);
                setPaymentConfig(null);
                if (success) {
                  if (isBattleMode) {
                    setHasPaidEntry(true);
                    // Trigger payment complete in hook
                    // The actual state transition happens inside the onConfirm logic calling handlePaymentComplete
                  }
                } else {
                  // alert handled in modal
                }
              }}
            />
          )}
        </ImageBackground>
      </View>
    );
  }

  // --------------------------------------------------------------------------
  // GAME PHASE RENDERING
  // This renders for Standard modes OR Battle Royale (Countdown/Playing/Results)
  // --------------------------------------------------------------------------

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <ImageBackground
        source={Images.background}
        style={styles.backgroundImage}
        resizeMode="cover"
      >
        {/* Header Section - Level moved here */}
        <View style={styles.header}>
          <Image
            source={Images.smallLogo}
            style={styles.smallLogo}
            resizeMode="contain"
          />

          {/* Level in center */}
          <View style={styles.levelContainer}>
            <Text style={styles.levelLabel}>Level</Text>
            <Text style={styles.levelValue}>{gameState.level}</Text>
          </View>

          <View style={styles.headerRight}>
            <TouchableOpacity onPress={handleToggleMute} style={styles.headerButton}>
              <Image
                source={Images.iconAudio}
                style={[styles.headerButtonImage, muted && styles.mutedIcon]}
                resizeMode="contain"
              />
            </TouchableOpacity>
            <TouchableOpacity onPress={handlePause} style={styles.headerButton}>
              <Image
                source={gameState.paused ? Images.btnPlay : Images.btnPause}
                style={styles.headerButtonImage}
                resizeMode="contain"
              />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleBack} style={styles.headerButton}>
              <Image
                source={Images.btnExit}
                style={styles.headerButtonImage}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Stats Row - 2 items: Score and Best, no frames */}
        <View style={styles.statsRow}>
          {/* Score */}
          <View style={styles.statBlock}>
            <Text style={styles.statLabel}>Score</Text>
            <Text style={styles.statValue} numberOfLines={1}>
              {gameState.score.toLocaleString()}
            </Text>
          </View>

          {/* Best Score */}
          <View style={styles.statBlock}>
            <Text style={styles.statLabel}>Best</Text>
            <Text style={styles.statValue} numberOfLines={1}>
              {gameState.bestScore.toLocaleString()}
            </Text>
          </View>
        </View>

        {/* Main Game Board Area with Next Preview on the right */}
        <View style={styles.gameArea}>
          {/* Game Board Container */}
          <View style={[styles.gameBoardContainer, { height: gameAreaHeight }]}>
            {/* Frame Top */}
            <Image
              source={Images.frameTop}
              style={styles.frameTop}
              resizeMode="contain"
            />

            {/* Game Board with border - Fixed to show all rows */}
            <View style={[styles.boardFrame, { height: boardFrameHeight }]}>
              <GameBoard
                gameState={gameState}
                cellSize={adjustedCellSize}
                onCellPress={() => { }}
              />
            </View>

            {/* Frame Bottom */}
            <Image
              source={Images.frameBottom}
              style={styles.frameBottom}
              resizeMode="contain"
            />
          </View>

          {/* Next Block Preview - Right side, aligned with game board */}
          <View style={[styles.nextPreviewContainer, { height: gameAreaHeight }]}>
            <View style={styles.nextPreviewBox}>
              <NextBlockPreview
                blockType={gameState.nextBlockType}
                cellSize={Math.min(adjustedCellSize * 0.85, 40)}
              />
            </View>
            <Text style={styles.nextPreviewLabel}>NEXT</Text>

            {/* Level Grid for Survival Mode */}
            {gameMode === 'SURVIVAL' && (
              <View style={styles.levelGridContainer}>
                <LevelGrid
                  currentLevel={gameState.level}
                  currentLines={gameState.lines}
                />
              </View>
            )}

            {/* Battle Timer for Battle Royale Mode */}
            {isBattleMode && battleTimerActive && (
              <View style={styles.battleTimerContainer}>
                <BattleTimer
                  initialTime={battleTimer}
                  onTimeUp={async () => {
                    setBattleTimerActive(false);
                    if (battleGame.roomState) {
                      await battleGame.submitFinalScore(gameState.score);
                    }
                  }}
                  paused={gameState.paused || gameState.gameOver}
                />
              </View>
            )}
          </View>
        </View>

        {/* Controls Section - Fixed at bottom */}
        <View style={styles.controls}>
          {/* Rotate Button */}
          <View style={styles.rotateButtonContainer}>
            <TouchableOpacity
              style={styles.rotateButton}
              onPress={handleRotate}
              disabled={gameState.gameOver || gameState.paused}
            >
              <Image
                source={Images.btnRotation}
                style={styles.rotateButtonImage}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </View>

          {/* Arrow Buttons Row */}
          <View style={styles.controlRow}>
            <TouchableOpacity
              style={styles.controlButton}
              onPress={() => handleMove('left')}
              disabled={gameState.gameOver || gameState.paused}
            >
              <Image
                source={Images.keyLeft}
                style={styles.controlButtonImage}
                resizeMode="contain"
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.controlButton}
              onPress={handleDrop}
              disabled={gameState.gameOver || gameState.paused}
            >
              <Image
                source={Images.keyDown}
                style={styles.controlButtonImage}
                resizeMode="contain"
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.controlButton}
              onPress={() => handleMove('right')}
              disabled={gameState.gameOver || gameState.paused}
            >
              <Image
                source={Images.keyRight}
                style={styles.controlButtonImage}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Pause Modal */}
        <Modal
          visible={showPauseModal}
          transparent={true}
          animationType="fade"
          onRequestClose={handleContinue}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Image
                source={Images.pauseText}
                style={styles.pauseTextImage}
                resizeMode="contain"
              />
              <TouchableOpacity
                style={styles.modalButton}
                onPress={handleContinue}
              >
                <Image
                  source={Images.btnContinue}
                  style={styles.modalContinueButtonImage}
                  resizeMode="contain"
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalButton}
                onPress={handleExit}
              >
                <Image
                  source={Images.btnExit}
                  style={styles.modalButtonImage}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Game Over Modal */}
        <Modal
          visible={showGameOver}
          transparent={true}
          animationType="fade"
          onRequestClose={() => { }}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Image
                source={Images.msgBox}
                style={styles.gameOverBoxImage}
                resizeMode="contain"
              />
              <View style={styles.gameOverContent}>
                <Text style={styles.gameOverTitle}>Game Over!</Text>
                <Text style={styles.gameOverText}>Score: {gameState.score.toLocaleString()}</Text>
                <Text style={styles.gameOverText}>Level: {gameState.level}</Text>
                <Text style={styles.gameOverText}>Lines: {gameState.lines}</Text>
                <View style={styles.gameOverButtons}>
                  <TouchableOpacity
                    style={styles.modalButton}
                    onPress={handleNewGame}
                  >
                    <Image
                      source={Images.btnRestart}
                      style={styles.modalButtonImage}
                      resizeMode="contain"
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.modalButton}
                    onPress={() => {
                      setShowGameOver(false);
                      onBack();
                    }}
                  >
                    <Image
                      source={Images.btnHome}
                      style={styles.modalButtonImage}
                      resizeMode="contain"
                    />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        </Modal>

        {/* Payment Modal for Classic/Survival */}
        {(gameMode === 'CLASSIC' || gameMode === 'SURVIVAL') && paymentConfig && (
          <PaymentModal
            visible={showPaymentModal}
            mode={gameMode}
            amount={paymentConfig.amount}
            description={paymentConfig.description}
            onConfirm={paymentConfig.onConfirm}
            onCancel={() => {
              setShowPaymentModal(false);
              onBack();
            }}
            onComplete={(success) => {
              setShowPaymentModal(false);
              setPaymentConfig(null);
              if (success) {
                setLastPaidLevel(gameState.level);
                if (gameState.paused) {
                  togglePause();
                }
              } else {
                onBack(); // or whatever logic for failed classic payment
              }
            }}
          />
        )}

        {/* Battle Countdown Modal (only in Game Phase) */}
        {isBattleMode && (
          <CountdownModal
            visible={battleGame.showCountdown}
            onFinish={() => {
              battleGame.startGame();
              setBattleTimerActive(true);
              if (gameState.paused) {
                togglePause();
              }
            }}
          />
        )}

        {/* Battle Results Modal */}
        {isBattleMode && battleGame.showResults && battleGame.roomState && (
          <BattleResultsModal
            visible={battleGame.showResults}
            roomState={battleGame.roomState}
            playerScore={gameState.score}
            onClaimPrize={battleGame.claimPrize}
            onClose={onBack}
          />
        )}
      </ImageBackground>
      <CustomAlert
        visible={showExitAlert}
        title="EXIT GAME?"
        message={`Your score: ${gameState.score}\nProgress will be saved.`}
        buttonText="Cancel"
        onClose={() => setShowExitAlert(false)}
        confirmText="Save & Quit"
        onConfirm={handleSaveAndQuit}
      />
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
    height: '100%',
    position: 'relative' // For absolute positioning of controls
  },
  // Header - Clean design
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
    height: 46,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 216, 0, 0.2)'
  },
  smallLogo: {
    width: 70,
    height: 35
  },
  levelContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1
  },
  levelLabel: {
    fontSize: 12,
    color: '#fff',
    fontWeight: 'bold',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2
  },
  levelValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffd800',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    zIndex: 2
  },
  headerButton: {
    padding: 6,
    width: 48, // Increased from 40
    height: 48, // Increased from 40
    justifyContent: 'center',
    alignItems: 'center'
  },
  headerButtonImage: {
    width: 36, // Increased from 32
    height: 36 // Increased from 32
  },
  mutedIcon: {
    opacity: 0.5
  },
  // Stats Row - 2 items: Score and Best, clean design without frames
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    height: 90,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    gap: 20
  },
  statBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(139, 115, 85, 0.15)', // Subtle bronze background
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(255, 216, 0, 0.3)', // Subtle gold border
    minHeight: 70
  },
  statLabel: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 8,
    fontWeight: 'bold',
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 3,
    letterSpacing: 1
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffd800',
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4
  },
  // Game Area - Row layout with game board and next preview side by side, centered vertically
  gameArea: {
    flex: 1, // Take all available space
    flexDirection: 'row', // Horizontal layout
    alignItems: 'center', // Center vertically - equal spacing top and bottom
    justifyContent: 'center', // Center horizontally
    paddingHorizontal: 12,
    paddingBottom: 140, // Space for controls at bottom
    paddingTop: 0,
    minHeight: 0,
    overflow: 'visible',
    gap: 12 // Space between game board and next preview
  },
  gameBoardContainer: {
    width: MAX_BOARD_WIDTH, // Use calculated max width
    maxWidth: MAX_BOARD_WIDTH, // Ensure it doesn't exceed
    alignItems: 'center', // Center content
    justifyContent: 'flex-start', // Align top to fill space
    position: 'relative'
    // Height is set inline in component
  },
  // Next Block Preview Container - Right side, aligned with top of game board
  nextPreviewContainer: {
    width: NEXT_PREVIEW_WIDTH,
    alignItems: 'center',
    justifyContent: 'flex-start', // Align to top to match game board top edge
    paddingHorizontal: 8,
    paddingTop: 0, // No padding top to align with game board top
    gap: 8 // Space between preview box and label
  },
  nextPreviewLabel: {
    fontSize: 25,
    fontWeight: '900',
    color: '#ffd800',
    marginTop: 0,
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 3,
    letterSpacing: 8
  },
  nextPreviewBox: {
    backgroundColor: 'rgba(0, 0, 0, 0.45)', // Match game board background
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(255, 216, 0, 0.5)',
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 120,
    minWidth: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4
  },
  levelGridContainer: {
    width: '100%',
    marginTop: 12,
    flex: 1,
    overflow: 'hidden',
  },
  battleTimerContainer: {
    width: '100%',
    marginTop: 12,
  },
  frameTop: {
    position: 'absolute',
    top: -12,
    width: '100%',
    height: 30,
    zIndex: 5
  },
  boardFrame: {
    width: '100%',
    maxWidth: '100%', // Ensure it doesn't exceed container
    alignItems: 'flex-start', // Align left
    justifyContent: 'flex-start', // Changed to flex-start to ensure top alignment
    marginVertical: 0, // No vertical margin to fill space
    marginRight: 0, // No margin on right to stick to frame
    paddingTop: 0, // No padding to fill exactly
    paddingBottom: 0, // No padding to fill exactly
    paddingLeft: 0, // No padding on left to stick to edge
    paddingRight: 0, // No padding on right to stick to frame
    // Height is set inline in component
    backgroundColor: 'rgba(0, 0, 0, 0.45)', // Lighter, more transparent background
    borderRadius: 4, // Reduced border radius to fit grid better
    borderWidth: 3,
    borderColor: '#8B7355',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8,
    overflow: 'hidden' // Changed to hidden to prevent overflow
  },
  frameBottom: {
    position: 'absolute',
    bottom: -12,
    width: '100%',
    height: 30,
    zIndex: 5
  },
  // Controls - Fixed at bottom, flush with bottom edge using absolute positioning
  controls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingBottom: 0, // No padding to stick to bottom edge
    paddingTop: 12,
    height: 140,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 216, 0, 0.2)',
    zIndex: 10
  },
  rotateButtonContainer: {
    alignItems: 'center',
    marginBottom: 8
  },
  rotateButton: {
    padding: 6,
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center'
  },
  rotateButtonImage: {
    width: 50,
    height: 50
  },
  controlRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12
  },
  controlButton: {
    padding: 8,
    width: 56,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center'
  },
  controlButtonImage: {
    width: 48,
    height: 48
  },
  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center'
  },
  modalContent: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20
  },
  pauseTextImage: {
    width: 320,
    height: 140,
    marginBottom: 40
  },
  gameOverBoxImage: {
    width: 320,
    height: 280,
    marginBottom: 16
  },
  gameOverContent: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    alignItems: 'center'
  },
  gameOverTitle: {
    fontSize: 28,
    color: '#ffd800',
    fontWeight: 'bold',
    marginBottom: 16,
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4
  },
  gameOverText: {
    fontSize: 18,
    color: '#fff',
    marginBottom: 8,
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2
  },
  gameOverButtons: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 16
  },
  modalButton: {
    padding: 12,
    marginVertical: 10
  },
  modalButtonImage: {
    width: 200,
    height: 80
  },
  modalContinueButtonImage: {
    width: 260,
    height: 104
  }
});
