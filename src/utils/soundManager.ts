/**
 * Sound Manager for Block Puzzle game
 * Handles audio playback using expo-audio
 */

import { createAudioPlayer, AudioPlayer } from 'expo-audio';
import { Sounds } from '../constants/assets';

/**
 * Sound manager instance
 */
class SoundManager {
  private sounds: Map<string, AudioPlayer> = new Map();
  private muted: boolean = false;
  private volume: number = 1.0;

  /**
   * Initialize sound manager
   */
  async initialize() {
    // expo-audio doesn't require explicit audio mode setup
    // It handles audio mode automatically
  }

  /**
   * Load a sound
   * @param name - Sound name
   * @param source - Sound source (require path)
   */
  async loadSound(name: string, source: any) {
    try {
      const player = createAudioPlayer(source, {
        volume: this.volume,
        isMuted: this.muted,
        isLooping: false,
      });
      this.sounds.set(name, player);
    } catch (error) {
      console.warn(`Failed to load sound ${name}:`, error);
    }
  }

  /**
   * Preload all game sounds
   */
  async preloadSounds() {
    try {
      if (Sounds.click) await this.loadSound('click', Sounds.click);
      if (Sounds.deleteLines) await this.loadSound('deleteLines', Sounds.deleteLines);
      if (Sounds.gameOver) await this.loadSound('gameOver', Sounds.gameOver);
      if (Sounds.shiftPiece) await this.loadSound('shiftPiece', Sounds.shiftPiece);
      if (Sounds.soundtrack) await this.loadSound('soundtrack', Sounds.soundtrack);
    } catch (error) {
      console.warn('Failed to preload some sounds:', error);
    }
  }

  /**
   * Play a sound
   * @param name - Sound name
   * @param options - Playback options
   */
  async playSound(
    name: string,
    options: { volume?: number; loop?: boolean } = {}
  ) {
    if (this.muted) return;

    let sound = this.sounds.get(name);
    if (!sound) {
      // Try to load on demand
      try {
        if (name === 'click' && Sounds.click) {
          await this.loadSound('click', Sounds.click);
          sound = this.sounds.get('click');
        } else if (name === 'deleteLines' && Sounds.deleteLines) {
          await this.loadSound('deleteLines', Sounds.deleteLines);
          sound = this.sounds.get('deleteLines');
        } else if (name === 'gameOver' && Sounds.gameOver) {
          await this.loadSound('gameOver', Sounds.gameOver);
          sound = this.sounds.get('gameOver');
        } else if (name === 'shiftPiece' && Sounds.shiftPiece) {
          await this.loadSound('shiftPiece', Sounds.shiftPiece);
          sound = this.sounds.get('shiftPiece');
        } else if (name === 'soundtrack' && Sounds.soundtrack) {
          await this.loadSound('soundtrack', Sounds.soundtrack);
          sound = this.sounds.get('soundtrack');
        }
        
        if (!sound) {
          console.warn(`Sound ${name} not available`);
          return;
        }
      } catch (error) {
        console.warn(`Failed to load sound ${name}:`, error);
        return;
      }
    }

    try {
      if (options.volume !== undefined) {
        sound.volume = options.volume;
      } else {
        sound.volume = this.volume;
      }
      sound.isLooping = options.loop ?? false;
      await sound.play();
    } catch (error) {
      console.warn(`Failed to play sound ${name}:`, error);
    }
  }

  /**
   * Stop a sound
   * @param name - Sound name
   */
  async stopSound(name: string) {
    const sound = this.sounds.get(name);
    if (sound) {
      try {
        await sound.pause();
      } catch (error) {
        console.warn(`Failed to stop sound ${name}:`, error);
      }
    }
  }

  /**
   * Set muted state
   * @param muted - Whether to mute
   */
  async setMuted(muted: boolean) {
    this.muted = muted;
    for (const [name, sound] of this.sounds.entries()) {
      try {
        sound.isMuted = muted;
      } catch (error) {
        console.warn(`Failed to mute sound ${name}:`, error);
      }
    }
  }

  /**
   * Set volume
   * @param volume - Volume (0.0 to 1.0)
   */
  async setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    for (const [name, sound] of this.sounds.entries()) {
      try {
        sound.volume = this.volume;
      } catch (error) {
        console.warn(`Failed to set volume for sound ${name}:`, error);
      }
    }
  }

  /**
   * Play background music
   * @param name - Sound name (usually 'soundtrack')
   */
  async playBackgroundMusic(name: string = 'soundtrack') {
    await this.playSound(name, { loop: true, volume: 0.5 });
  }

  /**
   * Stop background music
   * @param name - Sound name (usually 'soundtrack')
   */
  async stopBackgroundMusic(name: string = 'soundtrack') {
    await this.stopSound(name);
  }

  /**
   * Cleanup all sounds
   */
  async cleanup() {
    for (const [name, sound] of this.sounds.entries()) {
      try {
        await sound.remove();
      } catch (error) {
        console.warn(`Failed to unload sound ${name}:`, error);
      }
    }
    this.sounds.clear();
  }
}

/**
 * Global sound manager instance
 */
export const soundManager = new SoundManager();
