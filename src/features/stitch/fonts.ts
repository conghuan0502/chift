const nameOf = (family: string) => family.replace(/["']/g, '').trim().toLowerCase();
const rangeOf = (range: string) => (range || 'U+0-10FFFF').replace(/\s/g, '').toUpperCase();

/** Rules of another site's style sheet cannot be read. */
function rulesOf(sheet: CSSStyleSheet) {
  try {
    return [...sheet.cssRules];
  } catch {
    return [];
  }
}

/** A font that failed stays broken for as long as its rule exists. The same rule put in again starts afresh. */
function renewBrokenFonts() {
  const broken = new Set<string>();
  document.fonts.forEach((face) => {
    if (face.status === 'error') broken.add(nameOf(face.family) + rangeOf(face.unicodeRange));
  });
  if (!broken.size) return;
  for (const sheet of document.styleSheets) {
    rulesOf(sheet).forEach((rule, index) => {
      if (!(rule instanceof CSSFontFaceRule)) return;
      const { style, cssText } = rule;
      if (!broken.has(nameOf(style.getPropertyValue('font-family')) + rangeOf(style.getPropertyValue('unicode-range')))) return;
      sheet.deleteRule(index);
      sheet.insertRule(cssText, index);
    });
  }
}

const waiting = new Set<() => void>();

function tellAll() {
  const retries = [...waiting];
  waiting.clear();
  for (const retry of retries) retry();
}
if (typeof window !== 'undefined') window.addEventListener('online', tellAll);

/** Calls back once when fonts can be loaded again, so everything that failed recovers together. Returns a way to stop waiting. */
export function whenBack(retry: () => void) {
  waiting.add(retry);
  return () => {
    waiting.delete(retry);
  };
}

/** Loads what a text needs of a font. Works again once the connection is back, also after it failed. */
export async function loadFont(font: string, text: string) {
  renewBrokenFonts();
  await document.fonts.load(font, text);
  tellAll();
}
