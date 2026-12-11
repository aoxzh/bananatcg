import type { ApiProviderMode, CardManifest, CardRenderParams, SpinMode } from '../core/types.js';
import {
  applyI18nToDom,
  detectInitialLocale,
  saveLocale,
  t,
  type I18nKey,
  type Locale,
} from '../i18n/translations.js';
import {
  buildStandaloneCardHtml,
  trimWhiteMarginsDataUri,
  type BananaTcgElement,
  type GifExportMode,
} from '../viewer/banana-tcg.js';
import '../viewer/banana-tcg.js';

interface VaultCardItem {
  id: string;
  source: string;
  slug: string;
  title: string;
  mode: string;
  foilMode: string;
  layerCount: number;
  hasExtendedArt?: boolean;
  manifestUrl: string;
}

interface ApiSettings {
  provider: ApiProviderMode;
  apiKey: string;
  baseUrl: string;
  imageModel: string;
  visionModel: string;
  sessionOnly: boolean;
}

const STORAGE_KEY = 'bananatcg_api_settings_v1';
const LABELED_SLABS = new Set(['ars', 'bgs-black', 'psa']);

const cardEl = document.getElementById('card') as BananaTcgElement;
const dropZone = document.getElementById('dropZone') as HTMLDivElement;
const fileInput = document.getElementById('fileInput') as HTMLInputElement;
const backDropZone = document.getElementById('backDropZone') as HTMLDivElement;
const backFileInput = document.getElementById('backFileInput') as HTMLInputElement;
const backThumb = document.getElementById('backThumb') as HTMLImageElement;
const backUploadTitle = document.getElementById('backUploadTitle') as HTMLDivElement;
const btnClearBack = document.getElementById('btnClearBack') as HTMLButtonElement;
const btnApiSettings = document.getElementById('btnApiSettings') as HTMLButtonElement;
const lblImportZip = document.getElementById('lblImportZip') as HTMLLabelElement;
const aiUpgradeBox = document.getElementById('aiUpgradeBox') as HTMLDivElement;
const staticModeNotice = document.getElementById('staticModeNotice') as HTMLDivElement;
const btnExportZip = document.getElementById('btnExportZip') as HTMLButtonElement;
const zipInput = document.getElementById('zipInput') as HTMLInputElement;
const cardTitleInput = document.getElementById('cardTitleInput') as HTMLInputElement;
const genModeSelect = document.getElementById('genModeSelect') as HTMLSelectElement;
const thinkingLevelSelect = document.getElementById('thinkingLevelSelect') as HTMLSelectElement;
const imageSizeSelect = document.getElementById('imageSizeSelect') as HTMLSelectElement;
const chkHardMask = document.getElementById('chkHardMask') as HTMLInputElement;
const chkUpscale = document.getElementById('chkUpscale') as HTMLInputElement;
const chkExtendedArt = document.getElementById('chkExtendedArt') as HTMLInputElement;
const chkNativeLayers = document.getElementById('chkNativeLayers') as HTMLInputElement;
const btnGenerateAI = document.getElementById('btnGenerateAI') as HTMLButtonElement;
const progressWrap = document.getElementById('progressWrap') as HTMLDivElement;
const progressFill = document.getElementById('progressFill') as HTMLDivElement;
const progressText = document.getElementById('progressText') as HTMLDivElement;
const cardLibraryEl = document.getElementById('cardLibrary') as HTMLDivElement;
const activeTitleEl = document.getElementById('activeTitle') as HTMLSpanElement;
const activeModePill = document.getElementById('activeModePill') as HTMLSpanElement;
const statusBar = document.getElementById('statusBar') as HTMLDivElement;

