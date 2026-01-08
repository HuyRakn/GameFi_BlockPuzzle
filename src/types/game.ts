/**
 * Game types and interfaces for Block Puzzle
 */

/**
 * Block type definition - 2D array representing block shape
 * @example [[0, 1, 0], [1, 1, 1]] represents a T-shaped block
 */
export type BlockType = number[][];

/**
 * Grid cell state
 */
export interface GridCell {
  /** Whether this cell is occupied by a placed block */
  occupied: boolean;
  /** Block type index if occupied */
  blockType?: number;
}

/**
 * Position on the grid
 */
export interface GridPosition {
  /** Row index (0-based) */
  row: number;
  /** Column index (0-based) */
  col: number;
}

/**
 * Current falling block state
 */
export interface FallingBlock {
  /** Block type index from BLOCKS_TYPE array */
  typeIndex: number;
  /** Current rotation (0, 90, 180, 270 degrees) */
  rotation: number;
  /** Current position on grid */
  position: GridPosition;
  /** Block shape at current rotation */
  shape: BlockType;
}

/**
 * Game state
 */
export interface GameState {
  /** 10x20 grid of cells */
  grid: GridCell[][];
  /** Current falling block */
  fallingBlock: FallingBlock | null;
  /** Next block to appear */
  nextBlockType: number;
  /** Current score */
  score: number;
  /** Current level (starts at 1) */
  level: number;
  /** Total lines cleared */
  lines: number;
  /** Whether game is over */
  gameOver: boolean;
  /** Whether game is paused */
  paused: boolean;
  /** Best score (from storage) */
  bestScore: number;
}

/**
 * Game configuration
 */
export interface GameConfig {
  /** Score points for clearing 1, 2, 3, 4 lines at once */
  scoreLine: number[];
  /** Lines needed to level up */
  levelUpLines: number;
  /** Block spawn occurrence weights */
  blocksOccurrence: number[];
  /** Initial game refresh rate (seconds) */
  startRefreshGame: number;
  /** Minimum refresh rate (maximum speed) */
  minRefreshGame: number;
  /** Step decrease in refresh rate per level */
  stepDecreaseRefreshGame: number;
}

/**
 * Game mode types
 */
export type GameMode = 'CLASSIC' | 'SURVIVAL' | 'BATTLE_ROYALE' | 'DAILY_CHALLENGE';

/**
 * Survival mode configuration
 */
export interface SurvivalModeConfig {
  /** Current level (starts at 1) */
  currentLevel: number;
  /** Total fee paid so far */
  totalFeePaid: number;
  /** Next level fee */
  nextLevelFee: number;
}

/**
 * Battle room size types
 */
export type BattleRoomSize = 2 | 4 | 6 | 8 | 10;

/**
 * Battle room configuration
 */
export interface BattleRoomConfig {
  /** Room size (number of players) */
  size: BattleRoomSize;
  /** Entry fee in SOL */
  entryFee: number;
  /** Prize pool in SOL */
  prizePool: number;
  /** Whether room is custom (private with ID) */
  isCustom?: boolean;
  /** Custom ID for joining existing room */
  customId?: string;
}

/**
 * Battle player info
 */
export interface BattlePlayer {
  /** Player wallet address */
  address: string;
  /** Player nickname/display name */
  nickname?: string;
  /** Current score */
  score: number;
  /** Whether player is eliminated */
  eliminated: boolean;
  /** Whether player has paid entry fee */
  paid: boolean;
  /** Current round (for tournament bracket) */
  round: number;
  /** Opponent in current round */
  opponentId?: string;
  /** Whether player has bye in current round */
  hasBye?: boolean;
  /** Whether player disconnected */
  disconnected?: boolean;
  /** Whether player cancelled */
  cancelled?: boolean;
}

/**
 * Battle room state
 */
export interface BattleRoomState {
  /** Room ID */
  roomId: string;
  /** Custom 6-digit ID (if custom room) */
  customId?: string;
  /** Room configuration */
  config: BattleRoomConfig;
  /** List of players */
  players: BattlePlayer[];
  /** Current round number (1 = first round, 2 = semi, etc.) */
  currentRound: number;
  /** Whether room is full */
  isFull: boolean;
  /** Whether all players have paid */
  allPaid: boolean;
  /** Whether battle has started */
  started: boolean;
  /** Whether battle is finished */
  finished: boolean;
  /** Winner address */
  winner?: string;
}

/**
 * Battle match state (for tournament bracket)
 */
export interface BattleMatch {
  /** Match ID */
  matchId: string;
  /** Player 1 address */
  player1: string;
  /** Player 2 address */
  player2: string;
  /** Winner address */
  winner?: string;
  /** Round number */
  round: number;
  /** Match number in round */
  matchNumber: number;
}

/**
 * Daily Challenge configuration
 */
export interface DailyChallengeConfig {
  /** Challenge ID */
  challengeId: string;
  /** Staked amount */
  stakedAmount: number;
  /** Challenge target (score, lines, etc.) */
  target: number;
  /** Challenge type */
  challengeType: 'SCORE' | 'LINES' | 'COMBO';
  /** Completion status */
  completed: boolean;
}







