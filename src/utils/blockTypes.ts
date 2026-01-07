/**
 * Block type definitions for Block Puzzle game
 * Each block is defined as a 2D array where 1 represents a filled cell
 */

/**
 * All available block types
 * @returns Array of block type definitions
 */
export const BLOCKS_TYPE: number[][][] = [
  // T-shape
  [
    [0, 1, 0],
    [1, 1, 1]
  ],
  // Plus shape
  [
    [0, 1, 0],
    [1, 1, 1],
    [0, 1, 0]
  ],
  // L-shape (right)
  [
    [0, 0, 1],
    [1, 1, 1]
  ],
  // L-shape (left)
  [
    [1, 0, 0],
    [1, 1, 1]
  ],
  // Z-shape (right)
  [
    [0, 1, 1],
    [1, 1, 0]
  ],
  // Z-shape (left)
  [
    [1, 1, 0],
    [0, 1, 1]
  ],
  // I-shape (vertical line)
  [
    [1],
    [1],
    [1],
    [1]
  ],
  // O-shape (square)
  [
    [1, 1],
    [1, 1]
  ]
];

/**
 * Grid dimensions
 */
export const GRID_X = 12; // Width (12 columns)
export const GRID_Y = 20; // Height

/**
 * Rotate a block 90 degrees clockwise
 * @param block - Block type to rotate
 * @returns Rotated block
 */
export function rotateBlock(block: number[][]): number[][] {
  const rows = block.length;
  const cols = block[0].length;
  const rotated: number[][] = [];

  // Transpose and reverse each row
  for (let col = 0; col < cols; col++) {
    rotated[col] = [];
    for (let row = rows - 1; row >= 0; row--) {
      rotated[col].push(block[row][col]);
    }
  }

  return rotated;
}

/**
 * Get block shape at specific rotation (0, 90, 180, 270 degrees)
 * @param blockType - Block type index
 * @param rotation - Rotation in degrees (0, 90, 180, 270)
 * @returns Rotated block shape
 */
export function getBlockShape(blockType: number, rotation: number): number[][] {
  let shape = BLOCKS_TYPE[blockType].map(row => [...row]);
  const rotations = rotation / 90;

  for (let i = 0; i < rotations; i++) {
    shape = rotateBlock(shape);
  }

  return shape;
}

/**
 * Get block dimensions
 * @param block - Block shape
 * @returns Object with width and height
 */
export function getBlockDimensions(block: number[][]): { width: number; height: number } {
  return {
    width: block[0]?.length || 0,
    height: block.length
  };
}

/**
 * Get random block type based on occurrence weights
 * @param blocksOccurrence - Array of occurrence weights for each block type
 * @returns Random block type index
 */
export function getRandomBlockType(blocksOccurrence: number[]): number {
  const totalWeight = blocksOccurrence.reduce((sum, weight) => sum + weight, 0);
  let random = Math.floor(Math.random() * totalWeight);
  
  for (let i = 0; i < blocksOccurrence.length; i++) {
    random -= blocksOccurrence[i];
    if (random < 0) {
      return i;
    }
  }
  
  return 0; // Fallback
}


