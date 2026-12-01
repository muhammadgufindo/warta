// Color presets taken from the Safarana theme system. Each id matches a [data-palette] block in
// globals.css; the swatch is only for the picker.
export type Palette = { id: string; name: string; primary: string; accent: string };

export const PALETTES: Palette[] = [
  { id: 'safarana', name: 'Safarana', primary: '#145143', accent: '#BE945D' },
  { id: 'emerald', name: 'Emerald', primary: '#134E4A', accent: '#0F766E' },
  { id: 'royal-blue', name: 'Royal Blue', primary: '#1E3A5F', accent: '#1E40AF' },
  { id: 'navy-gold', name: 'Navy Gold', primary: '#1B2A4A', accent: '#C9A227' },
  { id: 'ocean-teal', name: 'Teal Samudra', primary: '#0E4D64', accent: '#E0A458' },
  { id: 'rose-gold', name: 'Rose Gold', primary: '#4A2C30', accent: '#B76E79' },
  { id: 'burgundy', name: 'Burgundy', primary: '#5C1A2B', accent: '#8B2635' },
  { id: 'desert-sand', name: 'Pasir Gurun', primary: '#5A4632', accent: '#C8955A' },
  { id: 'olive', name: 'Zaitun', primary: '#4B5320', accent: '#B8A04A' },
  { id: 'charcoal', name: 'Arang', primary: '#2F3437', accent: '#C8A165' },
  { id: 'lavender', name: 'Lavender', primary: '#5B4B8A', accent: '#E8A87C' },
];

export const DEFAULT_PALETTE = 'safarana';
export const PALETTE_STORAGE_KEY = 'warta:palette';

// Runs before the first paint, so a saved palette never flashes the default colors.
export const PALETTE_BOOT_SCRIPT = `try{var p=localStorage.getItem(${JSON.stringify(PALETTE_STORAGE_KEY)});if(p&&${JSON.stringify(PALETTES.map((p) => p.id))}.indexOf(p)>-1)document.documentElement.setAttribute('data-palette',p)}catch(e){}`;
