/**
 * Room Selection Modal Component
 * Allows players to select battle room size (2, 4, 6, 8, 10 players)
 * Refactored to support Custom Private Rooms (Create/Join)
 */

import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Dimensions,
  Animated,
  Platform,
  TextInput,
  KeyboardAvoidingView,
  ScrollView,
} from 'react-native';
import { BattleRoomConfig } from '../types/game';
import { getRoomState } from '../services/battleService';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CARD_WIDTH = Math.min(SCREEN_WIDTH * 0.78, 300);
const CARD_HEIGHT = Math.min(SCREEN_HEIGHT * 0.52, 480);
const CARD_SPACING = CARD_WIDTH + 16;

const ENTRY_FEES = [0.001, 0.002, 0.005, 0.01, 0.05, 0.1];
const ROOM_SIZES = [2, 4, 6, 8, 10] as const;

/**
 * Battle room configurations with vibrant colors for better visibility
 */
const BATTLE_ROOMS: (BattleRoomConfig & {
  accent: string;
  gradientStart: string;
  gradientEnd: string;
  subtitle: string;
  icon: string;
})[] = [
    {
      size: 2,
      entryFee: 0.001,
      prizePool: 0.0018,
      accent: '#10b981',
      gradientStart: '#047857',
      gradientEnd: '#065f46',
      subtitle: 'Head-to-head duel',
      icon: '⚔️'
    },
    {
      size: 4,
      entryFee: 0.0015,
      prizePool: 0.0048,
      accent: '#3b82f6',
      gradientStart: '#2563eb',
      gradientEnd: '#1e40af',
      subtitle: 'Semi-finals bracket',
      icon: '🛡️'
    },
    {
      size: 6,
      entryFee: 0.002,
      prizePool: 0.0096,
      accent: '#a855f7',
      gradientStart: '#9333ea',
      gradientEnd: '#7e22ce',
      subtitle: 'Three 1v1s + bye rules',
      icon: '👑'
    },
    {
      size: 8,
      entryFee: 0.0025,
      prizePool: 0.016,
      accent: '#f59e0b',
      gradientStart: '#f97316',
      gradientEnd: '#ea580c',
      subtitle: 'Quarter-finals into finals',
      icon: '🏆'
    },
    {
      size: 10,
      entryFee: 0.003,
      prizePool: 0.024,
      accent: '#ec4899',
      gradientStart: '#f472b6',
      gradientEnd: '#db2777',
      subtitle: 'Five 1v1s with byes',
      icon: '💎'
    },
  ];

interface RoomSelectionModalProps {
  /** Whether modal is visible */
  visible: boolean;
  /** Callback when room is selected */
  onSelectRoom: (room: BattleRoomConfig) => void;
  /** Callback when modal is closed */
  onClose: () => void;
}

type TabType = 'quick' | 'custom';

/**
 * Room Selection Modal Component
 * @param props - Component props
 * @returns Rendered room selection modal
 */
