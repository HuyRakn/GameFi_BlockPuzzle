# Block Puzzle - React Native Game

A professional Block Puzzle game built with React Native (Expo), refactored from Android Native to React Native with TypeScript. **Fully integrated with original game assets, images, sounds, and animations.**

## Features

- 🎮 Classic Block Puzzle gameplay
- 📱 React Native (Expo) for cross-platform support
- 💻 TypeScript with proper type definitions
- 🎯 Professional code structure with documentation
- 🎨 **Original game assets integrated** (images, sounds, UI)
- 🔊 **Sound effects and background music**
- 🖼️ **Original game graphics and animations**

## Tech Stack

- **Framework**: React Native (Expo) ~54.0.30
- **Language**: TypeScript 5.9.2
- **Styling**: React Native StyleSheet
- **State Management**: React Hooks

## Prerequisites

- Node.js 18+
- Android Studio (for Android development)
- Expo CLI

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm start
```

3. Run on Android:
```bash
npx expo run:android
```

Or use Expo Go app:
- Press `a` to open on Android emulator/device

**Note**: Nếu gặp lỗi dependencies, chạy:
```bash
npm install --legacy-peer-deps
```

## Project Structure

```
.
├── src/
│   ├── components/      # React components
│   │   ├── GameBoard.tsx
│   │   └── NextBlockPreview.tsx
│   ├── hooks/           # Custom React hooks
│   │   └── useBlockPuzzle.ts
│   ├── screens/         # App screens
│   │   ├── GameScreen.tsx
│   │   └── HomeScreen.tsx
│   ├── types/           # TypeScript types
│   │   └── game.ts
│   └── utils/           # Utility functions
│       ├── blockTypes.ts
│       └── gameLogic.ts
├── App.tsx              # Main app component
└── package.json
```

## Game Rules

1. **Place Blocks**: Drag or tap blocks to place them on the 10x20 grid
2. **Clear Lines**: Fill complete horizontal lines to clear them
3. **Score Points**: Clear 1, 2, 3, or 4 lines at once for different scores
4. **Level Up**: Clear 10 lines to advance to the next level (game speeds up)
5. **Game Over**: Game ends when blocks reach the top row

## Controls

- **Left/Right Arrows**: Move falling block horizontally
- **Rotate Button**: Rotate block 90 degrees
- **Drop Button**: Drop block to bottom immediately
- **Pause Button**: Pause/resume game

## Assets Integration

✅ **All original assets integrated:**
- 43 game images (cells, blocks, buttons, UI elements)
- 17 sound files (click, delete lines, game over, soundtrack, etc.)
- Original CSS and fonts
- Background images and menu graphics
- Logo and branding assets

✅ **Sound System:**
- Background music (soundtrack)
- Sound effects (click, shift piece, delete lines, game over)
- Mute/unmute functionality
- Volume control

✅ **UI/UX:**
- Original game colors and design
- Original button graphics
- Original cell and block sprites
- Original score boards and info panels

## Development Notes

- Game logic is fully ported from original HTML5/JavaScript version
- All functions have proper TypeScript documentation
- Code follows React Native best practices
- **All original assets are integrated and working**
- Ready for Solana integration (next step)

## License

MIT