const foilModeSelect = document.getElementById('foilModeSelect') as HTMLSelectElement;
const slabSelect = document.getElementById('slabSelect') as HTMLSelectElement;
const slabLabelFields = document.getElementById('slabLabelFields') as HTMLDivElement;
const slabGradeInput = document.getElementById('slabGradeInput') as HTMLInputElement;
const slabSetInput = document.getElementById('slabSetInput') as HTMLInputElement;
const fxSelect = document.getElementById('fxSelect') as HTMLSelectElement;
const backStyleSelect = document.getElementById('backStyleSelect') as HTMLSelectElement;
const rngPaperThick = document.getElementById('rngPaperThick') as HTMLInputElement;
const rngPaperGrain = document.getElementById('rngPaperGrain') as HTMLInputElement;
const rngRelief = document.getElementById('rngRelief') as HTMLInputElement;
const rngEtch = document.getElementById('rngEtch') as HTMLInputElement;
const rngDepth = document.getElementById('rngDepth') as HTMLInputElement;
const rngNormal = document.getElementById('rngNormal') as HTMLInputElement;
const rngFoil = document.getElementById('rngFoil') as HTMLInputElement;
const rngMetallic = document.getElementById('rngMetallic') as HTMLInputElement;
const rngLight = document.getElementById('rngLight') as HTMLInputElement;
const rngShadow = document.getElementById('rngShadow') as HTMLInputElement;
const colLight = document.getElementById('colLight') as HTMLInputElement;
const colRim = document.getElementById('colRim') as HTMLInputElement;

const btnFloat = document.getElementById('btnFloat') as HTMLButtonElement;
const btnSpin = document.getElementById('btnSpin') as HTMLButtonElement;
const btnQuickGif = document.getElementById('btnQuickGif') as HTMLButtonElement;
const btnExportHtml = document.getElementById('btnExportHtml') as HTMLButtonElement;
const btnExportGif = document.getElementById('btnExportGif') as HTMLButtonElement;
const btnExportGifFlip = document.getElementById('btnExportGifFlip') as HTMLButtonElement;

const apiModal = document.getElementById('apiModal') as HTMLDialogElement;
const apiProvider = document.getElementById('apiProvider') as HTMLSelectElement;
const apiKeyInput = document.getElementById('apiKeyInput') as HTMLInputElement;
const relayBaseUrl = document.getElementById('relayBaseUrl') as HTMLInputElement;
const relayUrlRow = document.getElementById('relayUrlRow') as HTMLDivElement;
const imageModelInput = document.getElementById('imageModelInput') as HTMLInputElement;
const visionModelInput = document.getElementById('visionModelInput') as HTMLInputElement;
const sessionOnlyKey = document.getElementById('sessionOnlyKey') as HTMLInputElement;

let currentLocale: Locale = detectInitialLocale();
let isStaticPagesMode =
  Boolean(document.querySelector('meta[name="bananatcg-static"][content="true"]')) ||
  location.hostname.endsWith('.github.io');
let serverHasKey = false;

const STATIC_DEMO_CARDS: VaultCardItem[] = [
  {
    id: 'demos/celestia-blossom',
    source: 'demos',
    slug: 'celestia-blossom',
    title: 'Celestia — Azure Blossom (SP-001)',
    mode: 'diorama',
    foilMode: 'paper-relief',
    layerCount: 4,
    hasExtendedArt: true,
    manifestUrl: './demos/celestia-blossom/card.manifest.json',
  },
  {
    id: 'demos/solaria-seraphim',
    source: 'demos',
    slug: 'solaria-seraphim',
    title: 'Solaria Seraphim — Sculpted 3D Relief G-Buffer',
    mode: 'gbuffer',
    foilMode: 'paper-relief',
    layerCount: 1,
    hasExtendedArt: false,
    manifestUrl: './demos/solaria-seraphim/card.manifest.json',
  },
  {
    id: 'demos/chrono-astralis',
    source: 'demos',
    slug: 'chrono-astralis',
    title: 'Chrono Astralis — 4-Layer Paper Relief & Extended Art',
    mode: 'diorama',
    foilMode: 'paper-relief',
    layerCount: 4,
    hasExtendedArt: true,
    manifestUrl: './demos/chrono-astralis/card.manifest.json',
  },
];

function applyStaticModeUi(): void {
  if (!isStaticPagesMode) return;
  aiUpgradeBox.hidden = true;
  staticModeNotice.hidden = false;
  btnApiSettings.hidden = true;
  lblImportZip.hidden = true;
  btnExportZip.hidden = true;
}
let uploadedDataUri: string | null = null;
let uploadedBackDataUri: string | null = null;
let uploadedBackName: string | null = null;
let activeVaultCard: VaultCardItem | null = null;
let cachedViewerBundleJs: string | null = null;
let spinMode: SpinMode = 'float';
let apiSettings: ApiSettings = {
  provider: 'google',
  apiKey: '',
  baseUrl: 'https://openrouter.ai/api/v1',
  imageModel: '',
  visionModel: '',
  sessionOnly: true,
};

