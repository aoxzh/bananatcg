import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';
import type { CardManifest, CardRenderParams, SpinMode } from '../../core/types.js';
import {
  applyI18nToDom,
  detectInitialLocale,
  saveLocale,
  t,
  type I18nKey,
  type Locale,
} from '../../i18n/translations.js';
import { trimWhiteMarginsDataUri, type BananaTcgElement } from '../../viewer/banana-tcg.js';
import '../../viewer/banana-tcg.js';

interface CardSummary {
  id: string;
  title: string;
  mode: string;
}

const app = new App({ name: 'BananaTCG 3D', version: '1.0.0' }, {});

const cardEl = document.getElementById('card') as BananaTcgElement;
const cardSelect = document.getElementById('cardSelect') as HTMLSelectElement;
const statusEl = document.getElementById('status') as HTMLDivElement;
const modeBadge = document.getElementById('modeBadge') as HTMLSpanElement;
const foilSelect = document.getElementById('foilSelect') as HTMLSelectElement;
const slabSelect = document.getElementById('slabSelect') as HTMLSelectElement;
const backSelect = document.getElementById('backSelect') as HTMLSelectElement;
const fxSelect = document.getElementById('fxSelect') as HTMLSelectElement;
const debugSelect = document.getElementById('debugSelect') as HTMLSelectElement;
const reliefRange = document.getElementById('reliefRange') as HTMLInputElement;
const depthRange = document.getElementById('depthRange') as HTMLInputElement;
const etchRange = document.getElementById('etchRange') as HTMLInputElement;
const dropZone = document.getElementById('dropZone') as HTMLDivElement;
const fileInput = document.getElementById('fileInput') as HTMLInputElement;
const backFileInput = document.getElementById('backFileInput') as HTMLInputElement;
const btnGif = document.getElementById('btnGif') as HTMLButtonElement;

let locale: Locale = detectInitialLocale();
let currentCardId: string | null = null;
let currentTitle = 'bananatcg-card';
let spinMode: SpinMode = 'float';

function tr(key: I18nKey, vars?: Record<string, string | number>): string {
  return t(locale, key, vars);
}

function setStatus(msg: string): void {
  statusEl.textContent = msg;
}

function setLocale(next: Locale): void {
  locale = next;
  saveLocale(next);
  applyI18nToDom(document, next);
  document.querySelectorAll<HTMLButtonElement>('#langSwitch button').forEach((b) => {
    b.classList.toggle('active', b.dataset.lang === next);
  });
}

document.querySelectorAll<HTMLButtonElement>('#langSwitch button').forEach((b) => {
  b.onclick = () => setLocale((b.dataset.lang as Locale) || 'en');
});
setLocale(locale);

function populateCardList(cards: CardSummary[], activeId: string | null): void {
  cardSelect.innerHTML = '';
  if (!cards.length) {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = tr('mcpSelectCard');
    cardSelect.appendChild(opt);
    return;
  }
  for (const c of cards) {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = `${c.title} [${c.mode}]`;
    if (c.id === activeId) opt.selected = true;
    cardSelect.appendChild(opt);
  }
}

async function loadCardById(cardId: string, overrides: CardRenderParams = {}): Promise<void> {
  if (!cardId) return;
  currentCardId = cardId;
  setStatus(tr('stLoadingCard', { title: cardId }));
  try {
    const res = await app.callServerTool({
      name: 'app_load_card_assets',
      arguments: { cardId },
    });
    const sc = res?.structuredContent as { payload?: CardManifest } | undefined;
    const payload = sc?.payload;
    if (!payload) {
      setStatus(tr('stLoadErr', { err: 'Card textures unavailable' }));
      return;
    }
    await cardEl.loadManifest(payload);
    if (Object.keys(overrides).length) cardEl.setParams(overrides);
    currentTitle = payload.title || cardId;
    modeBadge.textContent = payload.mode === 'diorama' ? `DIORAMA (${payload.layers.length}L)` : 'G-BUFFER POM';
    const live = cardEl.getParams();
    foilSelect.value = String(live.foilMode || 'paper-relief');
    slabSelect.value = String(live.slab || 'none');
    backSelect.value = String(live.backStyle || 'dtcg-main');
    fxSelect.value = String(live.fxType || 'none');
    reliefRange.value = String(live.paperThick ?? 1.1);
    etchRange.value = String(live.etch ?? 0.45);
    depthRange.value = String(payload.mode === 'diorama' ? Math.min(0.16, (live.dioramaDepth ?? 1.05) / 12.5) : (live.depth ?? 0.068));
    setStatus(tr('stReadyMcp', { title: currentTitle }));
  } catch (err) {
    setStatus(tr('stLoadErr', { err: (err as Error)?.message || String(err) }));
  }
}

app.onhostcontextchanged = (ctx) => {
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
};

app.ontoolinput = () => setStatus(tr('mcpInit'));

