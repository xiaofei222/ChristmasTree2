export enum TreeState {
  SCATTERED = 'SCATTERED',
  TREE_SHAPE = 'TREE_SHAPE'
}

export interface DualPosition {
  tree: [number, number, number];
  scatter: [number, number, number];
}

export const PALETTE = {
  EMERALD_DEEP: '#002211',
  EMERALD_LIGHT: '#2da065',
  GOLD_METALLIC: '#FFD700', // Brighter Gold
  GOLD_HIGHLIGHT: '#FFF8DC', // Cornsilk for highlights
  SILVER_METALLIC: '#E8E8E8', // New Silver
  RED_VELVET: '#8a0a0a', // Deep Ruby
  RED_BRIGHT: '#ff3333', // Bright accent red
  AMBIENT: '#020503'
};