function tr(key: I18nKey, vars?: Record<string, string | number>): string {
  return t(currentLocale, key, vars);
}

function setStatus(msg: string): void {
  statusBar.textContent = msg;
}

function setLocale(locale: Locale): void {
  currentLocale = locale;
  saveLocale(locale);
  applyI18nToDom(document, locale);
  document.querySelectorAll<HTMLButtonElement>('#langSwitch .lang-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.lang === locale);
  });
  if (uploadedBackName) {
    backUploadTitle.textContent = tr('stCustomBackPrefix', { name: uploadedBackName });
  }
}

document.querySelectorAll<HTMLButtonElement>('#langSwitch .lang-btn').forEach((btn) => {
  btn.onclick = () => setLocale((btn.dataset.lang as Locale) || 'en');
});

function syncSpinButtons(): void {
  btnFloat.classList.toggle('active', spinMode === 'float');
  btnSpin.classList.toggle('active', spinMode === 'turntable');
}

function updateSlabFieldsVisibility(): void {
  slabLabelFields.hidden = !LABELED_SLABS.has(slabSelect.value);
}

function setSliderDisplay(el: HTMLInputElement, valId: string, value: number): void {
  el.value = String(value);
  document.getElementById(valId)!.textContent = value.toFixed(value < 0.2 ? 3 : 2);
}

function makeDownloadSlug(rawTitle: string): string {
  const clean = rawTitle
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff\u3040-\u30ff]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || 'bananatcg-card';
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 6000);
}

async function fetchViewerBundleSource(): Promise<string> {
  if (cachedViewerBundleJs) return cachedViewerBundleJs;
  const res = await fetch('./viewer/banana-tcg.js');
  if (!res.ok) throw new Error(`Viewer bundle unavailable (HTTP ${res.status})`);
  cachedViewerBundleJs = await res.text();
  return cachedViewerBundleJs;
}

function loadSavedApiSettings(): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ApiSettings>;
      apiSettings = { ...apiSettings, ...parsed, sessionOnly: false };
    }
  } catch {
    // ignore
  }
}

function syncApiModalFields(): void {
  apiProvider.value = apiSettings.provider;
  apiKeyInput.value = apiSettings.apiKey;
  relayBaseUrl.value = apiSettings.baseUrl;
  imageModelInput.value = apiSettings.imageModel;
  visionModelInput.value = apiSettings.visionModel;
  sessionOnlyKey.checked = apiSettings.sessionOnly;
  relayUrlRow.hidden = apiSettings.provider !== 'relay';
}

apiProvider.addEventListener('change', () => { relayUrlRow.hidden = apiProvider.value !== 'relay'; });
document.getElementById('btnApiSettings')!.onclick = () => { syncApiModalFields(); apiModal.showModal(); };
document.getElementById('btnCloseModal')!.onclick = () => apiModal.close();
document.getElementById('btnClearKey')!.onclick = () => {
  apiSettings.apiKey = '';
  apiKeyInput.value = '';
  try { localStorage.removeItem(STORAGE_KEY); } catch {}
  setStatus(tr('stApiCleared'));
};
document.getElementById('btnSaveApi')!.onclick = () => {
  apiSettings = {
    provider: apiProvider.value as ApiProviderMode,
    apiKey: apiKeyInput.value.trim(),
    baseUrl: relayBaseUrl.value.trim() || 'https://openrouter.ai/api/v1',
    imageModel: imageModelInput.value.trim(),
    visionModel: visionModelInput.value.trim(),
    sessionOnly: sessionOnlyKey.checked,
  };
  try {
    if (apiSettings.sessionOnly) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(apiSettings));
  } catch {}
  apiModal.close();
  setStatus(
    apiSettings.apiKey
      ? tr('stApiSaved', {
          provider: apiSettings.provider,
          storage: apiSettings.sessionOnly ? tr('stApiStorageSession') : tr('stApiStorageLocal'),
        })
      : tr('stApiNone')
  );
};

