// High-detail Chess.com "Neo-Staunton" inspired vector SVG piece set
// Crisp highlights, 3D base shading, and clean silhouettes on both light and dark squares.

export function getPieceSVG(type, color, extraClass = '') {
  const isW = color === 'w';
  const uid = `${type}_${color}`;

  const gradDef = isW
    ? `<linearGradient id="g_${uid}" x1="0" y1="0" x2="1" y2="1">
         <stop offset="0%" stop-color="#ffffff"/>
         <stop offset="65%" stop-color="#f3f4f6"/>
         <stop offset="100%" stop-color="#d5d9e0"/>
       </linearGradient>`
    : `<linearGradient id="g_${uid}" x1="0" y1="0" x2="1" y2="1">
         <stop offset="0%" stop-color="#4a4845"/>
         <stop offset="50%" stop-color="#2c2a28"/>
         <stop offset="100%" stop-color="#171615"/>
       </linearGradient>`;

  const stroke = isW ? '#1e1d1b' : '#111110';
  const innerLine = isW ? '#2c2a28' : '#b8b5ad';
  const shine = isW ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.22)';
  const shadowBand = isW ? 'rgba(0,0,0,0.12)' : 'rgba(0,0,0,0.45)';
  const fill = `url(#g_${uid})`;

  const shapes = {
    p: `
      <ellipse cx="22.5" cy="38" rx="11.5" ry="2.4" fill="${shadowBand}"/>
      <path d="M12.5 36.5c0-3 3.2-4.8 6-5.8-1.8-1.5-2.6-3.8-1.8-6.2.6-1.8 2-3 3.3-3.6-1.6-1.1-2.6-2.9-2.6-5 0-3.4 2.7-6.1 6.1-6.1s6.1 2.7 6.1 6.1c0 2.1-1 3.9-2.6 5 1.3.6 2.7 1.8 3.3 3.6.8 2.4 0 4.7-1.8 6.2 2.8 1 6 2.8 6 5.8H12.5z"
            fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M15.5 33.2h14" stroke="${innerLine}" stroke-width="1.4" stroke-linecap="round" opacity="0.7"/>
      <circle cx="20.6" cy="14" r="1.9" fill="${shine}"/>
    `,
    r: `
      <ellipse cx="22.5" cy="38.5" rx="13" ry="2.5" fill="${shadowBand}"/>
      <path d="M11 36.5h23v-3.2l-2.8-2.6V18.8l2.5-2.3V10h-4.4v3.2h-3.6V10h-6.4v3.2h-3.6V10H11.3v6.5l2.5 2.3v11.9L11 33.3v3.2z"
            fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
      <line x1="14" y1="18.8" x2="31" y2="18.8" stroke="${innerLine}" stroke-width="1.5" opacity="0.75"/>
      <line x1="13.8" y1="30.7" x2="31.2" y2="30.7" stroke="${innerLine}" stroke-width="1.5" opacity="0.75"/>
      <path d="M15.8 20.5v8.5" stroke="${shine}" stroke-width="1.8" stroke-linecap="round"/>
    `,
    n: `
      <ellipse cx="22.5" cy="38.5" rx="12.5" ry="2.5" fill="${shadowBand}"/>
      <path d="M13 36.5h20v-3.2c0-6.5-1.5-13.2-5.2-17.8-2.4-3-5.8-4.7-9.8-5l-1.5-3-2.5 3.6-4.8 3.6c-1.2.9-1.6 2.5-.8 3.7.8 1.2 2.4 1.5 3.8.8l3.5-1.7c.4 1.5-.8 3.2-2.6 4.6-2.4 1.9-3.1 4.6-3.1 8.4v2.8h3z"
            fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="17.8" cy="15.4" r="1.35" fill="${innerLine}"/>
      <path d="M23.5 13.5c3.4 2.4 5.5 6.8 6.1 13" stroke="${shine}" stroke-width="1.8" stroke-linecap="round" fill="none"/>
      <line x1="13" y1="33.5" x2="33" y2="33.5" stroke="${innerLine}" stroke-width="1.4" opacity="0.75"/>
    `,
    b: `
      <ellipse cx="22.5" cy="38.5" rx="12.5" ry="2.4" fill="${shadowBand}"/>
      <circle cx="22.5" cy="8.2" r="2.5" fill="${fill}" stroke="${stroke}" stroke-width="1.9"/>
      <path d="M12 36.5c1.5-2.6 4.3-3.6 6.5-4.3-2.8-3.4-4-8.2-2.2-13.2 1.3-3.6 4.1-6.2 6.2-7.8 2.1 1.6 4.9 4.2 6.2 7.8 1.8 5 .6 9.8-2.2 13.2 2.2.7 5 1.7 6.5 4.3H12z"
            fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M20 17.5h5M22.5 15v5" stroke="${innerLine}" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="16.5" y1="32.2" x2="28.5" y2="32.2" stroke="${innerLine}" stroke-width="1.4" opacity="0.75"/>
      <path d="M18.2 19.5c-.7 3.2-.3 6.2 1.1 8.8" stroke="${shine}" stroke-width="1.6" stroke-linecap="round" fill="none"/>
    `,
    q: `
      <ellipse cx="22.5" cy="38.5" rx="13.5" ry="2.5" fill="${shadowBand}"/>
      <path d="M11.5 36.5h22l-1.5-4.2 4.5-15.5-6.6 6.2-3.4-10.2-4 9.5-4-9.5-3.4 10.2-6.6-6.2 4.5 15.5-1.5 4.2z"
            fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="8.2" cy="15.2" r="2.1" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>
      <circle cx="15.2" cy="11.2" r="2.1" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>
      <circle cx="22.5" cy="9.8" r="2.2" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>
      <circle cx="29.8" cy="11.2" r="2.1" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>
      <circle cx="36.8" cy="15.2" r="2.1" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>
      <path d="M13 32.2h19" stroke="${innerLine}" stroke-width="1.5" stroke-linecap="round" opacity="0.8"/>
      <path d="M13.5 29c5.8-1.4 12.2-1.4 18 0" stroke="${innerLine}" stroke-width="1.3" fill="none" opacity="0.7"/>
    `,
    k: `
      <ellipse cx="22.5" cy="38.5" rx="13.5" ry="2.5" fill="${shadowBand}"/>
      <path d="M22.5 5.2v6.8M19.3 8.4h6.4" stroke="${stroke}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M12 36.5h21l-1.2-4.4c3.4-3.4 5.2-8.5 3.4-12.6-1.6-3.6-5.8-4.5-9.4-2.1L22.5 13l-3.3 4.4c-3.6-2.4-7.8-1.5-9.4 2.1-1.8 4.1 0 9.2 3.4 12.6L12 36.5z"
            fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M22.5 14.5v16.5" stroke="${innerLine}" stroke-width="1.4" opacity="0.65"/>
      <path d="M13.2 32.1h18.6" stroke="${innerLine}" stroke-width="1.5" stroke-linecap="round" opacity="0.8"/>
      <path d="M14.2 21c-.8 2.6-.2 5.8 1.8 8.2" stroke="${shine}" stroke-width="1.6" stroke-linecap="round" fill="none"/>
    `
  };

  return `<svg viewBox="0 0 45 45" class="piece-svg ${extraClass}"><defs>${gradDef}</defs>${shapes[type]}</svg>`;
}
