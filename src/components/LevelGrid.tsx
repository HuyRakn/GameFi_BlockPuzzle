/**
 * Level Grid Component
 * Displays levels in 2 columns with lock/unlock status for Survival Mode
 */

import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ScrollView,
} from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface LevelGridProps {
  /** Current level */
  currentLevel: number;
  /** Current lines cleared */
  currentLines: number;
  /** Callback when level is unlocked */
  onUnlockLevel?: (level: number) => void;
}


/**
 * Level Grid Component
 * @param props - Component props
 * @returns Rendered level grid
 */
export function LevelGrid({ currentLevel, currentLines, onUnlockLevel }: LevelGridProps) {
  const maxLevels = 100; // Support up to level 100
  const levelsPerColumn = 6; // 6 levels per column
  const scrollViewRef = useRef<ScrollView>(null);
  
  /**
   * Calculate start level based on current level
   * Left column shows 6 consecutive levels, right column shows next 6
   * When level increases, both columns scroll down
   */
  const getStartLevel = (): number => {
    // Start from current level minus 5, but minimum is 1
    // This ensures current level is visible in left column
    // If current level is in right column range, adjust start
    if (currentLevel <= 6) {
      return 1; // Show 1-6 in left, 7-12 in right
    }
    // For higher levels, show current level in left column
    const start = Math.max(1, currentLevel - 5);
    return start;
  };

  const startLevel = getStartLevel();
  const leftColumnLevels: number[] = [];
  const rightColumnLevels: number[] = [];

  // Left column: 6 consecutive levels starting from startLevel
  for (let i = startLevel; i < startLevel + levelsPerColumn && i <= maxLevels; i++) {
    leftColumnLevels.push(i);
  }

  // Right column: next 6 consecutive levels
  for (let i = startLevel + levelsPerColumn; i < startLevel + levelsPerColumn * 2 && i <= maxLevels; i++) {
    rightColumnLevels.push(i);
  }

  // Auto-scroll to show current level when it changes
  useEffect(() => {
    if (scrollViewRef.current && currentLevel > 6) {
      // Calculate scroll position
      // Each level cell is approximately 44px (40px minHeight + 4px gap)
      const levelIndex = currentLevel - startLevel;
      const scrollY = Math.max(0, (levelIndex - 2) * 44);
      scrollViewRef.current.scrollTo({ y: scrollY, animated: true });
    }
  }, [currentLevel, startLevel]);
  
  /**
   * Check if level is unlocked
   * @param level - Level to check
   * @returns True if level is unlocked
   */
  const isLevelUnlocked = (level: number): boolean => {
    if (level <= 5) return true; // First 5 levels are always unlocked
    if (level === 6) {
      // Level 6 unlocks when reaching level 6
      return currentLevel >= 6;
    }
    // Levels 7-9 unlock when level 6 is unlocked
    if (level >= 7 && level <= 9) {
      return currentLevel >= 6;
    }
    // For level 10+, unlock when reaching that level
    return currentLevel >= level;
  };

  /**
   * Check if level is locked (level 6+)
   * @param level - Level to check
   * @returns True if level should show lock
   */
  const isLevelLocked = (level: number): boolean => {
    return level >= 6 && !isLevelUnlocked(level);
  };


  /**
   * Render a single level cell
   * @param level - Level number
   * @returns Rendered level cell
   */
  const renderLevelCell = (level: number) => {
    const unlocked = isLevelUnlocked(level);
    const locked = isLevelLocked(level);
    const isCurrent = currentLevel === level;

    return (
      <TouchableOpacity
        key={level}
        style={[
          styles.levelCell,
          isCurrent && styles.levelCellCurrent,
          !unlocked && styles.levelCellLocked,
        ]}
        activeOpacity={unlocked ? 0.7 : 1}
        onPress={() => {
          if (locked && onUnlockLevel) {
            onUnlockLevel(level);
          }
        }}
        disabled={!locked}
      >
        <View style={styles.levelCellContent}>
          <Text style={[styles.levelNumber, !unlocked && styles.levelNumberLocked]}>
            {level}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Levels</Text>
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled={true}
      >
        <View style={styles.grid}>
          <View style={styles.column}>
            {leftColumnLevels.map(level => renderLevelCell(level))}
          </View>
          <View style={styles.column}>
            {rightColumnLevels.map(level => renderLevelCell(level))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  title: {
    fontSize: Math.min(SCREEN_WIDTH * 0.04, 16),
    fontWeight: 'bold',
    color: '#ffd800',
    textAlign: 'center',
    marginBottom: 8,
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  scrollView: {
    height: 280, // 6 levels × 40px + 5 gaps × 4px + padding = ~280px
  },
  scrollContent: {
    paddingBottom: 8,
  },
  grid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  column: {
    flex: 1,
    gap: 4,
  },
  levelCell: {
    backgroundColor: 'rgba(139, 115, 85, 0.6)',
    borderRadius: 6,
    padding: 6,
    minHeight: 40,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 216, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  levelCellCurrent: {
    backgroundColor: 'rgba(255, 216, 0, 0.3)',
    borderColor: '#ffd800',
    borderWidth: 2,
  },
  levelCellLocked: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderColor: 'rgba(100, 100, 100, 0.5)',
    opacity: 0.6,
  },
  levelCellContent: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  levelNumber: {
    fontSize: Math.min(SCREEN_WIDTH * 0.04, 16),
    fontWeight: 'bold',
    color: '#ffd800',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  levelNumberLocked: {
    color: '#999',
  },
});

