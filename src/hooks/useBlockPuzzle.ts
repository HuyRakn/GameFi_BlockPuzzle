/**
 * Custom hook for managing Block Puzzle game state
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { GameState, GameConfig } from '../types/game';
import {
  initializeGrid,
  canPlaceBlock,
  placeBlock,
  clearFullLines,
  calculateScore,
  isGameOver,
  spawnBlock,
  moveFallingBlock,
  rotateFallingBlock,
  DEFAULT_CONFIG
} from '../utils/gameLogic';
import { getBlockShape, getRandomBlockType } from '../utils/blockTypes';
import { soundManager } from '../utils/soundManager';

/**
 * Initial game state
 */
const INITIAL_STATE: GameState = {
  grid: initializeGrid(),
  fallingBlock: null,
  nextBlockType: 0,
  score: 0,
  level: 1,
  lines: 0,
  gameOver: false,
  paused: false,
  bestScore: 0
};

/**
 * Custom hook for Block Puzzle game
 * @param config - Game configuration
 * @returns Game state and control functions
 */
export function useBlockPuzzle(config: GameConfig = DEFAULT_CONFIG) {
  const [gameState, setGameState] = useState<GameState>(INITIAL_STATE);
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);
  const lastUpdateRef = useRef<number>(Date.now());
  const dropIntervalRef = useRef<number>(config.startRefreshGame * 1000);

  /**
   * Calculate current drop interval based on level
   * @param level - Current level
   * @returns Drop interval in milliseconds
   */
  const getDropInterval = useCallback((level: number): number => {
    const refreshRate = Math.max(
      config.minRefreshGame,
      config.startRefreshGame - (level - 1) * config.stepDecreaseRefreshGame
    );
    return refreshRate * 1000;
  }, [config]);

  /**
   * Initialize new game
   */
  const newGame = useCallback(() => {
    const grid = initializeGrid();
    const nextBlockType = getRandomBlockType(config.blocksOccurrence);
    const fallingBlock = spawnBlock(nextBlockType, config);
    const newNextBlockType = getRandomBlockType(config.blocksOccurrence);

    setGameState({
      grid,
      fallingBlock,
      nextBlockType: newNextBlockType,
      score: 0,
      level: 1,
      lines: 0,
      gameOver: false,
      paused: false,
      bestScore: gameState.bestScore
    });

    dropIntervalRef.current = getDropInterval(1);
    lastUpdateRef.current = Date.now();
  }, [config, gameState.bestScore, getDropInterval]);

  /**
   * Place current falling block and spawn next one
   */
  const placeFallingBlock = useCallback(() => {
    setGameState(prev => {
      if (!prev.fallingBlock) return prev;

      const newGrid = prev.grid.map(row => row.map(cell => ({ ...cell })));
      placeBlock(
        newGrid,
        prev.fallingBlock!.shape,
        prev.fallingBlock!.position,
        prev.fallingBlock!.typeIndex
      );

      // Clear full lines
      const linesCleared = clearFullLines(newGrid);
      const scoreIncrease = calculateScore(linesCleared, prev.level, config);
      const newLines = prev.lines + linesCleared;
      
      // Play sound for cleared lines
      if (linesCleared > 0) {
        soundManager.playSound('deleteLines');
      }
      
      // Level up check
      const newLevel = Math.floor(newLines / config.levelUpLines) + 1;
      const levelIncreased = newLevel > prev.level;

      // Spawn next block
      const newFallingBlock = spawnBlock(prev.nextBlockType, config);
      const newNextBlockType = getRandomBlockType(config.blocksOccurrence);

      // Check if new block can be placed
      const canPlace = canPlaceBlock(newGrid, newFallingBlock.shape, newFallingBlock.position);
      
      // Update drop interval if level increased
      if (levelIncreased) {
        dropIntervalRef.current = getDropInterval(newLevel);
      }

      return {
        ...prev,
        grid: newGrid,
        fallingBlock: canPlace ? newFallingBlock : null,
        nextBlockType: newNextBlockType,
        score: prev.score + scoreIncrease,
        level: newLevel,
        lines: newLines,
        gameOver: !canPlace || isGameOver(newGrid),
        bestScore: Math.max(prev.bestScore, prev.score + scoreIncrease)
      };
    });
  }, [config, getDropInterval]);

  /**
   * Move falling block
   * @param direction - Direction to move
   */
  const moveBlock = useCallback((direction: 'left' | 'right' | 'down') => {
    setGameState(prev => {
      if (!prev.fallingBlock || prev.gameOver || prev.paused) {
        return prev;
      }

      const newPosition = moveFallingBlock(prev.grid, prev.fallingBlock, direction);
      
      if (newPosition) {
        // If moving down, check if should place immediately
        if (direction === 'down') {
          const canMoveDown = moveFallingBlock(prev.grid, {
            ...prev.fallingBlock,
            position: newPosition
          }, 'down');
          
          if (!canMoveDown) {
            // Can't move down further, place block in next tick
            setTimeout(() => placeFallingBlock(), 50);
          }
        }

        return {
          ...prev,
          fallingBlock: {
            ...prev.fallingBlock,
            position: newPosition
          }
        };
      }

      return prev;
    });
    return true;
  }, [placeFallingBlock]);

  /**
   * Rotate falling block
   */
  const rotateBlock = useCallback(() => {
    setGameState(prev => {
      if (!prev.fallingBlock || prev.gameOver || prev.paused) {
        return prev;
      }

      const rotated = rotateFallingBlock(prev.grid, prev.fallingBlock);
      
      if (rotated) {
        return {
          ...prev,
          fallingBlock: rotated
        };
      }

      return prev;
    });
    return true;
  }, []);

  /**
   * Drop block to bottom immediately
   */
  const dropBlock = useCallback(() => {
    setGameState(prev => {
      if (!prev.fallingBlock || prev.gameOver || prev.paused) {
        return prev;
      }

      let currentBlock = prev.fallingBlock;
      let moved = true;

      while (moved) {
        const newPosition = moveFallingBlock(prev.grid, currentBlock, 'down');
        if (newPosition) {
          currentBlock = { ...currentBlock, position: newPosition };
        } else {
          moved = false;
        }
      }

      // Place block after drop
      setTimeout(() => placeFallingBlock(), 50);

      return {
        ...prev,
        fallingBlock: currentBlock
      };
    });
    return true;
  }, [placeFallingBlock]);

  /**
   * Toggle pause
   */
  const togglePause = useCallback(() => {
    setGameState(prev => ({
      ...prev,
      paused: !prev.paused
    }));
  }, []);

  /**
   * Set best score from external source
   */
  const setBestScore = useCallback((score: number) => {
    setGameState(prev => ({
      ...prev,
      bestScore: Math.max(prev.bestScore, score)
    }));
  }, []);

  /**
   * Game loop - auto drop falling block
   */
  useEffect(() => {
    if (gameState.gameOver || gameState.paused || !gameState.fallingBlock) {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
        gameLoopRef.current = null;
      }
      return;
    }

    const update = () => {
      setGameState(prev => {
        if (!prev.fallingBlock || prev.gameOver || prev.paused) {
          return prev;
        }

        const now = Date.now();
        const elapsed = now - lastUpdateRef.current;

        if (elapsed >= dropIntervalRef.current) {
          const newPosition = moveFallingBlock(prev.grid, prev.fallingBlock, 'down');
          
          if (newPosition) {
            lastUpdateRef.current = now;
            return {
              ...prev,
              fallingBlock: {
                ...prev.fallingBlock,
                position: newPosition
              }
            };
          } else {
            // Can't move down, place block
            lastUpdateRef.current = now;
            // Trigger place block in next tick
            setTimeout(() => placeFallingBlock(), 0);
            return prev;
          }
        }

        return prev;
      });
    };

    gameLoopRef.current = setInterval(update, 50); // Check every 50ms

    return () => {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
        gameLoopRef.current = null;
      }
    };
  }, [gameState.gameOver, gameState.paused, gameState.fallingBlock, placeFallingBlock]);

  /**
   * Initialize game on mount
   */
  useEffect(() => {
    newGame();
  }, []);

  return {
    gameState,
    newGame,
    moveBlock,
    rotateBlock,
    dropBlock,
    togglePause,
    setBestScore
  };
}