export function RoomSelectionModal({ visible, onClose, onSelectRoom }: RoomSelectionModalProps) {
  const scrollX = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef<any>(null);
  const [currentIndex, setCurrentIndex] = useState(1);
  const [activeTab, setActiveTab] = useState<TabType>('quick');

  // Custom Room State
  const [joinRoomId, setJoinRoomId] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);

  const [customSize, setCustomSize] = useState<2 | 4 | 6 | 8 | 10>(2);
  const [selectedFeeIndex, setSelectedFeeIndex] = useState(0); // 0-5 for presets, -1 for custom
  const [customFeeText, setCustomFeeText] = useState('0.1');

  const sliderData = useMemo(() => BATTLE_ROOMS, []);

  // ... (reset logic)
  useEffect(() => {
    if (visible) {
      setJoinRoomId('');
      setJoinError(null);
      setIsJoining(false);
      // ...
    }
  }, [visible]);

  // ... (useEffect and onMomentumScrollEnd same as before) 

  const handleJoinById = async () => {
    if (joinRoomId.length !== 6) return;

    setJoinError(null);
    setIsJoining(true);

    try {
      // 1. Validate Room Existence first
      await getRoomState(joinRoomId);

      // 2. If successful (no error thrown), proceed to join
      onSelectRoom({
        size: 2, // Default valid size, will be overwritten by actual room state
        entryFee: 0,
        prizePool: 0,
        isCustom: true,
        customId: joinRoomId
      });
      onClose();
    } catch (error: any) {
      // 3. Handle specific errors inline
      if (error.message.includes('not found') || error.message.includes('404')) {
        setJoinError('Room not found. Please check the ID.');
      } else if (error.message.includes('full')) {
        setJoinError('This room is already full.');
      } else {
        setJoinError('Unable to join room. Please try again.');
      }
    } finally {
      setIsJoining(false);
    }
  };

  const getActiveFee = () => {
    if (selectedFeeIndex >= 0) {
      return ENTRY_FEES[selectedFeeIndex];
    }
    const parsed = parseFloat(customFeeText);
    return isNaN(parsed) ? 0 : parsed;
  };

  const handleCreateCustom = () => {
    const fee = getActiveFee();
    if (fee <= 0) return;

    // Calculate prize pool based on size and fee
    // 2 players: 90% to winner
    // >2 players: 80% to winner/pool
    const multiplier = customSize === 2 ? 0.9 : 0.8;
    const calculatedPrizePool = customSize * fee * multiplier;

    onSelectRoom({
      size: customSize,
      entryFee: fee,
      prizePool: calculatedPrizePool,
      isCustom: true
    });
    onClose();
  };

  const onMomentumScrollEnd = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / CARD_SPACING);
    setCurrentIndex(index);
  };

  const renderItem = ({ item, index }: { item: typeof BATTLE_ROOMS[number]; index: number }) => {
    const inputRange = [
      (index - 1) * CARD_SPACING,
      index * CARD_SPACING,
      (index + 1) * CARD_SPACING,
    ];

    const scale = scrollX.interpolate({
      inputRange,
      outputRange: [0.88, 1, 0.88],
      extrapolate: 'clamp',
    });

    const opacity = scrollX.interpolate({
      inputRange,
      outputRange: [0.5, 1, 0.5],
      extrapolate: 'clamp',
    });

    const translateY = scrollX.interpolate({
      inputRange,
      outputRange: [30, 0, 30],
      extrapolate: 'clamp',
    });

    return (
      <View style={styles.cardWrapper}>
        <Animated.View
          style={[
            styles.cardContainer,
            {
              opacity,
              transform: [
                { scale },
                { translateY },
              ],
            },
          ]}
        >
          {/* Glow Effect */}
          <Animated.View
            style={[
              styles.glowEffect,
              {
                opacity: opacity.interpolate({
                  inputRange: [0.5, 1],
                  outputRange: [0.3, 0.7],
                }),
                backgroundColor: item.accent,
              }
            ]}
          />

          {/* Main Card */}
          <View style={[styles.card, { borderColor: item.accent }]}>
            {/* Gradient Background */}
            <View style={[styles.gradientBg, { backgroundColor: item.gradientEnd }]}>
              <View style={[styles.gradientOverlay, { backgroundColor: item.gradientStart }]} />
            </View>

            {/* Content */}
            <View style={styles.cardContent}>
              {/* Header */}
              <View style={styles.header}>
                <View style={[styles.iconContainer, { backgroundColor: item.accent }]}>
                  <Text style={styles.iconText}>{item.icon}</Text>
                </View>
                <View style={styles.headerTextContainer}>
                  <Text style={styles.battleTitle}>Battle {item.size}</Text>
                  <Text style={styles.subtitle}>{item.subtitle}</Text>
                </View>
              </View>

              {/* Stats Container */}
              <View style={styles.statsContainer}>
                {/* Entry Fee */}
                <View style={[styles.statBox, {
                  borderColor: item.accent,
                  backgroundColor: `${item.accent}15`,
                }]}>
                  <View style={styles.statHeader}>
                    <View style={[styles.statDot, { backgroundColor: item.accent }]} />
                    <Text style={styles.statLabel}>ENTRY FEE</Text>
                  </View>
                  <Text style={[styles.statValue, { color: '#ffffff' }]}>
                    {item.entryFee} SOL
                  </Text>
                </View>

                {/* Prize Pool */}
                <View style={[styles.statBox, styles.prizeBox]}>
                  <View style={styles.statHeader}>
                    <View style={[styles.statDot, { backgroundColor: '#fbbf24' }]} />
                    <Text style={styles.statLabel}>PRIZE POOL</Text>
                  </View>
                  <Text style={[styles.statValue, { color: '#fbbf24' }]}>
                    {item.prizePool.toFixed(4)} SOL
                  </Text>
                  <View style={styles.winnerBadge}>
                    <Text style={styles.winnerText}>🏆 Winner 80%</Text>
                  </View>
                </View>
              </View>

              {/* Game Rules */}
              <View style={styles.rulesContainer}>
                <View style={styles.ruleItem}>
                  <View style={[styles.ruleBullet, { backgroundColor: '#ffffff' }]} />
                  <Text style={styles.ruleText}>1v1 knockout tournament</Text>
                </View>
                <View style={styles.ruleItem}>
                  <View style={[styles.ruleBullet, { backgroundColor: '#ffffff' }]} />
                  <Text style={styles.ruleText}>Auto-byes for odd players</Text>
                </View>
                <View style={styles.ruleItem}>
                  <View style={[styles.ruleBullet, { backgroundColor: '#ffffff' }]} />
                  <Text style={styles.ruleText}>Fast-paced matches</Text>
                </View>
              </View>

              {/* Select Button */}
              <TouchableOpacity
                style={[styles.selectButton, { backgroundColor: item.accent }]}
                activeOpacity={0.8}
                onPress={() => {
                  onSelectRoom({ ...item, isCustom: false }); // Explicitly not custom
                  onClose();
                }}
              >
                <Text style={styles.selectButtonText}>JOIN BATTLE</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </View>
    );
  };

  const renderCustomTab = () => {
    const activeFee = getActiveFee();
    const multiplier = customSize === 2 ? 0.9 : 0.8;
    const prizePool = activeFee * customSize * multiplier;

    return (
      <View style={styles.customTabContainer}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Join Room Section */}
          <View style={styles.customSection}>
            <Text style={styles.customSectionTitle}>Join Private Room</Text>
            <Text style={styles.customSectionSubtitle}>Enter the 6-digit room code shared by your friend.</Text>

            <View style={styles.joinInputContainer}>
              <View style={styles.inputWrapper}>
                {/* Hidden Input for handling typing */}
                <TextInput
                  style={styles.hiddenInput}
                  keyboardType="numeric"
                  maxLength={6}
                  value={joinRoomId}
                  onChangeText={setJoinRoomId}
                  caretHidden
                />

                {/* Visual Boxes */}
                <View style={styles.codeBoxesContainer} pointerEvents="none">
                  {[...Array(6)].map((_, index) => (
                    <View
                      key={index}
                      style={[
                        styles.codeBox,
                        joinRoomId.length === index && styles.codeBoxActive,
                        joinRoomId.length > index && styles.codeBoxFilled
                      ]}
                    >
                      <Text style={styles.codeText}>
                        {joinRoomId[index] || ''}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Error Message */}
              {joinError && (
                <Text style={styles.errorText}>{joinError}</Text>
              )}

              <TouchableOpacity
                style={[
                  styles.actionButton,
                  {
                    backgroundColor: joinRoomId.length === 6 && !isJoining ? '#10b981' : '#334155',
                    width: '100%',
                    height: 56,
                    marginTop: 16,
                    opacity: isJoining ? 0.7 : 1
                  }
                ]}
                disabled={joinRoomId.length !== 6 || isJoining}
                onPress={handleJoinById}
              >
                <Text style={[styles.actionButtonText, { color: joinRoomId.length === 6 && !isJoining ? '#fff' : '#94a3b8' }]}>
                  {isJoining ? 'CHECKING...' : 'JOIN BATTLE'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Create Room Section */}
          <View style={styles.customSection}>
            <Text style={styles.customSectionTitle}>Create Private Room</Text>
            <Text style={styles.customSectionSubtitle}>Customize your battle arena.</Text>

            {/* Room Size Selector */}
            <Text style={styles.optionLabel}>PLAYERS</Text>
            <View style={styles.optionsGrid}>
              {ROOM_SIZES.map((size) => (
                <TouchableOpacity
                  key={size}
                  style={[
                    styles.optionButton,
                    customSize === size && styles.optionButtonActive
                  ]}
                  onPress={() => setCustomSize(size as any)}
                >
                  <Text style={[
                    styles.optionText,
                    customSize === size && styles.optionTextActive
                  ]}>{size}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Entry Fee Selector */}
            <Text style={styles.optionLabel}>ENTRY FEE (SOL)</Text>
            <View style={styles.optionsGrid}>
              {ENTRY_FEES.map((fee, index) => (
                <TouchableOpacity
                  key={fee}
                  style={[
                    styles.optionButton,
                    selectedFeeIndex === index && styles.optionButtonActive
                  ]}
                  onPress={() => setSelectedFeeIndex(index)}
                >
                  <Text style={[
                    styles.optionText,
                    selectedFeeIndex === index && styles.optionTextActive
                  ]}>{fee}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  selectedFeeIndex === -1 && styles.optionButtonActive,
                  { minWidth: 80 }
                ]}
                onPress={() => setSelectedFeeIndex(-1)}
              >
                <Text style={[
                  styles.optionText,
                  selectedFeeIndex === -1 && styles.optionTextActive
                ]}>Custom</Text>
              </TouchableOpacity>
            </View>

            {/* Custom Fee Input */}
            {selectedFeeIndex === -1 && (
              <View style={styles.customFeeContainer}>
                <Text style={styles.currencyPrefix}>SOL</Text>
                <TextInput
                  style={styles.customFeeInput}
                  value={customFeeText}
                  onChangeText={setCustomFeeText}
                  keyboardType="numeric"
                  placeholder="0.1"
                  placeholderTextColor="#64748b"
                />
              </View>
            )}

            {/* Summary */}
            <View style={styles.summaryContainer}>
              <Text style={styles.summaryText}>
                Prize Pool: <Text style={styles.summaryHighlight}>
                  {prizePool.toFixed(4)} SOL
                </Text>
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: '#3b82f6', marginTop: 12 }]}
              onPress={handleCreateCustom}
            >
              <Text style={styles.actionButtonText}>CREATE ROOM</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={styles.blurOverlay} />

        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={styles.titleContainer}>
              <Text style={styles.modalTitle}>Select Battle Room</Text>
              <Text style={styles.modalSubtitle}>Choose your challenge</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton} activeOpacity={0.7}>
              <Text style={styles.closeIcon}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Tabs */}
          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[styles.tabButton, activeTab === 'quick' && styles.activeTab]}
              onPress={() => setActiveTab('quick')}
            >
              <Text style={[styles.tabText, activeTab === 'quick' && styles.activeTabText]}>Quick Match</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tabButton, activeTab === 'custom' && styles.activeTab]}
              onPress={() => setActiveTab('custom')}
            >
              <Text style={[styles.tabText, activeTab === 'custom' && styles.activeTabText]}>Custom Room</Text>
            </TouchableOpacity>
          </View>

          {activeTab === 'quick' ? (
            /* Carousel */
            <>
              <View style={styles.carouselContainer}>
                <Animated.FlatList
                  ref={flatListRef}
                  data={sliderData}
                  keyExtractor={(item) => `room-${item.size}`}
                  horizontal
                  pagingEnabled={false}
                  showsHorizontalScrollIndicator={false}
                  snapToInterval={CARD_SPACING}
                  snapToAlignment="start"
                  decelerationRate="fast"
                  contentContainerStyle={{
                    paddingHorizontal: (SCREEN_WIDTH - CARD_WIDTH) / 2,
                  }}
                  onScroll={Animated.event(
                    [{ nativeEvent: { contentOffset: { x: scrollX } } }],
                    { useNativeDriver: true },
                  )}
                  scrollEventThrottle={16}
                  renderItem={renderItem}
                  onMomentumScrollEnd={onMomentumScrollEnd}
                />
              </View>

              {/* Pagination Dots */}
              <View style={styles.paginationContainer}>
                {sliderData.map((item, index) => {
                  const isActive = index === currentIndex;

                  return (
                    <View
                      key={`dot-${item.size}`}
                      style={[
                        styles.paginationDot,
                        {
                          backgroundColor: isActive ? item.accent : '#64748b',
                          width: isActive ? 24 : 8,
                          opacity: isActive ? 1 : 0.4,
                        },
                      ]}
                    />
                  );
                })}
              </View>

              {/* Hint */}
              <View style={styles.hintContainer}>
                <Text style={styles.hintText}>← Swipe to explore more →</Text>
              </View>
            </>
          ) : (
            renderCustomTab()
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  // ... (previous styles)
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  blurOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
  },
  modalContainer: {
    width: '100%',
    maxHeight: SCREEN_HEIGHT * 0.9,
    paddingVertical: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  titleContainer: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  modalSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94a3b8',
    marginTop: 4,
    letterSpacing: 0.3,
  },
  closeButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  closeIcon: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
  // Tabs
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 24,
    marginBottom: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    padding: 4,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  activeTab: {
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  tabText: {
    color: '#94a3b8',
    fontWeight: '600',
    fontSize: 14,
  },
  activeTabText: {
    color: '#fff',
    fontWeight: '800',
  },
  // Custom Tab Logic
  customTabContainer: {
    paddingHorizontal: 24,
  },
  customSection: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  customSectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 6,
  },
  customSectionSubtitle: {
    fontSize: 13,
    color: '#94a3b8',
    marginBottom: 16,
    lineHeight: 18,
  },
  input: {
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 12,
    padding: 16,
    color: '#fff',
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    letterSpacing: 4,
    marginBottom: 16,
  },
  actionButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonText: {
    fontWeight: '800',
    fontSize: 15,
    color: '#fff',
    letterSpacing: 1,
  },
  divider: {
    height: 24,
  },
  // Carousel Stuffs
  carouselContainer: {
    height: CARD_HEIGHT + 40,
    justifyContent: 'center',
  },
  cardWrapper: {
    width: CARD_SPACING,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardContainer: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  glowEffect: {
    position: 'absolute',
    width: '108%',
    height: '108%',
    borderRadius: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 40,
    shadowOpacity: 1,
  },
  card: {
    width: '100%',
    height: '100%',
    borderRadius: 24,
    backgroundColor: '#1a1f2e',
    borderWidth: 3,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 15 },
        shadowRadius: 30,
        shadowOpacity: 0.7,
      },
      android: {
        elevation: 15,
      },
    }),
  },
  gradientBg: {
    ...StyleSheet.absoluteFillObject,
  },
  gradientOverlay: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.75,
  },
  cardContent: {
    flex: 1,
    padding: 18,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 2,
  },
  iconContainer: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2.5,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    shadowOpacity: 0.3,
  },
  iconText: {
    fontSize: 24,
  },
  headerTextContainer: {
    flex: 1,
  },
  battleTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#e2e8f0',
    marginTop: 2,
    letterSpacing: 0.3,
  },
  statsContainer: {
    gap: 10,
  },
  statBox: {
    borderRadius: 14,
    padding: 13,
    borderWidth: 2,
    borderLeftWidth: 4,
  },
  prizeBox: {
    backgroundColor: 'rgba(251, 191, 36, 0.12)',
    borderColor: '#fbbf24',
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  statDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#cbd5e1',
    letterSpacing: 1,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  winnerBadge: {
    marginTop: 6,
    paddingVertical: 5,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(251, 191, 36, 0.2)',
    borderRadius: 8,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.4)',
  },
  winnerText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fbbf24',
    letterSpacing: 0.3,
  },
  rulesContainer: {
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  ruleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ruleBullet: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  ruleText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#f1f5f9',
    letterSpacing: 0.2,
    flex: 1,
  },
  selectButton: {
    height: 50,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowRadius: 12,
        shadowOpacity: 0.5,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  selectButtonText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 1.5,
    textShadowColor: 'rgba(0, 0, 0, 0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  paginationContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 20,
    marginBottom: 12,
    height: 8,
  },
  paginationDot: {
    height: 8,
    borderRadius: 4,
  },
  hintContainer: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  hintText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94a3b8',
    letterSpacing: 0.5,
  },
  joinInputContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  inputWrapper: {
    width: '100%',
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  hiddenInput: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    opacity: 0,
    zIndex: 10,
  },
  codeBoxesContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
  },
  codeBox: {
    width: 45,
    height: 54,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.15)',
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  codeBoxActive: {
    borderColor: '#3b82f6',
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
  },
  codeBoxFilled: {
    borderColor: '#10b981',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  codeText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '800',
  },
  optionLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#94a3b8',
    marginBottom: 8,
    marginTop: 8,
    letterSpacing: 1,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  optionButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  optionButtonActive: {
    backgroundColor: '#3b82f6',
    borderColor: '#60a5fa',
  },
  optionText: {
    color: '#cbd5e1',
    fontWeight: '600',
    fontSize: 14,
  },
  optionTextActive: {
    color: '#fff',
    fontWeight: '800',
  },
  summaryContainer: {
    backgroundColor: 'rgba(0,0,0,0.2)',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    alignItems: 'center',
  },
  summaryText: {
    color: '#94a3b8',
    fontSize: 13,
  },
  summaryHighlight: {
    color: '#fbbf24',
    fontWeight: 'bold',
  },
  customFeeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 16,
  },
  currencyPrefix: {
    fontSize: 16,
    fontWeight: '700',
    color: '#94a3b8',
    marginRight: 10,
  },
  customFeeInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
    width: '100%',
  },
});