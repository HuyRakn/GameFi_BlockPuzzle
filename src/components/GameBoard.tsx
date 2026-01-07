/**
 * Game Board Component
 * Renders the 10x20 grid with original game assets
 * Fixed: Perfect cell display with proper aspect ratio
 */

import React from 'react';
import { View, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { GameState } from '../types/game';
import { GRID_X, GRID_Y } from '../utils/blockTypes';
import { Images, getCellImage } from '../constants/assets';

interface GameBoardProps {
  /** Current game state */
  gameState: GameState;
  /** Cell size in pixels */
  cellSize?: number;
  /** Callback when cell is pressed (for placing block) */
  onCellPress?: (row: number, col: number) => void;
}

/**
 * Game Board Component
 * @param props - Component props
 * @returns Rendered game board
 */
export function GameBoard({ gameState, cellSize = 30, onCellPress }: GameBoardProps) {
  /**
   * Render a single cell
   * @param row - Row index
   * @param col - Column index
   * @returns Cell component
   */
  const renderCell = (row: number, col: number) => {
    const cell = gameState.grid[row][col];
    const isOccupied = cell.occupied;
    
    // Check if falling block occupies this cell
    let isFallingBlock = false;
    let fallingBlockType = 0;
    if (gameState.fallingBlock) {
      const { shape, position, typeIndex } = gameState.fallingBlock;
      const blockRow = row - position.row;
      const blockCol = col - position.col;
      
      if (
        blockRow >= 0 && blockRow < shape.length &&
        blockCol >= 0 && blockCol < shape[0].length &&
        shape[blockRow][blockCol] === 1
      ) {
        isFallingBlock = true;
        fallingBlockType = typeIndex;
      }
    }

    // Determine which image to use
    let imageSource = Images.cell; // Default empty cell
    if (isOccupied && cell.blockType !== undefined) {
      imageSource = getCellImage(cell.blockType);
    } else if (isFallingBlock) {
      imageSource = getCellImage(fallingBlockType);
    }

    return (
      <TouchableOpacity
        key={`${row}-${col}`}
        style={[
          styles.cell,
          {
            width: cellSize,
            height: cellSize
          }
        ]}
        onPress={() => onCellPress?.(row, col)}
        activeOpacity={0.7}
      >
        <Image
          source={imageSource}
          style={{
            width: cellSize * 0.95, // Slightly smaller to show lighter background gap
            height: cellSize * 0.95
          }}
          resizeMode="contain"
        />
        {isFallingBlock && <View style={styles.fallingBlockOverlay} />}
      </TouchableOpacity>
    );
  };

  // Calculate total grid dimensions
  const gridWidth = GRID_X * cellSize;
  const gridHeight = GRID_Y * cellSize;

  return (
    <View style={styles.container}>
      <Image
        source={Images.bgPuzzle}
        style={styles.background}
        resizeMode="cover"
      />
      <View style={[styles.grid, { 
        width: gridWidth, 
        height: gridHeight,
        minWidth: gridWidth // Ensure minimum width to fill frame
      }]}>
        {Array.from({ length: GRID_Y }).map((_, row) => (
          <View key={row} style={styles.row}>
            {Array.from({ length: GRID_X }).map((_, col) => renderCell(row, col))}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-start', // Align left
    justifyContent: 'flex-start', // Align top to fill space
    position: 'relative',
    width: '100%',
    height: '100%'
  },
  background: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.15
  },
  grid: {
    borderWidth: 2,
    borderColor: '#555',
    backgroundColor: 'rgba(40, 40, 40, 0.8)', // Lighter dark grey background
    borderRadius: 4,
    overflow: 'hidden',
    alignSelf: 'flex-start' // Align left to fill from left
  },
  row: {
    flexDirection: 'row'
  },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: 'rgba(50, 50, 50, 0.7)' // Lighter background for cells
  },
  fallingBlockOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    pointerEvents: 'none'
  }
});