function handleCardFile(file?: File | null): void {
  if (!file || !file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = async () => {
    const dataUri = String(reader.result);
    const baseTitle = file.name.replace(/\.[^.]+$/, '');
    uploadedDataUri = dataUri;
    activeVaultCard = null;
    cardTitleInput.value = baseTitle;
    btnGenerateAI.disabled = false;

    if (/gbuffer|2x2|sheet/i.test(file.name)) {
      await cardEl.loadGbuffer(dataUri, { autoSmooth: true });
      activeTitleEl.textContent = baseTitle;
      activeModePill.textContent = 'RAW 2×2 G-BUFFER';
      setStatus(tr('stLoadedRawGbuffer', { title: baseTitle }));
    } else {
      await cardEl.loadFlatCard(dataUri, { title: baseTitle });
      activeTitleEl.textContent = baseTitle;
      activeModePill.textContent = 'LOCAL EMBOSS (0 API)';
      setStatus(tr('stLoadedFlat', { title: baseTitle }));
    }
    if (uploadedBackDataUri) cardEl.setBackImage(uploadedBackDataUri);
    highlightVaultItem(null);
  };
  reader.readAsDataURL(file);
}

function handleBackFile(file?: File | null): void {
  if (!file || !file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = async () => {
    const trimmed = await trimWhiteMarginsDataUri(String(reader.result));
    uploadedBackDataUri = trimmed;
    uploadedBackName = file.name;
    cardEl.setBackImage(uploadedBackDataUri);
    backThumb.src = uploadedBackDataUri;
    backThumb.hidden = false;
    btnClearBack.hidden = false;
    backUploadTitle.textContent = tr('stCustomBackPrefix', { name: file.name });
    setStatus(tr('stCustomBackApplied', { name: file.name }));
  };
  reader.readAsDataURL(file);
}

backDropZone.addEventListener('click', (e) => {
  if (e.target === btnClearBack) return;
  backFileInput.click();
});
backFileInput.addEventListener('change', () => handleBackFile(backFileInput.files?.[0]));
backDropZone.addEventListener('dragover', (e) => { e.preventDefault(); backDropZone.classList.add('over'); });
backDropZone.addEventListener('dragleave', () => backDropZone.classList.remove('over'));
backDropZone.addEventListener('drop', (e) => { e.preventDefault(); backDropZone.classList.remove('over'); handleBackFile(e.dataTransfer?.files?.[0]); });
btnClearBack.addEventListener('click', (e) => {
  e.stopPropagation();
  uploadedBackDataUri = null;
  uploadedBackName = null;
  backThumb.hidden = true;
  btnClearBack.hidden = true;
  backUploadTitle.textContent = tr('dropBackTitle');
  cardEl.setBackStyle(backStyleSelect.value);
  setStatus(tr('stRevertedBack', { style: backStyleSelect.options[backStyleSelect.selectedIndex].text }));
});

dropZone.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => handleCardFile(fileInput.files?.[0]));
dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('over'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('over'));
dropZone.addEventListener('drop', (e) => { e.preventDefault(); dropZone.classList.remove('over'); handleCardFile(e.dataTransfer?.files?.[0]); });
window.addEventListener('paste', (e) => {
  const item = Array.from(e.clipboardData?.items || []).find((i) => i.type.startsWith('image/'));
  if (item) handleCardFile(item.getAsFile());
});

zipInput.addEventListener('change', async () => {
  const file = zipInput.files?.[0];
  if (!file) return;
  setStatus(tr('stImporting', { name: file.name }));
  try {
    const res = await fetch('/api/import-zip', {
      method: 'POST',
      headers: { 'Content-Type': 'application/zip' },
      body: await file.arrayBuffer(),
    });
    const data = (await res.json()) as VaultCardItem & { error?: string };
    if (!res.ok) throw new Error(data.error || 'Import failed');
    await refreshLibrary(data.id);
    setStatus(tr('stImported', { title: data.title }));
  } catch (err) {
    setStatus(tr('stImportErr', { err: (err as Error).message }));
  }
});

btnGenerateAI.addEventListener('click', async () => {
  if (!uploadedDataUri) return;
  if (!apiSettings.apiKey && !serverHasKey) {
    syncApiModalFields();
    apiModal.showModal();
    setStatus(tr('stApiNeedKey'));
    return;
  }

  btnGenerateAI.disabled = true;
  progressWrap.hidden = false;
  progressFill.style.width = '10%';
  progressText.textContent = tr('progressConnect');

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (apiSettings.apiKey) headers['x-api-key'] = apiSettings.apiKey;
    if (apiSettings.provider) headers['x-api-provider'] = apiSettings.provider;
    if (apiSettings.provider === 'relay' && apiSettings.baseUrl) headers['x-api-base-url'] = apiSettings.baseUrl;
    if (apiSettings.imageModel) headers['x-image-model'] = apiSettings.imageModel;
    if (apiSettings.visionModel) headers['x-vision-model'] = apiSettings.visionModel;

    const res = await fetch('/api/generate', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        imageDataUri: uploadedDataUri,
        backDataUri: uploadedBackDataUri || undefined,
        mode: genModeSelect.value,
        title: cardTitleInput.value.trim() || 'TCG Card',
        foilMode: foilModeSelect.value,
        slab: slabSelect.value,
        backStyle: backStyleSelect.value,
        imageSize: imageSizeSelect.value,
        thinkingLevel: thinkingLevelSelect.value,
        hardMaskInpaint: chkHardMask.checked,
        upscaleSource: chkUpscale.checked,
        generateExtendedArt: chkExtendedArt.checked,
        preferNativeOneShotLayers: chkNativeLayers.checked,
      }),
    });

    if (!res.ok) {
      const errJson = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errJson.error || `HTTP ${res.status}`);
    }

    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    let finishedCard: VaultCardItem | null = null;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const blocks = buf.split('\n\n');
      buf = blocks.pop() || '';
      for (const blk of blocks) {
        const evMatch = blk.match(/^event:\s*(.+)$/m);
        const dataMatch = blk.match(/^data:\s*(.+)$/m);
        if (!evMatch || !dataMatch) continue;
        const ev = evMatch[1].trim();
        const payload = JSON.parse(dataMatch[1]) as Record<string, unknown>;
        if (ev === 'progress') {
          const step = Number(payload.step || 1);
          const total = Math.max(1, Number(payload.total || 1));
          progressFill.style.width = `${Math.min(92, Math.max(12, Math.round((step / total) * 100)))}%`;
          progressText.textContent = String(payload.message || '');
        } else if (ev === 'error') {
          throw new Error(String(payload.message || 'Generation failed'));
        } else if (ev === 'done') {
          finishedCard = payload as unknown as VaultCardItem;
        }
      }
    }

    if (finishedCard) {
      progressFill.style.width = '100%';
      progressText.textContent = tr('progressDone');
      await refreshLibrary(finishedCard.id);
      cardEl.playAwakenReveal();
      setStatus(tr('stGenDone', { title: finishedCard.title, mode: finishedCard.mode }));
    }
  } catch (err) {
    setStatus(tr('stGenErr', { err: (err as Error).message }));
    progressText.textContent = (err as Error).message;
  } finally {
    btnGenerateAI.disabled = false;
  }
});

