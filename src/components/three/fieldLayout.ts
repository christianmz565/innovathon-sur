import { GRID_COLS, GRID_ROWS, SECTOR_COL_RANGES } from "../../../shared/domain";

export const TILE_SIZE = 1.08;
export const TILE_GAP = 0.08;
export const TILE_STEP = TILE_SIZE + TILE_GAP; // 1.16
export const SECTOR_EXTRA_GAP = 0.48; // Space for feeder acequias & earthen bordos

const SECTOR_BREAK_COLS = [
  SECTOR_COL_RANGES.RESERVE.endCol, // after col 2 (Reserve -> Ajo)
  SECTOR_COL_RANGES.AJO.endCol, // after col 10 (Ajo -> Arroz pozas)
  SECTOR_COL_RANGES.ARROZ.endCol, // after col 15 (Arroz -> Mixta)
] as const;

function computeColumnOffsets(): readonly number[] {
  const raw: number[] = [];
  let cursor = 0;
  for (let c = 0; c < GRID_COLS; c += 1) {
    raw.push(cursor);
    cursor += TILE_STEP;
    if ((SECTOR_BREAK_COLS as readonly number[]).includes(c)) {
      cursor += SECTOR_EXTRA_GAP;
    }
  }
  const minX = raw[0]!;
  const maxX = raw[raw.length - 1]!;
  const centerX = (minX + maxX) / 2;
  return raw.map((x) => x - centerX);
}

export const COL_WORLD_X: readonly number[] = computeColumnOffsets();

export const FIELD_MIN_X = COL_WORLD_X[0]! - TILE_SIZE / 2;
export const FIELD_MAX_X = COL_WORLD_X[GRID_COLS - 1]! + TILE_SIZE / 2;
export const FIELD_WIDTH = FIELD_MAX_X - FIELD_MIN_X;

export const FIELD_DEPTH = GRID_ROWS * TILE_STEP - TILE_GAP;
export const FIELD_MIN_Z = -FIELD_DEPTH / 2;
export const FIELD_MAX_Z = FIELD_DEPTH / 2;

export function tileGridToWorld(
  rowIdx: number,
  colIdx: number,
): [number, number, number] {
  const x = COL_WORLD_X[colIdx] ?? 0;
  const z = (rowIdx - (GRID_ROWS - 1) / 2) * TILE_STEP;
  return [x, 0, z];
}

export interface SectorBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly centerX: number;
  readonly width: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly depth: number;
}

export function getSectorBounds(
  sector: keyof typeof SECTOR_COL_RANGES,
): SectorBounds {
  const { startCol, endCol } = SECTOR_COL_RANGES[sector];
  const minX = COL_WORLD_X[startCol]! - TILE_SIZE / 2;
  const maxX = COL_WORLD_X[endCol]! + TILE_SIZE / 2;
  return {
    minX,
    maxX,
    centerX: (minX + maxX) / 2,
    width: maxX - minX,
    minZ: FIELD_MIN_Z,
    maxZ: FIELD_MAX_Z,
    depth: FIELD_DEPTH,
  };
}

export const ACEQUIA_DIVIDER_X = {
  westMother: FIELD_MIN_X - 1.05,
  betweenReserveAndAjo:
    (COL_WORLD_X[SECTOR_COL_RANGES.RESERVE.endCol]! +
      COL_WORLD_X[SECTOR_COL_RANGES.AJO.startCol]!) /
    2,
  betweenAjoAndArroz:
    (COL_WORLD_X[SECTOR_COL_RANGES.AJO.endCol]! +
      COL_WORLD_X[SECTOR_COL_RANGES.ARROZ.startCol]!) /
    2,
  betweenArrozAndMixta:
    (COL_WORLD_X[SECTOR_COL_RANGES.ARROZ.endCol]! +
      COL_WORLD_X[SECTOR_COL_RANGES.MIXTA.startCol]!) /
    2,
} as const;
