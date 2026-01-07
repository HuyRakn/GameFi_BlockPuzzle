/**
 * Room Selection Modal Component
 * Allows players to select battle room size (2, 4, 6, 8, 10 players)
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
} from 'react-native';
import { BattleRoomConfig } from '../types/game';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CARD_WIDTH = Math.min(SCREEN_WIDTH * 0.78, 300);
const CARD_HEIGHT = Math.min(SCREEN_HEIGHT * 0.52, 480);
const CARD_SPACING = CARD_WIDTH + 16;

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

/**
 * Room Selection Modal Component
 * @param props - Component props
 * @returns Rendered room selection modal
 */
export function RoomSelectionModal({ visible, onSelectRoom, onClose }: RoomSelectionModalProps) {
  const scrollX = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef<any>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  
  const sliderData = useMemo(() => BATTLE_ROOMS, []);

  useEffect(() => {
    if (visible && flatListRef.current) {
      setTimeout(() => {
        flatListRef.current?.scrollToOffset({
          offset: 0,
          animated: false,
        });
      }, 100);
    }
  }, [visible]);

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
                  onSelectRoom(item);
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

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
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

          {/* Carousel */}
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
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
    maxHeight: SCREEN_HEIGHT * 0.85,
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
});