function highlightVaultItem(id: string | null): void {
  for (const el of cardLibraryEl.querySelectorAll<HTMLButtonElement>('.vault-item')) {
    el.classList.toggle('active', el.dataset.id === id);
  }
}

async function selectVaultCard(item: VaultCardItem): Promise<void> {
  activeVaultCard = item;
  highlightVaultItem(item.id);
  activeTitleEl.textContent = item.title;
  activeModePill.textContent = item.mode === 'diorama' ? `DIORAMA (${item.layerCount}L)` : 'G-BUFFER POM';
  setStatus(tr('stLoadingCard', { title: item.title }));
  try {
    const mRes = await fetch(item.manifestUrl);
    const manifest = (await mRes.json()) as CardManifest;
    const baseUrl = item.manifestUrl.slice(0, item.manifestUrl.lastIndexOf('/') + 1);
    const resolved = structuredClone(manifest);

    if (resolved.mode === 'gbuffer' && resolved.sheet && !resolved.sheet.startsWith('data:') && !resolved.sheet.startsWith('/')) {
      resolved.sheet = baseUrl + resolved.sheet;
    }
    if (resolved.backImage && !resolved.backImage.startsWith('data:') && !resolved.backImage.startsWith('/')) {
      resolved.backImage = baseUrl + resolved.backImage;
    }
    if (resolved.extendedArtImage && !resolved.extendedArtImage.startsWith('data:') && !resolved.extendedArtImage.startsWith('/')) {
      resolved.extendedArtImage = baseUrl + resolved.extendedArtImage;
    }
    if (resolved.mode === 'diorama' && Array.isArray(resolved.layers)) {
      resolved.layers = resolved.layers.map((l) => ({
        ...l,
        file: l.file && !l.file.startsWith('data:') && !l.file.startsWith('/') ? baseUrl + l.file : l.file,
      }));
    }

    await cardEl.loadManifest(resolved);
    if (resolved.backImage) {
      backThumb.src = resolved.backImage;
      backThumb.hidden = false;
      btnClearBack.hidden = true;
    } else if (uploadedBackDataUri) {
      cardEl.setBackImage(uploadedBackDataUri);
    }

    const p = cardEl.getParams();
    const foil = String(p.foilMode || 'paper-relief');
    if (Array.from(foilModeSelect.options).some((o) => o.value === foil)) foilModeSelect.value = foil;
    const slab = String(p.slab || 'none');
    slabSelect.value = Array.from(slabSelect.options).some((o) => o.value === slab) ? slab : 'none';
    updateSlabFieldsVisibility();
    const back = String(p.backStyle || 'dtcg-main');
    if (Array.from(backStyleSelect.options).some((o) => o.value === back)) backStyleSelect.value = back;
    fxSelect.value = String(p.fxType || 'none');

    setSliderDisplay(rngPaperThick, 'valPaperThick', p.paperThick ?? 1.10);
    setSliderDisplay(rngPaperGrain, 'valPaperGrain', p.paperGrain ?? 1.00);
    setSliderDisplay(rngRelief, 'valRelief', p.relief ?? 1.00);
    setSliderDisplay(rngEtch, 'valEtch', p.etch ?? 0.45);
    const depthUi = resolved.mode === 'diorama' ? Math.min(0.16, (p.dioramaDepth ?? 1.05) / 12.5) : (p.depth ?? 0.068);
    setSliderDisplay(rngDepth, 'valDepth', depthUi);
    setSliderDisplay(rngNormal, 'valNormal', p.normalScale ?? 1.00);
    setSliderDisplay(rngShadow, 'valShadow', p.shadowStr ?? 1.05);
    setSliderDisplay(rngFoil, 'valFoil', p.foil ?? 0.55);
    setSliderDisplay(rngMetallic, 'valMetallic', p.metallic ?? 0.42);
    setSliderDisplay(rngLight, 'valLight', p.lightPower ?? 1.15);
    if (p.lightColor) colLight.value = p.lightColor;
    if (p.rimColor) colRim.value = p.rimColor;

    const extHint = resolved.extendedArtImage ? tr('stLoadedExtHint') : '';
    setStatus(`${tr('stLoadedCard', { title: item.title })}${extHint}`);
  } catch (err) {
    setStatus(tr('stLoadErr', { err: (err as Error).message }));
  }
}

