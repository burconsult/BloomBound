export type ImportedMaterialRole =
  | 'skin'
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'metal'
  | 'trim'
  | 'hair'
  | 'boots'
  | 'neutral'
  | 'eyes';

export interface ImportedCharacterTheme {
  palette: Record<ImportedMaterialRole, string>;
}

export interface ImportedMeshTweak {
  match: string;
  scale?: [number, number, number];
  position?: [number, number, number];
  rotation?: [number, number, number];
  visible?: boolean;
}

export const QUATERNIUS_ANIMATED_HUMAN_ROLES: Record<string, ImportedMaterialRole> = {
  Skin: 'skin',
  Eye: 'eyes',
  Eyes: 'eyes',
  Eyebrows: 'hair',
  Hair: 'hair',
  Hair_Black: 'hair',
  Hair_Brown: 'hair',
  Brown: 'boots',
  Brown2: 'secondary',
  Brown_02: 'secondary',
  Black: 'boots',
  Grey: 'metal',
  Gold: 'accent',
  White: 'trim',
  Beige: 'trim',
  LightBrown: 'secondary',
  DarkBrown: 'primary',
  Green: 'primary',
  LightGreen: 'trim',
  LightBlue: 'trim',
  Red: 'accent',
  LimeGreen: 'trim',
  Worker_Yellow: 'accent',
  Worker_Vest: 'trim',
  Moustache: 'hair',
  Metal: 'metal',
  Metal_Dark: 'metal',
};

export const QUATERNIUS_CASUAL_HUMAN_ROLES: Record<string, ImportedMaterialRole> = {
  Shirt: 'primary',
  Dress: 'primary',
  Pants: 'secondary',
  Shoes: 'boots',
  Eyes: 'eyes',
  Skin: 'skin',
  Hair: 'hair',
};

export const REVIEW_FOX_ROLES: Record<string, ImportedMaterialRole> = {
  Main: 'primary',
  Main_Light: 'trim',
  Grey: 'secondary',
  Black: 'boots',
  Eyes: 'eyes',
};

export const REVIEW_STAG_ROLES: Record<string, ImportedMaterialRole> = {
  Material: 'primary',
  'Material.001': 'secondary',
  'Material.003': 'trim',
  'Material.010': 'boots',
  'Material.011': 'eyes',
};

export const REVIEW_WHEELBARROW_ROLES: Record<string, ImportedMaterialRole> = {
  mains: 'primary',
};

export const REVIEW_IGLOO_ROLES: Record<string, ImportedMaterialRole> = {
  _crayfishdiffuse: 'primary',
  '_crayfishdiffuse-2': 'trim',
};

export const REVIEW_DEER_ROLES: Record<string, ImportedMaterialRole> = {
  Main: 'primary',
  Main_Light: 'secondary',
  Main_Dark: 'trim',
  Hooves: 'boots',
  Eye_Lighter: 'trim',
  Eye_Black: 'eyes',
  Eye_White: 'eyes',
};

export const REVIEW_WOLF_ROLES: Record<string, ImportedMaterialRole> = {
  Main: 'primary',
  Main_Light: 'secondary',
  Eyes_Black: 'eyes',
  Nose: 'trim',
};

export const REVIEW_SHIBA_ROLES: Record<string, ImportedMaterialRole> = {
  Main: 'primary',
  Main_Light: 'secondary',
  Black: 'boots',
  Eyes_White: 'trim',
  Eyes_Pupil: 'eyes',
  Eyes_Black: 'eyes',
};

export const REVIEW_TREE_CLUSTER_RTS_ROLES: Record<string, ImportedMaterialRole> = {
  Wood: 'secondary',
  Green: 'primary',
};

export const REVIEW_RTS_ROCK_ROLES: Record<string, ImportedMaterialRole> = {
  Stone: 'primary',
  Dirt: 'secondary',
};

export const REVIEW_RTS_HUT_ROLES: Record<string, ImportedMaterialRole> = {
  Wood: 'primary',
  Stone: 'secondary',
};

export const REVIEW_RTS_BUILDING_ROLES: Record<string, ImportedMaterialRole> = {
  Wood: 'primary',
  Wood_Light: 'secondary',
  Dirt: 'secondary',
  Main: 'accent',
  Walls: 'trim',
  White: 'trim',
  Gold: 'accent',
  Stone: 'secondary',
  Stone_Light: 'trim',
};

export const REVIEW_RTS_MARKET_ROLES: Record<string, ImportedMaterialRole> = {
  Green: 'primary',
  Yellow: 'accent',
  Red: 'trim',
  Gold: 'accent',
  White: 'trim',
  Wood: 'secondary',
  Wood_Light: 'trim',
};

export const REVIEW_RTS_WINDMILL_ROLES: Record<string, ImportedMaterialRole> = {
  Walls: 'trim',
  Main: 'primary',
  Stone: 'secondary',
  Wood: 'primary',
  Fabric: 'accent',
  Stone_Light: 'trim',
  Wood_Light: 'secondary',
};