app.ontoolresult = (result) => {
  const data = result?.structuredContent as { cards?: CardSummary[]; activeCardId?: string | null; overrides?: CardRenderParams } | undefined;
  if (!data) return;
  populateCardList(data.cards || [], data.activeCardId || null);
  if (data.activeCardId) void loadCardById(data.activeCardId, data.overrides || {});
  else setStatus(tr('vaultEmpty'));
};

cardSelect.addEventListener('change', () => { if (cardSelect.value) void loadCardById(cardSelect.value); });
foilSelect.addEventListener('change', () => cardEl.setParams({ foilMode: foilSelect.value }));
slabSelect.addEventListener('change', () => cardEl.setParams({ slab: slabSelect.value }));
backSelect.addEventListener('change', () => cardEl.setBackStyle(backSelect.value));
fxSelect.addEventListener('change', () => cardEl.setParams({ fx: fxSelect.value }));
debugSelect.addEventListener('change', () => cardEl.setParams({ debugMode: debugSelect.value as CardRenderParams['debugMode'] }));
reliefRange.addEventListener('input', () => cardEl.setParams({ paperThick: Number(reliefRange.value) }));
depthRange.addEventListener('input', () => {
  const v = Number(depthRange.value);
  if (cardEl.getMode() === 'diorama') cardEl.setParams({ dioramaDepth: v * 12.5 });
  else cardEl.setParams({ depth: v });
});
etchRange.addEventListener('input', () => cardEl.setParams({ etch: Number(etchRange.value) }));

document.getElementById('btnAwaken')!.onclick = () => cardEl.playAwakenReveal();
document.getElementById('btnFlip')!.onclick = () => cardEl.flip();
document.getElementById('btnFloat')!.onclick = () => {
  spinMode = spinMode === 'float' ? 'none' : 'float';
  cardEl.setParams({ spinMode });
};
document.getElementById('btnSpin')!.onclick = () => {
  spinMode = spinMode === 'turntable' ? 'none' : 'turntable';
  cardEl.setParams({ spinMode });
};
document.getElementById('btnReset')!.onclick = () => {
  spinMode = 'none';
  cardEl.setParams({ spinMode: 'none' });
  cardEl.resetView();
};

btnGif.onclick = async () => {
  if (!cardEl.hasLoadedCard()) return setStatus(tr('stNeedCard'));
  btnGif.disabled = true;
  try {
    const blob = await cardEl.exportGif({
      mode: 'showcase',
      width: 340,
      height: 454,
      fps: 20,
      frames: 34,
      onProgress: (frame, total, phase) => {
        setStatus(phase === 'encode' ? tr('stEncodingGif') : tr('stExportingGif', { frame, total }));
      },
    });
    const slug = currentTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'bananatcg';
    const filename = `${slug}-3d.gif`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setStatus(tr('stExportedGif', { file: filename, kb: Math.round(blob.size / 1024) }));
  } catch (err) {
    setStatus(tr('stExportGifErr', { err: (err as Error).message }));
  } finally {
    btnGif.disabled = false;
  }
};

document.getElementById('btnExport')!.onclick = async () => {
  if (!currentCardId) return setStatus(tr('stNeedCard'));
  setStatus(tr('stExportingHtml'));
  try {
    const res = await app.callServerTool({ name: 'app_export_card_html', arguments: { cardId: currentCardId } });
    const first = res?.content?.[0] as { text?: string } | undefined;
    setStatus(first?.text || 'Exported showcase.html');
  } catch (err) {
    setStatus(tr('stExportHtmlErr', { err: (err as Error)?.message || String(err) }));
  }
};

function handleLocalFile(file?: File): void {
  if (!file || !file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = async () => {
    const title = file.name.replace(/\.[^.]+$/, '');
    currentTitle = title;
    await cardEl.loadFlatCard(String(reader.result), { title });
    modeBadge.textContent = 'LOCAL EMBOSS';
    setStatus(tr('stLoadedFlat', { title }));
  };
  reader.readAsDataURL(file);
}

dropZone.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => handleLocalFile(fileInput.files?.[0]));
dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('over'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('over'));
dropZone.addEventListener('drop', (e) => { e.preventDefault(); dropZone.classList.remove('over'); handleLocalFile(e.dataTransfer?.files?.[0]); });

backFileInput.addEventListener('change', () => {
  const f = backFileInput.files?.[0];
  if (!f || !f.type.startsWith('image/')) return;
  const r = new FileReader();
  r.onload = async () => {
    const trimmed = await trimWhiteMarginsDataUri(String(r.result));
    cardEl.setBackImage(trimmed);
    setStatus(tr('stCustomBackApplied', { name: f.name }));
  };
  r.readAsDataURL(f);
});

await app.connect();
const ctx = app.getHostContext();
if (ctx?.theme) applyDocumentTheme(ctx.theme);
if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
