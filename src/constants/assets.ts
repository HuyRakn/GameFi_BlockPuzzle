/**
 * Asset paths and constants
 * Maps to original game assets
 */

/**
 * Image assets
 */
export const Images = {
  // Backgrounds
  bgPuzzle: require('../../assets/images/bg_puzzle.png'),
  background: require('../../assets/images/background.jpg'),
  menu: require('../../assets/images/menu.png'),
  
  // Buttons
  btnPlay: require('../../assets/images/btn_play.png'),
  btnPause: require('../../assets/images/btn_pause.png'),
  btnContinue: require('../../assets/images/btn_continue.png'),
  btnRestart: require('../../assets/images/btn_restart.png'),
  btnHome: require('../../assets/images/btn_home.png'),
  btnExit: require('../../assets/images/btn_exit.png'),
  btnInfo: require('../../assets/images/btn_info.png'),
  btnRotation: require('../../assets/images/btn_rotation.png'),
  btnYes: require('../../assets/images/btn_yes.png'),
  btnNot: require('../../assets/images/btn_not.png'),
  btnFullscreen: require('../../assets/images/btn_fullscreen.png'),
  
  // Game elements
  cell: require('../../assets/images/cell.png'),
  cell00: require('../../assets/images/cell_00.png'),
  cell01: require('../../assets/images/cell_01.png'),
  cell02: require('../../assets/images/cell_02.png'),
  cell03: require('../../assets/images/cell_03.png'),
  cell04: require('../../assets/images/cell_04.png'),
  cell05: require('../../assets/images/cell_05.png'),
  cell06: require('../../assets/images/cell_06.png'),
  
  // Blocks
  blockBlur: require('../../assets/images/block_blur.png'),
  blockRotation: require('../../assets/images/block_rotation.png'),
  blockDown: require('../../assets/images/block_down.png'),
  
  // UI elements
  logoMenu: require('../../assets/images/logo_menu.png'),
  logoCtl: require('../../assets/images/logo_ctl.png'),
  smallLogo: require('../../assets/images/small_logo.png'),
  iconAudio: require('../../assets/images/icon_audio.png'),
  pauseText: require('../../assets/images/pause_text.png'),
  
  // Boards
  scoreBoard: require('../../assets/images/score_board.png'),
  nextBoard: require('../../assets/images/next_board.png'),
  infoBoard: require('../../assets/images/info_board.png'),
  
  // Frames
  frameTop: require('../../assets/images/frame_top.png'),
  frameBottom: require('../../assets/images/frame_bottom.png'),
  
  // Keys
  keyLeft: require('../../assets/images/key_left.png'),
  keyRight: require('../../assets/images/key_right.png'),
  keyUp: require('../../assets/images/key_up.png'),
  keyDown: require('../../assets/images/key_down.png'),
  
  // Other
  arrow: require('../../assets/images/arrow.png'),
  msgBox: require('../../assets/images/msg_box.png'),
  msgCredits: require('../../assets/images/msg_credits.png'),
  loadingBar: require('../../assets/images/loading_bar.png')
};

/**
 * Sound assets
 */
export const Sounds = {
  click: require('../../assets/sounds/click.mp3'),
  deleteLines: require('../../assets/sounds/delete_lines.mp3'),
  gameOver: require('../../assets/sounds/game_over.mp3'),
  shiftPiece: require('../../assets/sounds/shift_piece.mp3'),
  soundtrack: require('../../assets/sounds/soundtrack.mp3'),
  bgm: require('../../assets/sounds/bgm.mp3')
};

/**
 * Get cell image by block type index
 * @param blockType - Block type index (0-6)
 * @returns Image source
 */
export function getCellImage(blockType: number): any {
  const cellImages = [
    Images.cell00,
    Images.cell01,
    Images.cell02,
    Images.cell03,
    Images.cell04,
    Images.cell05,
    Images.cell06
  ];
  return cellImages[blockType % 7] || Images.cell00;
}












