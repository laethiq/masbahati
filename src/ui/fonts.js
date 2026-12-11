/**
 * «الخط»: the size and the typeface of the adhkar, duas and verses. A font file from the phone
 * (.ttf / .otf) can be added; it is kept in the app.
 */
import { getFile, putFile, delFile } from '../core/blobs.js';

export const FONT_KEY = 'font:custom';
export const FONTS = [
  { id: 'default', label: 'st.font.default', dhikr: "'Aref Ruqaa', 'Amiri', serif", text: "'Amiri', serif" },
  { id: 'naskh', label: 'st.font.naskh', dhikr: "'Amiri', serif", text: "'Amiri', serif" },
  { id: 'ruqaa', label: 'st.font.ruqaa', dhikr: "'Aref Ruqaa', serif", text: "'Aref Ruqaa', 'Amiri', serif" },
  { id: 'phone', label: 'st.font.phone', dhikr: 'system-ui, sans-serif', text: 'system-ui, sans-serif' },
];
const CUSTOM = "'MasbahatiCustom', 'Amiri', serif";
let customLoaded = false;

async function loadCustom() {
  if (customLoaded) return true;
  const f = await getFile(FONT_KEY);
  if (!f?.blob) return false;
  try {
    const face = new FontFace('MasbahatiCustom', await f.blob.arrayBuffer());
    await face.load();
    document.fonts.add(face);
    customLoaded = true;
    return true;
  } catch {
    return false;
  }
}

/** Puts the chosen font and size on the page (CSS variables used by the reading texts). */
export async function applyFont(settings) {
  const root = document.documentElement;
  const scale = Math.min(1.6, Math.max(0.8, Number(settings.fontScale) || 1));
  root.style.setProperty('--text-scale', String(scale));
  let pick = FONTS.find((f) => f.id === settings.font) || FONTS[0];
  if (settings.font === 'custom' && (await loadCustom())) pick = { dhikr: CUSTOM, text: CUSTOM };
  root.style.setProperty('--dhikr-font', pick.dhikr);
  root.style.setProperty('--text-font', pick.text);
}

/** Adds a font file from the phone. Resolves false when the file is not a font the phone can read. */
export async function addCustomFont(file) {
  try {
    const face = new FontFace('MasbahatiCustom', await file.arrayBuffer());
    await face.load();
    document.fonts.add(face);
  } catch {
    return false;
  }
  await putFile(FONT_KEY, file);
  customLoaded = true;
  return true;
}

export async function customFontName() {
  return (await getFile(FONT_KEY))?.name || '';
}

export async function removeCustomFont() {
  await delFile(FONT_KEY);
  customLoaded = false;
}