async function refreshLibrary(autoSelectId: string | null = null): Promise<void> {
  let cards: VaultCardItem[] = [];
  if (isStaticPagesMode) {
    cards = STATIC_DEMO_CARDS;
  } else {
    try {
      const res = await fetch('./api/cards');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { cards?: VaultCardItem[] };
      cards = data.cards || [];
    } catch {
      isStaticPagesMode = true;
      applyStaticModeUi();
      cards = STATIC_DEMO_CARDS;
    }
  }
  cardLibraryEl.innerHTML = '';
  if (!cards.length) {
    cardLibraryEl.innerHTML = `<div class="empty-note">${tr('vaultEmpty')}</div>`;
    return;
  }
  for (const c of cards) {
    const btn = document.createElement('button');
    btn.className = 'vault-item';
    btn.dataset.id = c.id;
    const extTag = c.hasExtendedArt ? ' · AI Ext-Art' : '';
    btn.innerHTML = `
      <div>
        <div class="vault-title">${c.title}</div>
        <div class="vault-sub">${c.source.toUpperCase()} · ${c.mode === 'diorama' ? `Diorama (${c.layerCount}L)` : 'G-Buffer POM'} · ${c.foilMode}${extTag}</div>
      </div>
      <span>→</span>`;
    btn.onclick = () => void selectVaultCard(c);
    cardLibraryEl.appendChild(btn);
  }
  const target = (autoSelectId && cards.find((c) => c.id === autoSelectId)) || cards[0];
  if (target) await selectVaultCard(target);
}

