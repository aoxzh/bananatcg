/**
 * Shared Zero-Node-Dependency Single-File Standalone Browser HTML Builder.
 * Works identically in Node.js (CLI / Server / MCP) AND in the Browser (Studio client-side export).
 * Every exported `.html` opens directly in Chrome/Edge/Safari/Firefox offline with:
 *   - Baked live 3D relief/foil/case/back settings
 *   - Living 3D float showcase on load
 *   - Built-in trilingual UI (zh / ja / en)
 *   - Built-in 3D Animated GIF export right inside the exported HTML!
 */
import type { CardManifest } from '../core/types.js';
import type { Locale } from '../i18n/translations.js';

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildStandaloneCardHtml(
  payload: CardManifest,
  viewerBundleSource: string,
  options: { title?: string; locale?: Locale } = {}
): string {
  const title = options.title || payload.title || 'BananaTCG 3D Card';
  const safeViewer = viewerBundleSource.replace(/<\/script>/gi, '<\\/script>');
  const safeJson = JSON.stringify(payload).replace(/<\/script>/gi, '<\\/script>');
  const initLocale = options.locale || '';

  return `<!DOCTYPE html>
<html lang="${initLocale === 'zh' ? 'zh-CN' : initLocale || 'en'}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(title)} — BananaTCG 3D Card</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    padding: 22px 16px;
    font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
    color: #eef2ff;
    background:
      radial-gradient(circle at 22% 18%, rgba(99, 102, 241, 0.22), transparent 46%),
      radial-gradient(circle at 78% 82%, rgba(250, 204, 21, 0.14), transparent 48%),
      #070a14;
  }
  .top {
    width: min(560px, 94vw);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .title { font-weight: 700; font-size: 16px; letter-spacing: 0.01em; }
  .langs { display: inline-flex; gap: 4px; background: rgba(15, 23, 42, 0.75); padding: 3px; border-radius: 999px; border: 1px solid rgba(148, 163, 184, 0.24); }
  .langs button { padding: 4px 9px; font-size: 11px; border: none; background: transparent; color: #94a3b8; }
  .langs button.active { background: rgba(250, 204, 21, 0.2); color: #fef08a; }
  .stage { width: min(390px, 90vw); }
  .bar { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; max-width: 620px; }
  button {
    appearance: none;
    border: 1px solid rgba(148, 163, 184, 0.28);
    background: rgba(15, 23, 42, 0.82);
    color: #e2e8f0;
    padding: 7px 12px;
    border-radius: 999px;
    font-size: 12.5px;
    cursor: pointer;
  }
  button:hover:not(:disabled) { border-color: rgba(250, 204, 21, 0.7); background: rgba(30, 41, 59, 0.94); }
  button:disabled { opacity: 0.5; cursor: not-allowed; }
  button.accent { border-color: rgba(56, 189, 248, 0.5); background: rgba(56, 189, 248, 0.14); color: #bae6fd; }
  .hint { font-size: 12px; color: #94a3b8; text-align: center; }
</style>
</head>
<body>
  <div class="top">
    <div class="title">${escapeHtml(title)}</div>
    <div class="langs" id="langBar">
      <button type="button" data-lang="zh">中文</button>
      <button type="button" data-lang="ja">日本語</button>
      <button type="button" data-lang="en">EN</button>
    </div>
  </div>
  <div class="stage"><banana-tcg id="card" spin-mode="float" gyro style="width: 100%;"></banana-tcg></div>
  <div class="bar">
    <button id="btnAwaken" class="accent"></button>
    <button id="btnFlip"></button>
    <button id="btnFloat"></button>
    <button id="btnSpin"></button>
    <button id="btnFoil"></button>
    <button id="btnSlab"></button>
    <button id="btnGif"></button>
    <button id="btnReset"></button>
  </div>
  <div class="hint" id="hint"></div>
<script type="module">${safeViewer}</script>
<script type="module">
const payload = ${safeJson};
const I18N = {
  zh: { awaken: '✦ 2D→3D 觉醒', flip: '360° 翻转', flt: '动态悬浮', spin: '展台旋转', foil: '切换工艺', slab: '切换卡砖', gif: '导出 3D GIF', reset: '重置', hint: '按住拖动可 360° 旋转 · 双击重置 · 由 BananaTCG 离线生成', gifBusy: '正在生成 3D GIF...' },
  ja: { awaken: '✦ 2D→3D 覚醒', flip: '360° 反転', flt: 'フローティング', spin: 'ターンテーブル', foil: 'ホロ切替', slab: 'ケース切替', gif: '3D GIF 保存', reset: 'リセット', hint: 'ドラッグで 360° 回転・ダブルクリックでリセット・BananaTCG 生成', gifBusy: '3D GIF を生成中...' },
  en: { awaken: '✦ 2D→3D Awaken', flip: 'Flip 360°', flt: 'Idle Float', spin: 'Turntable', foil: 'Cycle Craft', slab: 'Cycle Case', gif: 'Export 3D GIF', reset: 'Reset', hint: 'Drag to orbit 360° · Double-click to reset · Built with BananaTCG', gifBusy: 'Rendering 3D GIF...' }
};
const forced = ${JSON.stringify(initLocale)};
const nav = (navigator.language || '').toLowerCase();
let lang = forced || (nav.startsWith('zh') ? 'zh' : nav.startsWith('ja') ? 'ja' : 'en');

const card = document.getElementById('card');
const foils = ['paper-relief', 'paper-gold', 'sar-etch', 'dtcg-sp', 'opcg-manga', 'cosmos', 'gold', 'prism', 'pbr'];
const slabs = ['none', 'onetouch', 'extended', 'ars', 'bgs-black', 'psa'];
let foilIdx = Math.max(0, foils.indexOf(payload.params?.foilMode || 'paper-relief'));
let slabIdx = Math.max(0, slabs.indexOf(payload.params?.slab || 'none'));
let spinMode = 'float';

function applyLang(l) {
  lang = I18N[l] ? l : 'en';
  const d = I18N[lang];
  document.getElementById('btnAwaken').textContent = d.awaken;
  document.getElementById('btnFlip').textContent = d.flip;
  document.getElementById('btnFloat').textContent = d.flt;
  document.getElementById('btnSpin').textContent = d.spin;
  document.getElementById('btnFoil').textContent = d.foil;
  document.getElementById('btnSlab').textContent = d.slab;
  document.getElementById('btnGif').textContent = d.gif;
  document.getElementById('btnReset').textContent = d.reset;
  document.getElementById('hint').textContent = d.hint;
  document.querySelectorAll('#langBar button').forEach((b) => b.classList.toggle('active', b.dataset.lang === lang));
}
document.querySelectorAll('#langBar button').forEach((b) => { b.onclick = () => applyLang(b.dataset.lang); });
applyLang(lang);

customElements.whenDefined('banana-tcg').then(() => card.loadManifest(payload));
document.getElementById('btnAwaken').onclick = () => card.playAwakenReveal();
document.getElementById('btnFlip').onclick = () => card.flip();
document.getElementById('btnFloat').onclick = () => { spinMode = spinMode === 'float' ? 'none' : 'float'; card.setParams({ spinMode }); };
document.getElementById('btnSpin').onclick = () => { spinMode = spinMode === 'turntable' ? 'none' : 'turntable'; card.setParams({ spinMode }); };
document.getElementById('btnFoil').onclick = () => { foilIdx = (foilIdx + 1) % foils.length; card.setParams({ foilMode: foils[foilIdx] }); };
document.getElementById('btnSlab').onclick = () => { slabIdx = (slabIdx + 1) % slabs.length; card.setParams({ slab: slabs[slabIdx] }); };
document.getElementById('btnReset').onclick = () => { spinMode = 'none'; card.setParams({ spinMode: 'none' }); card.resetView(); };
document.getElementById('btnGif').onclick = async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  btn.textContent = I18N[lang].gifBusy;
  try {
    const blob = await card.exportGif({ mode: 'showcase' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = ${JSON.stringify(title.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff\u3040-\u30ff]+/g, '-').replace(/^-+|-+$/g, '') || 'bananatcg')}+'-3d.gif';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  } finally {
    btn.disabled = false;
    btn.textContent = I18N[lang].gif;
  }
};
</script>
</body>
</html>`;
}
