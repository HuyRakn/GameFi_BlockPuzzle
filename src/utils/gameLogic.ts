/**
 * Core game logic for Block Puzzle
 */

import { GameState, GridCell, FallingBlock, GridPosition, GameConfig } from '../types/game';
import { GRID_X, GRID_Y, getBlockShape, getBlockDimensions } from './blockTypes';

/**
 * Default game configuration
 */
export const DEFAULT_CONFIG: GameConfig = {
  levelUpLines: 10,
  scoreLine: [40, 100, 300, 1200],
  blocksOccurrence: [19, 19, 19, 12, 12, 7, 11],
  startRefreshGame: 1,
  minRefreshGame: 0.05,
  stepDecreaseRefreshGame: 0.25
};

/**
 * Initialize empty game grid
 * @returns Empty 10x20 grid
 */
export function initializeGrid(): GridCell[][] {
  const grid: GridCell[][] = [];
  for (let row = 0; row < GRID_Y; row++) {
    grid[row] = [];
    for (let col = 0; col < GRID_X; col++) {
      grid[row][col] = { occupied: false };
    }
  }
  return grid;
}

/**
 * Check if block can be placed at position
 * @param grid - Current game grid
 * @param blockShape - Block shape to check
 * @param position - Position to check
 * @returns True if block can be placed
 */
export function canPlaceBlock(
  grid: GridCell[][],
  blockShape: number[][],
  position: GridPosition
): boolean {
  const { width, height } = getBlockDimensions(blockShape);

  // Check bounds
  if (position.col < 0 || position.col + width > GRID_X) {
    return false;
  }
  if (position.row < 0 || position.row + height > GRID_Y) {
    return false;
  }

  // Check collisions
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      if (blockShape[row][col] === 1) {
        const gridRow = position.row + row;
        const gridCol = position.col + col;
        if (grid[gridRow][gridCol].occupied) {
          return false;
        }
      }
    }
  }

  return true;
}

/**
 * Place block on grid
 * @param grid - Game grid to modify
 * @param blockShape - Block shape to place
 * @param position - Position to place block
 * @param blockType - Block type index
 */
export function placeBlock(
  grid: GridCell[][],
  blockShape: number[][],
  position: GridPosition,
  blockType: number
): void {
  const { width, height } = getBlockDimensions(blockShape);

  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      if (blockShape[row][col] === 1) {
        const gridRow = position.row + row;
        const gridCol = position.col + col;
        grid[gridRow][gridCol] = {
          occupied: true,
          blockType
        };
      }
    }
  }
}

/**
 * Clear full lines and return number of lines cleared
 * @param grid - Game grid to modify
 * @returns Number of lines cleared
 */
export function clearFullLines(grid: GridCell[][]): number {
  let linesCleared = 0;
  const rowsToRemove: number[] = [];

  // Find full lines
  for (let row = 0; row < GRID_Y; row++) {
    let isFull = true;
    for (let col = 0; col < GRID_X; col++) {
      if (!grid[row][col].occupied) {
        isFull = false;
        break;
      }
    }
    if (isFull) {
      rowsToRemove.push(row);
      linesCleared++;
    }
  }

  // Remove full lines and shift down
  for (const rowIndex of rowsToRemove.reverse()) {
    grid.splice(rowIndex, 1);
    // Add empty row at top
    const newRow: GridCell[] = [];
    for (let col = 0; col < GRID_X; col++) {
      newRow[col] = { occupied: false };
    }
    grid.unshift(newRow);
  }

  return linesCleared;
}

/**
 * Calculate score from cleared lines
 * @param linesCleared - Number of lines cleared at once
 * @param level - Current level
 * @param config - Game configuration
 * @returns Score points earned
 */
export function calculateScore(
  linesCleared: number,
  level: number,
  config: GameConfig
): number {
  if (linesCleared === 0) return 0;
  const baseScore = config.scoreLine[Math.min(linesCleared - 1, 3)] || 0;
  return baseScore * level;
}

/**
 * Check if game is over (top row has blocks)
 * @param grid - Game grid to check
 * @returns True if game is over
 */
export function isGameOver(grid: GridCell[][]): boolean {
  // Check top row
  for (let col = 0; col < GRID_X; col++) {
    if (grid[0][col].occupied) {
      return true;
    }
  }
  return false;
}

/**
 * Spawn new falling block
 * @param blockType - Block type index
 * @param config - Game configuration
 * @returns New falling block
 */
export function spawnBlock(blockType: number, config: GameConfig): FallingBlock {
  const shape = getBlockShape(blockType, 0);
  const { width } = getBlockDimensions(shape);
  
  // Start at top center
  const startCol = Math.floor((GRID_X - width) / 2);
  
  return {
    typeIndex: blockType,
    rotation: 0,
    position: { row: 0, col: startCol },
    shape
  };
}

/**
 * Move falling block
 * @param grid - Current game grid
 * @param fallingBlock - Current falling block
 * @param direction - Direction to move ('left' | 'right' | 'down')
 * @returns New position or null if can't move
 */
export function moveFallingBlock(
  grid: GridCell[][],
  fallingBlock: FallingBlock,
  direction: 'left' | 'right' | 'down'
): GridPosition | null {
  const newPosition: GridPosition = { ...fallingBlock.position };

  switch (direction) {
    case 'left':
      newPosition.col -= 1;
      break;
    case 'right':
      newPosition.col += 1;
      break;
    case 'down':
      newPosition.row += 1;
      break;
  }

  if (canPlaceBlock(grid, fallingBlock.shape, newPosition)) {
    return newPosition;
  }

  return null;
}

/**
 * Rotate falling block
 * @param grid - Current game grid
 * @param fallingBlock - Current falling block
 * @returns New falling block with rotation or null if can't rotate
 */
export function rotateFallingBlock(
  grid: GridCell[][],
  fallingBlock: FallingBlock
): FallingBlock | null {
  const newRotation = (fallingBlock.rotation + 90) % 360;
  const newShape = getBlockShape(fallingBlock.typeIndex, newRotation);

  if (canPlaceBlock(grid, newShape, fallingBlock.position)) {
    return {
      ...fallingBlock,
      rotation: newRotation,
      shape: newShape
    };
  }

  return null;
}

