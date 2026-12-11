/**
 * 8 Copyright-Safe Built-In TCG Collector Card Backs (zero trademarked logos).
 * Users can also upload their own real PTCG/DTCG/OPCG card back image at any time via `back-src`.
 */
import type { CardBackStyle } from '../core/types.js';

export const CARD_BACKS: Record<CardBackStyle, string> = {
  'dtcg-main': `
<svg class="back-art" viewBox="0 0 400 600" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
  <defs>
    <radialGradient id="dmBg" cx="50%" cy="50%" r="72%">
      <stop offset="0%" stop-color="#1d4ed8"/><stop offset="48%" stop-color="#0f2557"/><stop offset="100%" stop-color="#060f29"/>
    </radialGradient>
    <linearGradient id="dmSilver" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/><stop offset="50%" stop-color="#93c5fd"/><stop offset="100%" stop-color="#e0f2fe"/>
    </linearGradient>
    <linearGradient id="dmGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef08a"/><stop offset="100%" stop-color="#f59e0b"/>
    </linearGradient>
  </defs>
  <rect width="400" height="600" fill="url(#dmBg)"/>
  <g stroke="#38bdf8" stroke-opacity="0.22" fill="none" stroke-width="1">
    <path d="M0 100 H400 M0 500 H400 M100 0 V600 M300 0 V600"/>
    <polygon points="200,56 348,142 348,458 200,544 52,458 52,142" stroke-width="1.5"/>
  </g>
  <rect x="16" y="16" width="368" height="568" rx="18" fill="none" stroke="url(#dmSilver)" stroke-width="3"/>
  <rect x="28" y="28" width="344" height="544" rx="12" fill="none" stroke="#60a5fa" stroke-opacity="0.55" stroke-width="1.2"/>
  <g transform="translate(200,300)" fill="none">
    <circle r="134" stroke="url(#dmSilver)" stroke-width="3.2" stroke-dasharray="18 7"/>
    <circle r="108" stroke="#60a5fa" stroke-width="1.4"/>
    <circle r="80" stroke="url(#dmGold)" stroke-width="2.4" stroke-dasharray="9 6"/>
    <polygon points="0,-64 56,-32 56,32 0,64 -56,32 -56,-32" stroke="url(#dmSilver)" stroke-width="2.8" fill="#0b1b42" fill-opacity="0.72"/>
    <polygon points="0,-38 33,0 0,38 -33,0" fill="url(#dmSilver)" opacity="0.92"/>
    <circle r="12" fill="#0f2557" stroke="#fef08a" stroke-width="2.5"/>
    <path d="M0,-148 V-116 M0,116 V148 M-148,0 H-116 M116,0 H148" stroke="url(#dmSilver)" stroke-width="3"/>
  </g>
  <g stroke="url(#dmSilver)" stroke-width="2" fill="none" opacity="0.82">
    <path d="M44 68 L68 44 H120 M356 68 L332 44 H280 M44 532 L68 556 H120 M356 532 L332 556 H280"/>
  </g>
</svg>`,

  'dtcg-egg': `
<svg class="back-art" viewBox="0 0 400 600" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
  <defs>
    <radialGradient id="deBg" cx="50%" cy="48%" r="72%">
      <stop offset="0%" stop-color="#ffffff"/><stop offset="68%" stop-color="#f1f5f9"/><stop offset="100%" stop-color="#dbeafe"/>
    </radialGradient>
    <linearGradient id="deBlue" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0284c7"/><stop offset="55%" stop-color="#2563eb"/><stop offset="100%" stop-color="#1e3a8a"/>
    </linearGradient>
  </defs>
  <rect width="400" height="600" fill="url(#deBg)"/>
  <rect x="16" y="16" width="368" height="568" rx="18" fill="none" stroke="url(#deBlue)" stroke-width="4"/>
  <rect x="28" y="28" width="344" height="544" rx="12" fill="none" stroke="#93c5fd" stroke-width="1.4"/>
  <g transform="translate(200,300)">
    <circle r="132" fill="none" stroke="#bfdbfe" stroke-width="2" stroke-dasharray="10 6"/>
    <circle r="108" fill="none" stroke="#3b82f6" stroke-width="1.4" opacity="0.5"/>
    <path d="M0,-96 C54,-96 80,-22 76,34 C72,78 40,100 0,100 C-40,100 -72,78 -76,34 C-80,-22 -54,-96 0,-96 Z" fill="#ffffff" stroke="url(#deBlue)" stroke-width="5"/>
    <path d="M-54,6 L-22,-18 L4,14 L34,-22 L58,8" fill="none" stroke="#38bdf8" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="-26" cy="-40" r="10" fill="#2563eb" opacity="0.8"/>
    <circle cx="28" cy="42" r="13" fill="#0ea5e9" opacity="0.72"/>
    <circle cx="-20" cy="56" r="8" fill="#1d4ed8" opacity="0.65"/>
  </g>
</svg>`,

  'ptcg-jp': `
<svg class="back-art" viewBox="0 0 400 600" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
  <defs>
    <radialGradient id="pjBg" cx="50%" cy="50%" r="72%">
      <stop offset="0%" stop-color="#1e3a8a"/><stop offset="52%" stop-color="#172554"/><stop offset="100%" stop-color="#09102e"/>
    </radialGradient>
    <linearGradient id="pjBorder" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#eab308"/><stop offset="100%" stop-color="#ca8a04"/>
    </linearGradient>
    <linearGradient id="pjOrbTop" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ef4444"/><stop offset="100%" stop-color="#b91c1c"/>
    </linearGradient>
  </defs>
  <rect width="400" height="600" fill="url(#pjBg)"/>
  <rect x="16" y="16" width="368" height="568" rx="18" fill="none" stroke="url(#pjBorder)" stroke-width="4.5"/>
  <rect x="28" y="28" width="344" height="544" rx="12" fill="none" stroke="#60a5fa" stroke-opacity="0.45" stroke-width="1.5"/>
  <g fill="#60a5fa" fill-opacity="0.16" stroke="#93c5fd" stroke-opacity="0.35" stroke-width="1.4">
    <circle cx="96" cy="136" r="32"/><circle cx="304" cy="144" r="28"/>
    <circle cx="84" cy="456" r="30"/><circle cx="312" cy="462" r="34"/>
    <circle cx="200" cy="108" r="24"/><circle cx="200" cy="492" r="24"/>
    <circle cx="68" cy="298" r="22"/><circle cx="332" cy="302" r="22"/>
  </g>
  <g transform="translate(200,300)">
    <circle r="102" fill="none" stroke="url(#pjBorder)" stroke-width="2" opacity="0.65"/>
    <path d="M-84,0 A84,84 0 0,1 84,0 Z" fill="url(#pjOrbTop)"/>
    <path d="M-84,0 A84,84 0 0,0 84,0 Z" fill="#f8fafc"/>
    <circle r="84" fill="none" stroke="#0f172a" stroke-width="5"/>
    <line x1="-84" y1="0" x2="84" y2="0" stroke="#0f172a" stroke-width="12"/>
    <circle r="26" fill="#0f172a"/><circle r="16" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
  </g>
</svg>`,

  'ptcg-en': `
<svg class="back-art" viewBox="0 0 400 600" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
  <defs>
    <radialGradient id="peBg" cx="50%" cy="50%" r="68%">
      <stop offset="0%" stop-color="#38bdf8"/><stop offset="40%" stop-color="#1d4ed8"/><stop offset="82%" stop-color="#1e3a8a"/><stop offset="100%" stop-color="#0f1d45"/>
    </radialGradient>
    <linearGradient id="peRed" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f87171"/><stop offset="50%" stop-color="#dc2626"/><stop offset="100%" stop-color="#991b1b"/>
    </linearGradient>
  </defs>
  <rect width="400" height="600" fill="#172554"/>
  <rect x="22" y="22" width="356" height="556" rx="14" fill="url(#peBg)" stroke="#93c5fd" stroke-width="2.5"/>
  <g transform="translate(200,300)" fill="none" stroke="#bae6fd" stroke-opacity="0.28">
    <ellipse rx="164" ry="228" stroke-width="3" transform="rotate(14)"/>
    <ellipse rx="138" ry="190" stroke-width="2.5" transform="rotate(-18)"/>
    <ellipse rx="112" ry="152" stroke-width="2" transform="rotate(24)"/>
    <ellipse rx="88" ry="118" stroke-width="2" transform="rotate(-28)"/>
  </g>
  <g transform="translate(200,300)">
    <path d="M-80,0 A80,80 0 0,1 80,0 Z" fill="url(#peRed)"/>
    <path d="M-80,0 A80,80 0 0,0 80,0 Z" fill="#f1f5f9"/>
    <circle r="80" fill="none" stroke="#0f172a" stroke-width="5"/>
    <line x1="-80" y1="0" x2="80" y2="0" stroke="#0f172a" stroke-width="11"/>
    <circle r="24" fill="#0f172a"/><circle r="14" fill="#ffffff"/>
  </g>
</svg>`,

  'opcg-nautical': `
<svg class="back-art" viewBox="0 0 400 600" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
  <defs>
    <radialGradient id="opBg" cx="50%" cy="50%" r="72%">
      <stop offset="0%" stop-color="#0e7490"/><stop offset="52%" stop-color="#164e63"/><stop offset="100%" stop-color="#082f49"/>
    </radialGradient>
    <linearGradient id="opGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef3c7"/><stop offset="50%" stop-color="#d97706"/><stop offset="100%" stop-color="#92400e"/>
    </linearGradient>
  </defs>
  <rect width="400" height="600" fill="url(#opBg)"/>
  <rect x="16" y="16" width="368" height="568" rx="18" fill="none" stroke="url(#opGold)" stroke-width="5"/>
  <rect x="30" y="30" width="340" height="540" rx="11" fill="none" stroke="url(#opGold)" stroke-width="1.4" stroke-dasharray="10 4"/>
  <g transform="translate(200,300)" stroke="url(#opGold)" fill="none">
    <circle r="132" stroke-width="2.5"/><circle r="106" stroke-width="1.2" stroke-dasharray="6 5"/><circle r="68" stroke-width="7"/>
    <path d="M0,-122 L16,-24 L122,0 L16,24 L0,122 L-16,24 L-122,0 L-16,-24 Z" fill="url(#opGold)" fill-opacity="0.22" stroke-width="2.2"/>
    <path d="M-84,-84 L84,84 M84,-84 L-84,84" stroke-width="4" stroke-linecap="round"/>
    <circle r="24" fill="#082f49" stroke="url(#opGold)" stroke-width="4"/><circle r="9" fill="url(#opGold)"/>
  </g>
</svg>`,

  'ygo-vortex': `
<svg class="back-art" viewBox="0 0 400 600" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
  <defs>
    <radialGradient id="ygBg" cx="50%" cy="50%" r="72%">
      <stop offset="0%" stop-color="#9a5526"/><stop offset="55%" stop-color="#6b3414"/><stop offset="100%" stop-color="#3b1907"/>
    </radialGradient>
    <radialGradient id="ygPit" cx="50%" cy="50%" r="55%">
      <stop offset="0%" stop-color="#050304"/><stop offset="68%" stop-color="#1f0d05"/><stop offset="100%" stop-color="#7c3e18"/>
    </radialGradient>
  </defs>
  <rect width="400" height="600" fill="url(#ygBg)"/>
  <rect x="20" y="20" width="360" height="560" rx="14" fill="none" stroke="#c27a44" stroke-width="3" opacity="0.65"/>
  <ellipse cx="200" cy="300" rx="134" ry="206" fill="url(#ygPit)" stroke="#d48c52" stroke-width="4" opacity="0.92"/>
  <g transform="translate(200,300)" fill="none" stroke="#a65b29" stroke-opacity="0.45">
    <ellipse rx="108" ry="166" stroke-width="2.5" transform="rotate(8)"/>
    <ellipse rx="82" ry="126" stroke-width="2" transform="rotate(-10)"/>
    <ellipse rx="56" ry="86" stroke-width="1.6" transform="rotate(14)"/>
  </g>
</svg>`,

  'mtg-pentagon': `
<svg class="back-art" viewBox="0 0 400 600" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
  <defs>
    <radialGradient id="mtBg" cx="50%" cy="50%" r="72%">
      <stop offset="0%" stop-color="#785233"/><stop offset="60%" stop-color="#4a2e1a"/><stop offset="100%" stop-color="#221309"/>
    </radialGradient>
  </defs>
  <rect width="400" height="600" fill="#18100a"/>
  <rect x="22" y="22" width="356" height="556" rx="12" fill="url(#mtBg)" stroke="#b48a5a" stroke-width="3"/>
  <ellipse cx="200" cy="300" rx="136" ry="214" fill="#3b2618" stroke="#c89e68" stroke-width="3.5"/>
  <g transform="translate(200,320)">
    <circle cx="0" cy="-64" r="19" fill="#fef3c7" stroke="#d97706" stroke-width="2.5"/>
    <circle cx="61" cy="-20" r="19" fill="#38bdf8" stroke="#1d4ed8" stroke-width="2.5"/>
    <circle cx="38" cy="52" r="19" fill="#334155" stroke="#94a3b8" stroke-width="2.5"/>
    <circle cx="-38" cy="52" r="19" fill="#ef4444" stroke="#991b1b" stroke-width="2.5"/>
    <circle cx="-61" cy="-20" r="19" fill="#22c55e" stroke="#15803d" stroke-width="2.5"/>
  </g>
</svg>`,

  'banana-prism': `
<svg class="back-art" viewBox="0 0 400 600" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
  <defs>
    <radialGradient id="bpBg" cx="50%" cy="48%" r="68%">
      <stop offset="0%" stop-color="#1b2c64"/><stop offset="50%" stop-color="#0d1430"/><stop offset="100%" stop-color="#050814"/>
    </radialGradient>
    <linearGradient id="bpGold" x1="10%" y1="10%" x2="90%" y2="90%">
      <stop offset="0%" stop-color="#7ce7ff"/><stop offset="35%" stop-color="#a78bfa"/><stop offset="70%" stop-color="#f472b6"/><stop offset="100%" stop-color="#fde047"/>
    </linearGradient>
    <linearGradient id="bpCrest" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef08a"/><stop offset="55%" stop-color="#facc15"/><stop offset="100%" stop-color="#f59e0b"/>
    </linearGradient>
  </defs>
  <rect width="400" height="600" fill="url(#bpBg)"/>
  <g stroke="url(#bpGold)" fill="none" opacity="0.28">
    <circle cx="200" cy="300" r="165" stroke-width="1.2" stroke-dasharray="6 6"/>
    <circle cx="200" cy="300" r="120" stroke-width="1"/>
    <polygon points="200,90 340,300 200,510 60,300" stroke-width="1.2"/>
  </g>
  <rect x="20" y="20" width="360" height="560" rx="18" fill="none" stroke="url(#bpGold)" stroke-width="2.4" opacity="0.82"/>
  <path d="M242 214 C264 268, 246 346, 186 382 C156 400, 128 400, 114 388 C148 380, 178 360, 198 322 C218 284, 224 244, 220 208 C227 203, 236 205, 242 214 Z" fill="url(#bpCrest)" stroke="#fff7cc" stroke-width="3" opacity="0.95"/>
  <path d="M254 206 L262 226 L282 234 L262 242 L254 262 L246 242 L226 234 L246 226 Z" fill="#e0f2fe"/>
</svg>`,
};

export const BACK_STYLE_KEYS = Object.keys(CARD_BACKS) as CardBackStyle[];