document.getElementById('btnAwaken')!.onclick = () => cardEl.playAwakenReveal();
document.getElementById('btnFlip')!.onclick = () => cardEl.flip();
btnSpin.onclick = () => {
  spinMode = spinMode === 'turntable' ? 'none' : 'turntable';
  cardEl.setParams({ spinMode });
  syncSpinButtons();
};
btnFloat.onclick = () => {
  spinMode = spinMode === 'float' ? 'none' : 'float';
  cardEl.setParams({ spinMode });
  syncSpinButtons();
};
document.getElementById('btnReset')!.onclick = () => {
  spinMode = 'none';
  cardEl.setParams({ spinMode: 'none' });
  cardEl.resetView();
  syncSpinButtons();
};

async function runGifExport(mode: GifExportMode): Promise<void> {
  if (!cardEl.hasLoadedCard()) {
    setStatus(tr('stNeedCard'));
    return;
  }
  btnQuickGif.disabled = true;
  btnExportGif.disabled = true;
  btnExportGifFlip.disabled = true;
  try {
    const blob = await cardEl.exportGif({
      mode,
      width: 360,
      height: 480,
      fps: 20,
      frames: mode === 'flip' ? 44 : 36,
      onProgress: (frame, total, phase) => {
        if (phase === 'encode') setStatus(tr('stEncodingGif'));
        else setStatus(tr('stExportingGif', { frame, total }));
      },
    });
    const slug = makeDownloadSlug(activeTitleEl.textContent || 'bananatcg');
    const filename = `${slug}-${mode === 'flip' ? '360flip' : '3d'}.gif`;
    triggerBlobDownload(blob, filename);
    setStatus(tr('stExportedGif', { file: filename, kb: Math.round(blob.size / 1024) }));
  } catch (err) {
    setStatus(tr('stExportGifErr', { err: (err as Error).message }));
  } finally {
    btnQuickGif.disabled = false;
    btnExportGif.disabled = false;
    btnExportGifFlip.disabled = false;
  }
}

btnQuickGif.onclick = () => void runGifExport('showcase');
btnExportGif.onclick = () => void runGifExport('showcase');
btnExportGifFlip.onclick = () => void runGifExport('flip');

document.getElementById('btnRecord')!.onclick = async () => {
  const btn = document.getElementById('btnRecord') as HTMLButtonElement;
  btn.disabled = true;
  setStatus(tr('stRecordingWebm'));
  try {
    const blob = await cardEl.recordTurnaround({ durationMs: 4200, fps: 60 });
    const slug = makeDownloadSlug(activeTitleEl.textContent || 'bananatcg');
    triggerBlobDownload(blob, `${slug}-3d.webm`);
    setStatus(tr('stSavedWebm'));
  } catch (err) {
    setStatus(tr('stRecordErr', { err: (err as Error).message }));
  } finally {
    btn.disabled = false;
  }
};

for (const pill of document.querySelectorAll<HTMLButtonElement>('#xrayBar .pill')) {
  pill.onclick = () => {
    document.querySelectorAll('#xrayBar .pill').forEach((p) => p.classList.remove('active'));
    pill.classList.add('active');
    cardEl.setParams({ debugMode: pill.dataset.debug as CardRenderParams['debugMode'] });
  };
}

foilModeSelect.onchange = () => cardEl.setParams({ foilMode: foilModeSelect.value });
slabSelect.onchange = () => {
  cardEl.setParams({ slab: slabSelect.value });
  updateSlabFieldsVisibility();
};
slabGradeInput.oninput = () => cardEl.setParams({ slabGrade: slabGradeInput.value });
slabSetInput.oninput = () => cardEl.setParams({ slabSet: slabSetInput.value });
fxSelect.onchange = () => cardEl.setParams({ fx: fxSelect.value });
backStyleSelect.onchange = () => {
  cardEl.setBackStyle(backStyleSelect.value);
  setStatus(tr('stSwitchedBack', { style: backStyleSelect.options[backStyleSelect.selectedIndex].text }));
};

