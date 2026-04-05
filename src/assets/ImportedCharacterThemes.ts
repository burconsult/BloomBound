export type ImportedMaterialRole =
  | 'skin'
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'metal'
  | 'trim'
  | 'hair'
  | 'boots'
  | 'neutral';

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

export const EMBER_VIKING_THEME: ImportedCharacterTheme = {
  palette: {
    skin: '#ebc7a8',
    primary: '#8b5f4e',
    secondary: '#d7b996',
    accent: '#ffb56c',
    metal: '#c9b28b',
    trim: '#fff0cc',
    hair: '#6f4f42',
    boots: '#6d4b37',
    neutral: '#8a7b68',
  },
};

export const LUMEN_WITCH_THEME: ImportedCharacterTheme = {
  palette: {
    skin: '#ecdcc3',
    primary: '#6f8d74',
    secondary: '#b9c9a2',
    accent: '#8ff0b2',
    metal: '#d4cb9f',
    trim: '#ecf8d8',
    hair: '#46564a',
    boots: '#5a463b',
    neutral: '#7f7d6b',
  },
};

export const EMBER_VIKING_MATERIAL_ROLES: Record<string, ImportedMaterialRole> = {
  Boots: 'boots',
  Skin: 'skin',
  Metal: 'metal',
  Metal_2: 'metal',
  Horn: 'trim',
  Leather: 'primary',
  'Leather.001': 'secondary',
  'Leather.002': 'secondary',
  'Leather.003': 'primary',
  Gold: 'accent',
  Material: 'hair',
};

export const LUMEN_WITCH_MATERIAL_ROLES: Record<string, ImportedMaterialRole> = {
  Purple: 'primary',
  Skin: 'skin',
  Gold: 'accent',
  Brown2: 'secondary',
  Hair_Black: 'hair',
  Brown: 'boots',
};

export const EMBER_VIKING_TWEAKS: ImportedMeshTweak[] = [
  { match: 'Body_Cylinder', scale: [0.82, 1, 1] },
  { match: 'Gloves_Cylinder008-Mesh', scale: [0.48, 1, 1] },
  { match: 'Gloves_Cylinder008-Mesh_1', scale: [0.58, 1, 1] },
  { match: 'Shoulder_Cylinder003', scale: [0.78, 1, 1] },
];