export const REVIEW_RTS_GRASS_ROLES: Record<string, ImportedMaterialRole> = {
  Atlas: 'primary',
  Dirt: 'secondary',
};

export const REVIEW_COBBLESTONE_ROLES: Record<string, ImportedMaterialRole> = {
  HalloweenBits: 'secondary',
};

export const REVIEW_FOUNTAIN_ROLES: Record<string, ImportedMaterialRole> = {
  tiny_treats_1: 'secondary',
};

export const REVIEW_FLOWERS_ROLES: Record<string, ImportedMaterialRole> = {
  Material: 'accent',
};

export const REVIEW_GOLD_ROCK_ROLES: Record<string, ImportedMaterialRole> = {
  Stone: 'secondary',
  Gold: 'accent',
};

export const REVIEW_AUTUMN_TREE_ROLES: Record<string, ImportedMaterialRole> = {
  Wood: 'secondary',
  Orange: 'primary',
  LightOrange: 'trim',
};

export const REVIEW_OAK_TREE_ROLES: Record<string, ImportedMaterialRole> = {
  FOLHAS: 'primary',
  rocks: 'secondary',
  TRONCO: 'secondary',
  ground: 'secondary',
  mound: 'primary',
  dark_green: 'primary',
  BASE: 'secondary',
};

export const REVIEW_BIRD_ROLES: Record<string, ImportedMaterialRole> = {
  lambert2SG: 'primary',
};

export const REVIEW_BEE_ROLES: Record<string, ImportedMaterialRole> = {
  FF9800: 'primary',
  '1A1A1A': 'boots',
  '80DEEA': 'trim',
};

export const REVIEW_BIRDNEST_ROLES: Record<string, ImportedMaterialRole> = {
  None: 'secondary',
};

export const REVIEW_MUSHROOM_ROLES: Record<string, ImportedMaterialRole> = {
  White: 'trim',
  LightRed: 'primary',
};

export const REVIEW_PLANT_ROLES: Record<string, ImportedMaterialRole> = {
  Leaves: 'primary',
};

export const REVIEW_GRASS_ALT_ROLES: Record<string, ImportedMaterialRole> = {
  Grass: 'primary',
};

export const REVIEW_DEAD_TREES_ROLES: Record<string, ImportedMaterialRole> = {
  MapleTree_Bark: 'secondary',
};

export const REVIEW_SAWMILL_ROLES: Record<string, ImportedMaterialRole> = {
  Atlas: 'primary',
};

export const REVIEW_GOOGLE_TREE_ROLES: Record<string, ImportedMaterialRole> = {
  Mat: 'primary',
};

export const REVIEW_WOOD_LOG_ROLES: Record<string, ImportedMaterialRole> = {
  Wood: 'primary',
  LightWood: 'secondary',
};

export const REVIEW_WOODEN_WALL_ROLES: Record<string, ImportedMaterialRole> = {
  Wood: 'primary',
  Wood_Light: 'secondary',
};

export const REVIEW_CHEST_ROLES: Record<string, ImportedMaterialRole> = {
  Atlas: 'secondary',
};

export const REVIEW_FLOWER_ZOE_ROLES: Record<string, ImportedMaterialRole> = {
  mat10: 'primary',
  mat21: 'accent',
  mat12: 'trim',
};

export const REVIEW_WATER_CAN_ROLES: Record<string, ImportedMaterialRole> = {
  mat16: 'secondary',
};

export const REVIEW_MOUNTAIN_ROLES: Record<string, ImportedMaterialRole> = {
  Stone: 'primary',
  Snow: 'trim',
  Dirt: 'secondary',
};

export const REVIEW_OCEAN_ROLES: Record<string, ImportedMaterialRole> = {
  Mat: 'accent',
};

export const REVIEW_BONFIRE_ROLES: Record<string, ImportedMaterialRole> = {
  Wood: 'primary',
  WoodSide: 'secondary',
  Stone_Dark: 'boots',
  Stone_Light: 'trim',
};

export const REVIEW_CART_ROLES: Record<string, ImportedMaterialRole> = {
  Wood: 'primary',
  DarkWood: 'secondary',
  Red: 'accent',
  Beige: 'trim',
  Stone_Dark: 'boots',
};

export const REVIEW_HEDGE_ROLES: Record<string, ImportedMaterialRole> = {
  Texture_Leaves: 'primary',
};

export const REVIEW_PATH_STRAIGHT_ROLES: Record<string, ImportedMaterialRole> = {
  Stone_Light: 'trim',
  Stone_Dark: 'secondary',
};

export const REVIEW_WELL_ROLES: Record<string, ImportedMaterialRole> = {
  Wood: 'primary',
  Bag: 'secondary',
  RoofTiles_Red: 'accent',
  Stone_Dark: 'boots',
  Stone_Light: 'trim',
};

export const REVIEW_ARCH_ROLES: Record<string, ImportedMaterialRole> = {
  Wall_Dark: 'secondary',
  Wall_Medium: 'primary',
  Wall_Highlights: 'trim',
};