const bindRange = (el: HTMLInputElement, valId: string, cb: (v: number) => void) => {
  el.oninput = () => {
    const v = Number(el.value);
    document.getElementById(valId)!.textContent = v.toFixed(v < 0.2 ? 3 : 2);
    cb(v);
  };
};
bindRange(rngPaperThick, 'valPaperThick', (v) => cardEl.setParams({ paperThick: v }));
bindRange(rngPaperGrain, 'valPaperGrain', (v) => cardEl.setParams({ paperGrain: v }));
bindRange(rngRelief, 'valRelief', (v) => cardEl.setParams({ relief: v }));
bindRange(rngEtch, 'valEtch', (v) => cardEl.setParams({ etch: v }));
bindRange(rngDepth, 'valDepth', (v) => {
  if (cardEl.getMode() === 'diorama') cardEl.setParams({ dioramaDepth: v * 12.5 });
  else cardEl.setParams({ depth: v });
});
bindRange(rngNormal, 'valNormal', (v) => cardEl.setParams({ normalScale: v }));
bindRange(rngShadow, 'valShadow', (v) => cardEl.setParams({ shadowStr: v }));
bindRange(rngFoil, 'valFoil', (v) => cardEl.setParams({ foil: v }));
bindRange(rngMetallic, 'valMetallic', (v) => cardEl.setParams({ metallic: v }));
bindRange(rngLight, 'valLight', (v) => cardEl.setParams({ lightPower: v }));
colLight.oninput = () => cardEl.setParams({ lightColor: colLight.value });
colRim.oninput = () => cardEl.setParams({ rimColor: colRim.value });

// Universal Single-File Browser HTML Export: works for BOTH Vault cards AND local 0-API uploads,
// baking all current live tuned lighting/relief/foil/slab/back settings into one standalone .html!
btnExportHtml.onclick = async () => {
  if (!cardEl.hasLoadedCard()) {
    setStatus(tr('stNeedCard'));
    return;
  }
  btnExportHtml.disabled = true;
  setStatus(tr('stExportingHtml'));
  try {
    const title = activeTitleEl.textContent || 'BananaTCG Card';
    const [snapshot, viewerJs] = await Promise.all([
      cardEl.exportSnapshotManifest(title),
      fetchViewerBundleSource(),
    ]);
    const html = buildStandaloneCardHtml(snapshot, viewerJs, {
      title,
      locale: currentLocale,
    });
    const filename = `${makeDownloadSlug(title)}-bananatcg.html`;
    triggerBlobDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), filename);
    setStatus(tr('stExportedHtml', { file: filename }));
  } catch (err) {
    setStatus(tr('stExportHtmlErr', { err: (err as Error).message }));
  } finally {
    btnExportHtml.disabled = false;
  }
};

document.getElementById('btnExportZip')!.onclick = () => {
  if (!activeVaultCard) return setStatus(tr('stNeedVaultZip'));
  window.location.href = `/api/export/${activeVaultCard.source}/${encodeURIComponent(activeVaultCard.slug)}/zip`;
};

document.getElementById('btnCopyEmbed')!.onclick = async () => {
  const srcAttr = activeVaultCard ? `manifest="${activeVaultCard.manifestUrl}"` : `src="./gbuffer_2x2.png"`;
  const snippet = `<script type="module" src="./dist/viewer/banana-tcg.js"></script>\n<banana-tcg ${srcAttr} foil-mode="${foilModeSelect.value}" relief="${rngRelief.value}" etch="${rngEtch.value}" depth="${rngDepth.value}" normal-scale="${rngNormal.value}" shadow="${rngShadow.value}" slab="${slabSelect.value}" back-style="${backStyleSelect.value}" fx="${fxSelect.value}" foil="${rngFoil.value}" spin-mode="float" gyro style="width: 360px;"></banana-tcg>`;
  await navigator.clipboard.writeText(snippet);
  setStatus(tr('stCopiedEmbed'));
};

setLocale(currentLocale);
syncSpinButtons();
loadSavedApiSettings();
updateSlabFieldsVisibility();
applyStaticModeUi();
if (!isStaticPagesMode) {
  fetch('./api/health')
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error('no-api'))))
    .then((h: { hasServerKey?: boolean }) => { serverHasKey = Boolean(h.hasServerKey); })
    .catch(() => {
      isStaticPagesMode = true;
      applyStaticModeUi();
    });
}
void refreshLibrary();
