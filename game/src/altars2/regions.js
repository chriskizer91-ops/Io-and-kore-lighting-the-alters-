// Each region's touch on the shared altar designs (docs/assets.md, section 2a): the stone's colours, the inlaid metal,
// the moss, the flowers, and one or two things of that place set round the great altar. The model stays the same;
// only these change. Keys match the eleven places in docs/regions.md.
export const REGIONS = {
  home: {
    n: 1, name: 'Home Isle', chapter: 'I · Curse of the Moonwood',
    stone: { dark: '#17151d', light: '#68627a', metal: '#c99a44', moss: '#55703f', glow: '#a8dcff' },
    lesser: { dark: '#2c1e25', light: '#8c6a76', metal: '#c99a44', moss: '#5a7442', glow: '#ffd27a' },
    flowers: ['#c9a6e8', '#b48ed8', '#e2ccf4'], cloth: ['#6e1428', '#c99a44'], touch: 'lilac',
  },
  mirrormere: {
    n: 2, name: 'Mirrormere', chapter: 'II · Moonlight in the Mere',
    stone: { dark: '#1c2a2a', light: '#86b0a4', metal: '#dfe6ea', moss: '#4f7a5a', glow: '#bfeaff' },
    lesser: { dark: '#26343a', light: '#9ab8b4', metal: '#dfe6ea', moss: '#4f7a5a', glow: '#d8f4ff' },
    flowers: ['#f4f0ff', '#e8f0ff', '#ffe8f4'], cloth: ['#2c4a5a', '#dfe6ea'], touch: 'lilies',
  },
  bogmire: {
    n: 3, name: 'Bogmire Fen', chapter: 'III · Lamps of the Black Fen',
    stone: { dark: '#1a1612', light: '#6a5c4a', metal: '#b88a4a', moss: '#6a8a3a', glow: '#ffcf7a' },
    lesser: { dark: '#221c16', light: '#7a6a54', metal: '#b88a4a', moss: '#6a8a3a', glow: '#ffcf7a' },
    flowers: ['#e8e0b0', '#c8d090', '#f0e8c8'], cloth: ['#3a3020', '#b88a4a'], touch: 'rushlights',
  },
  heartwood: {
    n: 4, name: 'The Heartwood', chapter: 'IV · The Tolling',
    stone: { dark: '#1e2018', light: '#7c8068', metal: '#c8a050', moss: '#4a7a34', glow: '#ffe0a0' },
    lesser: { dark: '#24261c', light: '#8a8c70', metal: '#c8a050', moss: '#4a7a34', glow: '#ffe0a0' },
    flowers: ['#d8c070', '#a07a40', '#e8d8a0'], cloth: ['#3a4a22', '#c8a050'], touch: 'acorns',
  },
  northwood: {
    n: 5, name: 'Northwood', chapter: 'V · Midnight',
    stone: { dark: '#121416', light: '#5a6064', metal: '#d08a30', moss: '#3a5a3a', glow: '#ffb050' },
    lesser: { dark: '#16181a', light: '#646a6e', metal: '#d08a30', moss: '#3a5a3a', glow: '#ffb050' },
    flowers: ['#dadfe0', '#b0b8bc', '#f0f0f0'], cloth: ['#1e2628', '#d08a30'], touch: 'feathers',
  },
  harvest: {
    n: 6, name: 'Harvest Downs', chapter: 'VI · The Reaping',
    stone: { dark: '#5a564c', light: '#e6e0d0', metal: '#b8904a', moss: '#7a8a4a', glow: '#ffd890' },
    lesser: { dark: '#5e5a50', light: '#e8e2d4', metal: '#b8904a', moss: '#7a8a4a', glow: '#ffd890' },
    flowers: ['#d8281e', '#4a6ad8', '#f0c040'], cloth: ['#8a6a2a', '#e8d090'], touch: 'sheaves',
  },
  stormwall: {
    n: 7, name: 'The Stormwall', chapter: 'VII · Cliffs of the Wrecklight',
    stone: { dark: '#25272e', light: '#9a9ca8', metal: '#bfd8d0', moss: '#5a7a6a', glow: '#bff4e8' },
    lesser: { dark: '#2a2c34', light: '#a2a4b0', metal: '#bfd8d0', moss: '#5a7a6a', glow: '#bff4e8' },
    flowers: ['#f0a0c0', '#ffffff', '#e8c0d8'], cloth: ['#24384a', '#bfd8d0'], touch: 'shells',
  },
  frostcrown: {
    n: 8, name: 'Frostcrown Peaks', chapter: 'VIII · Crown of Frost',
    stone: { dark: '#3a5266', light: '#dcecf6', metal: '#eef4ff', moss: '#9ab0c0', glow: '#bfe4ff' },
    lesser: { dark: '#405a6e', light: '#e2f0f8', metal: '#eef4ff', moss: '#9ab0c0', glow: '#cfeaff' },
    flowers: ['#ffffff', '#f0f4ff', '#e8e0f8'], cloth: ['#2a3a5a', '#eef4ff'], touch: 'icicles',
  },
  redmesas: {
    n: 9, name: 'Red Mesas', chapter: 'IX · The Third Sun',
    stone: { dark: '#4a1e14', light: '#cc8458', metal: '#3ab8a8', moss: '#8a7a4a', glow: '#7af0e0' },
    lesser: { dark: '#521f15', light: '#d08a5c', metal: '#c8803a', moss: '#8a7a4a', glow: '#ffc080' },
    flowers: ['#f0a030', '#e85030', '#f8d070'], cloth: ['#6a2a1a', '#3ab8a8'], touch: 'turquoise',
  },
  glassdesert: {
    n: 10, name: 'Glass Desert', chapter: 'X · The Hourglass',
    stone: { dark: '#3a3424', light: '#ddcc94', metal: '#d8b45a', moss: '#a09060', glow: '#fff0b0' },
    lesser: { dark: '#3e3826', light: '#e2d29c', metal: '#d8b45a', moss: '#a09060', glow: '#fff0b0' },
    flowers: ['#f8e070', '#f09040', '#ffffff'], cloth: ['#7a6030', '#d8b45a'], touch: 'astrolabes',
  },
  heartisle: {
    n: 11, name: 'The Heartisle', chapter: 'XI · The Eleventh Altar',
    stone: { dark: '#2a2630', light: '#d8d2dc', metal: '#e0b450', moss: '#6a8a5a', glow: '#ffe8a8' },
    lesser: { dark: '#2e2a34', light: '#d0cad6', metal: '#e0b450', moss: '#6a8a5a', glow: '#ffe8a8' },
    flowers: ['#ffffff', '#c9a6e8', '#ffe8a8'], cloth: ['#4a1a3a', '#e0b450'], touch: 'crown',
  },
};
export const ORDER = ['home', 'mirrormere', 'bogmire', 'heartwood', 'northwood', 'harvest', 'stormwall', 'frostcrown', 'redmesas', 'glassdesert', 'heartisle'];
export const regionOf = k => REGIONS[k] || REGIONS.home;