export const REVIEW_BIRCH_TREE_ROLES: Record<string, ImportedMaterialRole> = {
  White: 'trim',
  Black: 'boots',
  DarkGreen: 'primary',
  Green: 'accent',
};

export const REVIEW_FLAG_ROLES: Record<string, ImportedMaterialRole> = {
  Brown: 'secondary',
  LightRed: 'accent',
};

export const REVIEW_HEART_ICON_ROLES: Record<string, ImportedMaterialRole> = {
  Red: 'accent',
};

export const REVIEW_SHIP_ROLES: Record<string, ImportedMaterialRole> = {
  Wood: 'primary',
  LightWood: 'trim',
  DarkWood: 'secondary',
  Fabric: 'accent',
  DarkRed: 'accent',
};

export const REVIEW_FENCE_ROLES: Record<string, ImportedMaterialRole> = {
  Brown: 'secondary',
};

export const REVIEW_LIGHTHOUSE_ROLES: Record<string, ImportedMaterialRole> = {
  mia_material1SG: 'trim',
  lambert3SG: 'primary',
  LightSG: 'accent',
};

export const ROLE_THEMES = {
  ferrin: createTheme({
    skin: '#e9d9c3',
    primary: '#6f8f77',
    secondary: '#b9c7a2',
    accent: '#8de3d0',
    metal: '#c7c4a8',
    trim: '#edf6dd',
    hair: '#5e6d5c',
    boots: '#615046',
    neutral: '#80816f',
    eyes: '#2e3d35',
  }),
  ember: createTheme({
    skin: '#eccab1',
    primary: '#9b6a54',
    secondary: '#d9b58c',
    accent: '#ffb56c',
    metal: '#ceb183',
    trim: '#fff0cf',
    hair: '#7b5544',
    boots: '#694b3b',
    neutral: '#897667',
    eyes: '#3f2c22',
  }),
  lumen: createTheme({
    skin: '#efe1cb',
    primary: '#6e8c73',
    secondary: '#afc49b',
    accent: '#8ff0b2',
    metal: '#cdd0a8',
    trim: '#eef9d9',
    hair: '#4c5e4f',
    boots: '#54463d',
    neutral: '#7f8270',
    eyes: '#2d4035',
  }),
  tavi: createTheme({
    skin: '#e7d5bd',
    primary: '#67829a',
    secondary: '#b7ccd9',
    accent: '#b0d6ff',
    metal: '#c7cfd7',
    trim: '#eef7ff',
    hair: '#5b6573',
    boots: '#4b5560',
    neutral: '#7a8390',
    eyes: '#2d3942',
  }),
  juniper: createTheme({
    skin: '#f0dcc8',
    primary: '#a96f7a',
    secondary: '#efd3b0',
    accent: '#ffbdd2',
    metal: '#d6c7a7',
    trim: '#fff3df',
    hair: '#815d64',
    boots: '#6b5148',
    neutral: '#8d7c72',
    eyes: '#3f3032',
  }),
  mira: createTheme({
    skin: '#f1deca',
    primary: '#6f83aa',
    secondary: '#bfd3ee',
    accent: '#94ddff',
    metal: '#c9cfdb',
    trim: '#eef7ff',
    hair: '#6b6679',
    boots: '#5d6275',
    neutral: '#868da0',
    eyes: '#334254',
  }),
  rowan: createTheme({
    skin: '#ead8c4',
    primary: '#8d7967',
    secondary: '#d7c39f',
    accent: '#f3d58d',
    metal: '#c3c2b6',
    trim: '#fff2d8',
    hair: '#615448',
    boots: '#57493e',
    neutral: '#7e7468',
    eyes: '#372d27',
  }),
  sable: createTheme({
    skin: '#efdcc1',
    primary: '#8a7b6a',
    secondary: '#d5c7af',
    accent: '#ffe38d',
    metal: '#cdc7bb',
    trim: '#fff1d3',
    hair: '#544945',
    boots: '#584a42',
    neutral: '#83786f',
    eyes: '#3b322e',
  }),
} as const;

export const HOODED_ADVENTURER_TWEAKS: ImportedMeshTweak[] = [
  { match: 'Hooded_Adventurer_Bow', visible: false },
  { match: 'Hooded_Adventurer_Arrow', visible: false },
];

export function createPlayerImportedTheme(
  accent: string,
): ImportedCharacterTheme {
  return createTheme({
    skin: '#f3dfca',
    primary: '#6b8467',
    secondary: '#866a48',
    accent,
    metal: '#c5a574',
    trim: '#e7ce9c',
    hair: '#6a4a33',
    boots: '#5a4132',
    neutral: '#8f8578',
    eyes: '#39423a',
  });
}

export function createImportedTheme(
  palette: Record<ImportedMaterialRole, string>,
): ImportedCharacterTheme {
  return createTheme(palette);
}

function createTheme(
  palette: Record<ImportedMaterialRole, string>,
): ImportedCharacterTheme {
  return { palette };
}
