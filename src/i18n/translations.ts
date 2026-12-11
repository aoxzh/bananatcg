/**
 * Trilingual i18n Dictionary for BananaTCG (zh 简体中文 / ja 日本語 / en English)
 * Uses authentic TCG collector terminology across Studio, MCP App, Demos, and Standalone HTML exports.
 */

export type Locale = 'zh' | 'ja' | 'en';

export const LOCALE_STORAGE_KEY = 'bananatcg_lang_v1';

export const LOCALE_LABELS: Record<Locale, string> = {
  zh: '中文',
  ja: '日本語',
  en: 'EN',
};

const EN = {
  // Header
  appTag: 'TCG 3D STUDIO',
  appSubtitle: 'PTCG SAR · DTCG SP/SEC · OPCG Manga Rare — Nano Banana 3 Native Layers, Sculpted 3D Relief & Collector Cases',
  btnApiSettings: 'API Key (BYOK)',
  btnImportZip: 'Import .tcg3d.zip',

  // Left Panel: Upload & AI Pipeline
  secUpload: '1. Front & Back Card Images',
  dropFrontTitle: 'Front Card: Drop, click, or paste (Ctrl+V)',
  dropFrontSub: 'Any PTCG / DTCG / OPCG / OCG PNG (instant zero-API 3D emboss) or raw 2×2 G-Buffer',
  dropBackTitle: 'Card Back Image (Upload Your Real TCG Back)',
  dropBackSub: 'Drop your own PTCG / DTCG / OPCG card back scan, or choose a built-in homage style →',
  dropBackClearTitle: 'Clear custom back',
  lblCardTitle: 'Card Title',
  phCardTitle: 'e.g. Seraphim Knight (SP-001)',
  lblGenMode: 'Nano Banana 3 Pipeline',
  optModePaperRelief: 'Mode 1 · Lossless Paper-Cut Shadowbox Relief (2 Calls · Recommended)',
  optModeGbuffer: 'Mode A · Dense 3D Perception 2×2 G-Buffer (1 Call)',
  optModeDiorama: 'Mode B · Native Multi-Layer 3D Pop-Out Diorama (RGBA)',
  optUpscale: 'Nano Banana 3 Native 2K Remaster Upscale (UPSCALE)',
  optExtendedArt: 'Paint Real Extended-Art Acrylic Border (AI Outpaint)',
  optNativeLayers: 'Prefer 1-Call Native LAYER_DECOMPOSITION',
  btnGenerateAI: 'Generate True 3D with Nano Banana 3',
  progressStart: 'Starting...',
  progressConnect: 'Connecting to Nano Banana 3...',
  progressDone: '3D TCG card ready!',
  secVault: 'Card Vault',
  vaultLoading: 'Loading cards...',
  vaultEmpty: 'Drop any TCG card above to start!',
  vaultOffline: 'Offline static mode — drop a local TCG PNG above.',

  // Stage & Toolbar
  stageSelectPrompt: 'Select or drop a TCG card',
  btnAwaken: '✦ 2D→3D Awaken',
  btnFlip: 'Flip 360° (Back)',
  btnSpin: 'Turntable',
  btnFloat: 'Idle Float',
  btnGif: 'Export 3D GIF',
  btnRecord: 'Record WebM',
  btnReset: 'Reset',
  xrayFinal: '3D Holo',
  xrayAlbedo: '2D Flat',
  xrayClay: 'Clay Sculpt',
  xrayDepth: 'Depth',
  xrayNormal: 'Normal + Relief',
  xrayMask: 'Foil Mask',
  xraySheet: '2×2 Sheet',
  xrayExploded: 'Exploded Stack',
  statusDefault: 'Drag to orbit 360° · Double-click to reset · Sculpted per-element relief active',

  // Right Panel: Craft & Cases
  secCraft: 'TCG Craft & Collector Case',
  lblFoilMode: 'Paper Relief & TCG Craft',
  foilPaperRelief: 'Pure 350gsm Paper-Cut Shadowbox Relief (Lossless Art · Default)',
  foilPaperGold: 'Paper-Cut Shadowbox + Delicate 24K Gold Accent',
  foilSarEtch: 'PTCG SAR / SIR — Fingerprint Contour Etch',
  foilDtcgSp: 'DTCG Alt-Art / SP — 24K Gold & Diagonal Etch',
  foilOpcgManga: 'OPCG Manga Rare / SP — Ink-Preserve Radial Etch',
  foilCosmos: 'Classic Cosmos Starlight & Holo Swirl',
  foilGold: 'UR Etched Liquid Gold Secret Rare',
  foilPrism: 'Prism Rainbow Diffraction',
  foilPbr: 'Pure Physical PBR Studio (No Holo)',
  lblSlab: 'Collector Display Case',
  slabNone: 'Pure Raw Card (Unobstructed Art · Default)',
  slabOnetouch: 'Magnetic One-Touch Acrylic (No Label)',
  slabExtended: 'Extended-Art Acrylic Frame (Real AI Outpaint)',
  slabArs: 'Japanese ARS Museum Slab (Bottom Metal Plate)',
  slabBgs: 'BGS Black Label Style (Obsidian & Gold)',
  slabPsa: 'PSA Classic Slim Archival Slab',
  lblGrade: 'Grade',
  lblArchiveLabel: 'Archive Label',
  lblBackStyle: 'Fallback Card Back',
  backDtcgMain: 'DTCG · Digital Blue Matrix',
  backDtcgEgg: 'DTCG · Pearl Digi-Egg',
  backPtcgJp: 'PTCG JP · Indigo Bubbles',
  backPtcgEn: 'PTCG EN · Royal Vortex',
  backOpcgNautical: 'OPCG · Nautical Helm',
  backYgoVortex: 'OCG · Bronze Vortex',
  backMtgPentagon: 'MTG · 5-Orb Parchment',
  backBananaPrism: 'BananaTCG · Prism Crest',
  lblFx: '3D Particles',
  fxStars: 'Starlight',
  fxFeathers: 'Feathers',
  fxEmbers: 'Embers',
  fxSparks: 'Arc Sparks',
  fxNone: 'None',

  // Right Panel: Relief & Relighting
  secRelight: 'Paper Relief & Lighting Rig',
  lblPaperThick: 'Cut-Paper White Edge',
  lblPaperGrain: 'Matte Paper Grain',
  lblRelief: 'Edge Bevel Catchlight',
  lblEtch: 'Fingerprint Etch',
  lblDepth: '3D Parallax Depth',
  lblFoil: 'Foil Intensity',
  lblNormal: 'Normal Sculpt',
  lblMetallic: 'Metallic Specular',
  lblLight: 'Spotlight Power',
  lblShadow: 'Relief Shadows',
  lblKeyLight: 'Key Light',
  lblRimLight: 'Rim Light',

  // Right Panel: Export
  secExport: 'Export & Share',
  btnExportHtml: 'Export Browser HTML (.html)',
  btnExportGif: 'Export 3D Showcase GIF (.gif)',
  btnExportGifFlip: 'Export 360° Flip GIF (.gif)',
  btnExportZip: 'Download .tcg3d.zip Archive',
  btnCopyEmbed: 'Copy <banana-tcg> HTML Snippet',

  // API Modal
  modalTitle: 'Gemini Nano Banana 3 API Settings (BYOK)',
  modalDesc: 'Bring your own API key to run Nano Banana 3 native layer decomposition, 2K upscaling, G-Buffer perception, and Extended-Art outpainting outside Antigravity. Keys stay strictly in your browser and are never written into exported cards or logs.',
  lblProvider: 'Provider',
  optProviderGoogle: 'Official Google Gemini API (aistudio.google.com)',
  optProviderRelay: 'OpenAI-Compatible Relay (OpenRouter / Custom)',
  lblApiKey: 'API Key',
  lblRelayUrl: 'Relay Base URL',
  lblImageModel: 'Image Model (optional)',
  lblVisionModel: 'Vision Planner Model',
  chkSessionOnly: 'Session-only memory (do not persist API key in browser localStorage)',
  btnClearKey: 'Clear Key',
  btnSaveApi: 'Save Settings',

  // MCP App & Demos & Standalone
  mcpDropFront: 'Drop Front TCG PNG',
  mcpUploadBack: 'Upload Custom Back PNG',
  mcpSelectCard: 'Drop any flat TCG PNG below',
  mcpInit: 'Initializing BananaTCG 3D...',
  demoTitle: 'BananaTCG 3D Showcase',
  demoSubtitle: 'Pure unobstructed TCG art · Sculpted per-element 3D relief & fingerprint etching · Drag to orbit 360°',
  demoCardAMeta: 'Mode A · 1-Shot G-Buffer + Per-Element Sculpted Relief + PTCG SAR Etch',
  demoCardBMeta: 'Mode B · 4-Layer Extruded 3D Shadowbox Diorama + DTCG SP 24K Gold Relief',
  btnCycleCase: 'Cycle Case',
  btnCycleFoil: 'Cycle TCG Craft',
  standaloneHint: 'Drag to orbit 360° · Double-click to reset · Built with BananaTCG',

  // Dynamic status templates
  stApiCleared: 'API key cleared from browser.',
  stApiSaved: 'API configured ({provider}, {storage}).',
  stApiStorageSession: 'session memory only',
  stApiStorageLocal: 'saved locally',
  stApiNone: 'No browser API key set (will use server .env if configured).',
  stApiNeedKey: 'Please enter your Gemini API key (or Relay key) first.',
  stLoadedRawGbuffer: 'Loaded raw 2×2 G-Buffer ({title}) with sculpted relief & anti-tear smoothing.',
  stLoadedFlat: 'Instant zero-API 3D embossed preview loaded for "{title}". Upload a back image or upgrade with Nano Banana 3.',
  stCustomBackPrefix: 'Custom Back: {name}',
  stCustomBackApplied: 'Applied custom card back "{name}" — click Flip 360° or drag to inspect!',
  stRevertedBack: 'Reverted to fallback card back ({style}).',
  stSwitchedBack: 'Switched fallback card back to {style} (click Flip 360° to view).',
  stImporting: 'Importing {name}...',
  stImported: 'Imported archive "{title}".',
  stImportErr: 'Import error: {err}',
  stGenDone: 'Generated "{title}" ({mode}) via Nano Banana 3!',
  stGenErr: 'Generation error: {err}',
  stLoadingCard: 'Loading {title}...',
  stLoadedCard: 'Loaded "{title}"',
  stLoadedExtHint: ' · Real AI Extended-Art ready (try Case → Extended-Art!)',
  stLoadErr: 'Failed to load card: {err}',
  stRecordingWebm: 'Recording 4.2s 60fps showcase turnaround WebM...',
  stSavedWebm: 'Saved 60fps WebM showcase video!',
  stRecordErr: 'Recording error: {err}',
  stExportingHtml: 'Building standalone browser-openable HTML with your current 3D settings...',
  stExportedHtml: 'Exported standalone "{file}" — open directly in any browser offline!',
  stExportHtmlErr: 'HTML export error: {err}',
  stExportingGif: 'Rendering 3D GIF frame {frame}/{total}...',
  stEncodingGif: 'Finalizing GIF89a palette...',
  stExportedGif: 'Exported animated 3D GIF "{file}" ({kb} KB)!',
  stExportGifErr: 'GIF export error: {err}',
  stNeedCard: 'Load or drop a TCG card first before exporting.',
  stNeedVaultZip: 'Select a vault card (or generate via Nano Banana 3) to export .tcg3d.zip.',
  stCopiedEmbed: 'Copied <banana-tcg> embed snippet to clipboard!',
  stReadyMcp: 'Ready · {title} (drag to orbit 360°)',
} as const;

export type I18nKey = keyof typeof EN;

const ZH: Record<I18nKey, string> = {
  appTag: 'TCG 3D 工坊',
  appSubtitle: 'PTCG SAR · DTCG SP/SEC · OPCG 漫画卡 — Nano Banana 3 原生分层、元素浮雕雕刻与收藏卡砖',
  btnApiSettings: 'API 密钥 (BYOK)',
  btnImportZip: '导入 .tcg3d.zip',

  secUpload: '1. 上传卡牌正/背面图',
  dropFrontTitle: '卡牌正面：拖拽、点击或粘贴 (Ctrl+V)',
  dropFrontSub: '支持任意 PTCG / DTCG / OPCG / OCG 卡图（0 密钥即刻生成本地立体浮雕）或 2×2 G-Buffer',
  dropBackTitle: '卡牌背面图（上传你自己的实体卡背）',
  dropBackSub: '拖入任意 PTCG / DTCG / OPCG 实体卡背扫描图，或在右侧切换内置致敬卡背 →',
  dropBackClearTitle: '清除自定义卡背',
  lblCardTitle: '卡牌名称',
  phCardTitle: '例如：炽天使骑士 (SP-001)',
  lblGenMode: 'Nano Banana 3 立体管线',
  optModePaperRelief: '模式 1 · 原画无损纸质浮雕立体盒（2 次调用·推荐）',
  optModeGbuffer: '模式 A · 稠密 3D 感知 2×2 G-Buffer（仅 1 次调用）',
  optModeDiorama: '模式 B · 原生多层立体景深盒 (RGBA 分层)',
  optUpscale: 'Nano Banana 3 原生 2K 超清重制 (UPSCALE)',
  optExtendedArt: 'AI 绘制扩画亚克力背景框 (Extended-Art)',
  optNativeLayers: '优先使用单次原生分层 (LAYER_DECOMPOSITION)',
  btnGenerateAI: '使用 Nano Banana 3 生成真 3D 立体卡',
  progressStart: '正在启动...',
  progressConnect: '正在连接 Nano Banana 3...',
  progressDone: '3D 立体卡牌已就绪！',
  secVault: '卡牌典藏库',
  vaultLoading: '正在加载卡牌...',
  vaultEmpty: '在上方拖入任意 TCG 卡牌图片即可开始！',
  vaultOffline: '离线静态模式 — 请在上方拖入本地 TCG 卡牌 PNG。',

  stageSelectPrompt: '选择或拖入一张 TCG 卡牌',
  btnAwaken: '✦ 2D→3D 觉醒',
  btnFlip: '360° 翻转看卡背',
  btnSpin: '360° 展台旋转',
  btnFloat: '动态悬浮',
  btnGif: '导出 3D 动图 (.gif)',
  btnRecord: '录制 WebM 视频',
  btnReset: '重置视角',
  xrayFinal: '3D 全息效果',
  xrayAlbedo: '2D 原图',
  xrayClay: '白模浮雕检视',
  xrayDepth: '深度图',
  xrayNormal: '法线与浮雕',
  xrayMask: '工艺遮罩',
  xraySheet: '2×2 通道图',
  xrayExploded: '爆炸分层视图',
  statusDefault: '按住拖动可 360° 旋转 · 双击重置 · 元素立体浮雕已开启',

  secCraft: 'TCG 闪膜工艺 & 收藏卡砖',
  lblFoilMode: '纸质浮雕 & TCG 工艺',
  foilPaperRelief: '纯正 350gsm 实体纸质浮雕（100% 保留原画·默认）',
  foilPaperGold: '实体纸质浮雕 + 局部轻烫金点缀',
  foilSarEtch: 'PTCG SAR / SIR — 等高线指纹压纹',
  foilDtcgSp: 'DTCG 异画 / SP — 24K 烫金斜纹压纹',
  foilOpcgManga: 'OPCG 漫画卡 / SP — 放射压纹（保黑墨）',
  foilCosmos: '经典星光闪 & 全息漩涡 (Cosmos)',
  foilGold: 'UR 液态蚀刻金卡 (Secret Gold)',
  foilPrism: '棱镜彩虹折射 (Prism)',
  foilPbr: '纯物理 PBR 摄影棚打光（无闪膜）',
  lblSlab: '收藏展示卡砖',
  slabNone: '裸卡原画（零遮挡·默认）',
  slabOnetouch: '磁吸亚克力卡砖 (One-Touch · 无文字)',
  slabExtended: '扩画亚克力展示框 (AI 真实延展画幅)',
  slabArs: '日式 ARS 博物馆砖（底部金属铭牌）',
  slabBgs: 'BGS 黑标风格（黑曜石与金字）',
  slabPsa: 'PSA 经典窄边评级砖',
  lblGrade: '评级分数',
  lblArchiveLabel: '藏品标签',
  lblBackStyle: '默认内置卡背',
  backDtcgMain: 'DTCG · 数码蓝矩阵',
  backDtcgEgg: 'DTCG · 珍珠数码蛋',
  backPtcgJp: 'PTCG 日版 · 靛蓝气泡',
  backPtcgEn: 'PTCG 美版 · 皇家漩涡',
  backOpcgNautical: 'OPCG · 航海罗盘舵轮',
  backYgoVortex: 'OCG · 青铜异次元漩涡',
  backMtgPentagon: 'MTG · 五色法球羊皮纸',
  backBananaPrism: 'BananaTCG · 棱镜徽章',
  lblFx: '3D 空间粒子',
  fxStars: '星尘光点',
  fxFeathers: '圣洁飘羽',
  fxEmbers: '烈焰火星',
  fxSparks: '电弧火花',
  fxNone: '无粒子',

  secRelight: '纸质浮雕 & 柔光展台',
  lblPaperThick: '厚纸白边厚度',
  lblPaperGrain: '哑光卡纸肌理',
  lblRelief: '纸边高光棱角',
  lblEtch: '指纹压纹深度',
  lblDepth: '3D 视差景深',
  lblFoil: '闪膜光泽强度',
  lblNormal: '法线雕刻起伏',
  lblMetallic: '金属高光反射',
  lblLight: '主聚光灯亮度',
  lblShadow: '浮雕投影阴影',
  lblKeyLight: '主光色温',
  lblRimLight: '轮廓边缘光',

  secExport: '导出与分享',
  btnExportHtml: '导出浏览器可打开网页 (.html)',
  btnExportGif: '导出 3D 立体动图 (.gif)',
  btnExportGifFlip: '导出 360° 翻转卡背动图 (.gif)',
  btnExportZip: '下载 .tcg3d.zip 便携档案',
  btnCopyEmbed: '复制 <banana-tcg> 网页嵌入代码',

  modalTitle: 'Gemini Nano Banana 3 API 设置 (BYOK)',
  modalDesc: '填写你自己的 API Key，即可在 Antigravity 之外使用 Nano Banana 3 原生分层、2K 超清重制、G-Buffer 3D 感知与 AI 扩画框。密钥仅保存在本地浏览器，绝不写入任何导出文件或日志。',
  lblProvider: '接口提供商',
  optProviderGoogle: 'Google 官方 Gemini API (aistudio.google.com)',
  optProviderRelay: 'OpenAI 兼容中转站 (OpenRouter / 自定义)',
  lblApiKey: 'API 密钥',
  lblRelayUrl: '中转站 Base URL',
  lblImageModel: '生图模型（可选）',
  lblVisionModel: '视觉规划模型',
  chkSessionOnly: '仅本次会话内存保存（不写入浏览器 localStorage）',
  btnClearKey: '清除密钥',
  btnSaveApi: '保存设置',

  mcpDropFront: '拖入卡牌正面 PNG',
  mcpUploadBack: '上传自定义卡背 PNG',
  mcpSelectCard: '请在下方拖入任意 TCG 卡图',
  mcpInit: '正在初始化 BananaTCG 3D...',
  demoTitle: 'BananaTCG 3D 立体卡牌展厅',
  demoSubtitle: '零遮挡原画展示 · 元素立体浮雕与指纹压纹 · 按住拖动 360° 旋转',
  demoCardAMeta: '模式 A · 单次 G-Buffer + 元素浮雕雕刻 + PTCG SAR 指纹压纹',
  demoCardBMeta: '模式 B · 4 层实体厚边立体景深盒 + DTCG SP 24K 烫金浮雕',
  btnCycleCase: '切换卡砖',
  btnCycleFoil: '切换工艺',
  standaloneHint: '按住拖动可 360° 旋转 · 双击重置视角 · 由 BananaTCG 生成',

  stApiCleared: '已从浏览器清除 API 密钥。',
  stApiSaved: 'API 已配置（{provider}，{storage}）。',
  stApiStorageSession: '仅会话内存',
  stApiStorageLocal: '已本地保存',
  stApiNone: '未设置浏览器密钥（若服务端配置了 .env 将自动使用）。',
  stApiNeedKey: '请先填写 Gemini API Key（或中转站密钥）。',
  stLoadedRawGbuffer: '已加载原始 2×2 G-Buffer（{title}），已启用元素浮雕与防撕裂平滑。',
  stLoadedFlat: '已为「{title}」生成 0 密钥本地立体浮雕预览！可在下方上传实体卡背，或点击 Nano Banana 3 升级真 3D。',
  stCustomBackPrefix: '自定义卡背：{name}',
  stCustomBackApplied: '已应用自定义卡背「{name}」— 点击「360° 翻转看卡背」或拖动即可查看！',
  stRevertedBack: '已恢复为内置卡背（{style}）。',
  stSwitchedBack: '已切换默认卡背为 {style}（点击「360° 翻转」即可查看）。',
  stImporting: '正在导入 {name}...',
  stImported: '已成功导入档案「{title}」。',
  stImportErr: '导入失败：{err}',
  stGenDone: '已通过 Nano Banana 3 生成「{title}」（{mode} 模式）！',
  stGenErr: '生成失败：{err}',
  stLoadingCard: '正在加载「{title}」...',
  stLoadedCard: '已加载「{title}」',
  stLoadedExtHint: ' · 已含 AI 扩画背景（可切换卡砖 → 扩画亚克力展示框！）',
  stLoadErr: '卡牌加载失败：{err}',
  stRecordingWebm: '正在录制 4.2 秒 60fps 立体展示 WebM 视频...',
  stSavedWebm: '已保存 60fps WebM 展示视频！',
  stRecordErr: '录制失败：{err}',
  stExportingHtml: '正在将当前卡牌与实时 3D 浮雕参数打包为离线浏览器 HTML...',
  stExportedHtml: '已导出单文件网页「{file}」— 双击即可在任意浏览器离线打开互动！',
  stExportHtmlErr: 'HTML 导出失败：{err}',
  stExportingGif: '正在渲染 3D 立体动图 第 {frame}/{total} 帧...',
  stEncodingGif: '正在优化 GIF89a 调色板...',
  stExportedGif: '已导出 3D 动图「{file}」（{kb} KB）！',
  stExportGifErr: 'GIF 导出失败：{err}',
  stNeedCard: '请先选择或拖入一张 TCG 卡牌后再导出。',
  stNeedVaultZip: '请选择典藏库卡牌（或先用 Nano Banana 3 生成）再导出 .tcg3d.zip。',
  stCopiedEmbed: '已复制 <banana-tcg> 网页嵌入代码到剪贴板！',
  stReadyMcp: '就绪 · {title}（按住拖动可 360° 旋转）',
};

const JA: Record<I18nKey, string> = {
  appTag: 'TCG 3D 工房',
  appSubtitle: 'PTCG SAR・DTCG SP/SEC・OPCG コミパラ対応 — Nano Banana 3 ネイティブ分解・立体レリーフ・鑑定ケース',
  btnApiSettings: 'API キー設定 (BYOK)',
  btnImportZip: '.tcg3d.zip 読込',

  secUpload: '1. カード表面・裏面画像',
  dropFrontTitle: 'カード表面：ドラッグ・クリック・貼付 (Ctrl+V)',
  dropFrontSub: 'PTCG / DTCG / OPCG / OCG の画像（API不要で即座に立体レリーフプレビュー）または 2×2 G-Buffer',
  dropBackTitle: 'カード裏面画像（実物スキャンをアップロード）',
  dropBackSub: 'お手持ちの PTCG / DTCG / OPCG 裏面画像をドロップ、または右パネルで内蔵スタイルを選択 →',
  dropBackClearTitle: 'カスタム裏面を解除',
  lblCardTitle: 'カード名',
  phCardTitle: '例：セラフィム・ナイト (SP-001)',
  lblGenMode: 'Nano Banana 3 生成パイプライン',
  optModePaperRelief: 'モード 1・原画無劣化ペーパーシャドーボックス（2回呼出・推奨）',
  optModeGbuffer: 'モード A・高密度 3D 知覚 2×2 G-Buffer（1回呼出）',
  optModeDiorama: 'モード B・ネイティブ多層 3D シャドーボックス (RGBA)',
  optUpscale: 'Nano Banana 3 ネイティブ 2K 高精細化 (UPSCALE)',
  optExtendedArt: 'AI 拡張アート・アクリル枠を生成 (Extended-Art)',
  optNativeLayers: '1回呼出ネイティブ層分解を優先 (LAYER_DECOMPOSITION)',
  btnGenerateAI: 'Nano Banana 3 で本格 3D カードを生成',
  progressStart: '準備中...',
  progressConnect: 'Nano Banana 3 に接続中...',
  progressDone: '3D TCG カードが完成しました！',
  secVault: 'カード保管庫',
  vaultLoading: 'カードを読み込み中...',
  vaultEmpty: '上の枠に任意の TCG カード画像をドロップして開始！',
  vaultOffline: 'オフラインモード — 上の枠にローカル PNG をドロップしてください。',

  stageSelectPrompt: 'TCG カードを選択またはドロップ',
  btnAwaken: '✦ 2D→3D 覚醒',
  btnFlip: '360° 反転（裏面）',
  btnSpin: 'ターンテーブル',
  btnFloat: '自動フローティング',
  btnGif: '3D GIF 書出し',
  btnRecord: 'WebM 録画',
  btnReset: '視点リセット',
  xrayFinal: '3D ホロ表示',
  xrayAlbedo: '2D 原画',
  xrayClay: 'クレイ立体彫刻',
  xrayDepth: '深度マップ',
  xrayNormal: '法線＋浮き彫り',
  xrayMask: '箔マスク',
  xraySheet: '2×2 シート',
  xrayExploded: '分解レイヤー',
  statusDefault: 'ドラッグで 360° 回転・ダブルクリックでリセット・要素別立体レリーフ有効',

  secCraft: 'TCG ホロ加工 & コレクターケース',
  lblFoilMode: '紙質レリーフ & TCG 加工',
  foilPaperRelief: '350gsm 立体ペーパーレリーフ（原画無劣化・既定）',
  foilPaperGold: 'ペーパーレリーフ＋控えめ 24K 箔押し',
  foilSarEtch: 'PTCG SAR / SIR — 等高線レリーフ加工',
  foilDtcgSp: 'DTCG パラレル / SP — 24K 箔押し＆斜め加工',
  foilOpcgManga: 'OPCG コミパラ / SP — 黒線保持・放射レリーフ',
  foilCosmos: 'クラシック・コスモホロ＆渦巻き',
  foilGold: 'UR エッチングゴールド（シークレット）',
  foilPrism: 'プリズムレインボー回折',
  foilPbr: '純物理 PBR スタジオ照明（ホロなし）',
  lblSlab: 'ディスプレイケース',
  slabNone: '素カード（アート全面表示・既定）',
  slabOnetouch: 'マグネットローダー（文字なし）',
  slabExtended: '拡張アートアクリルフレーム（AI拡張背景）',
  slabArs: 'ARS 鑑定ケース風（下部金属プレート）',
  slabBgs: 'BGS ブラックラベル風（漆黒＆金箔）',
  slabPsa: 'PSA クラシック鑑定ケース風',
  lblGrade: 'グレード',
  lblArchiveLabel: 'アーカイブ表記',
  lblBackStyle: '既定のカード裏面',
  backDtcgMain: 'DTCG・デジタルブルー',
  backDtcgEgg: 'DTCG・パールデジタマ',
  backPtcgJp: 'PTCG 日本版・藍バブル',
  backPtcgEn: 'PTCG 海外版・ロイヤル渦',
  backOpcgNautical: 'OPCG・航海舵輪',
  backYgoVortex: 'OCG・ブロンズ渦巻き',
  backMtgPentagon: 'MTG・5色オーブ羊皮紙',
  backBananaPrism: 'BananaTCG・プリズム紋章',
  lblFx: '3D パーティクル',
  fxStars: '星屑',
  fxFeathers: '舞う羽根',
  fxEmbers: '火の粉',
  fxSparks: '電撃スパーク',
  fxNone: 'なし',

  secRelight: '紙質レリーフ & 照明調整',
  lblPaperThick: '厚紙の白断面厚み',
  lblPaperGrain: 'マット紙肌テクスチャ',
  lblRelief: 'カットエッジ光沢',
  lblEtch: 'レリーフ指紋加工',
  lblDepth: '3D パララックス深度',
  lblFoil: 'ホロ光沢強度',
  lblNormal: '法線スカルプト強度',
  lblMetallic: 'メタリック鏡面反射',
  lblLight: 'スポットライト光量',
  lblShadow: '浮き彫り影の濃さ',
  lblKeyLight: 'キーライト色',
  lblRimLight: 'リムライト色',

  secExport: '書き出し & シェア',
  btnExportHtml: 'ブラウザ用単一 HTML 書出し (.html)',
  btnExportGif: '3D アニメーション GIF 書出し (.gif)',
  btnExportGifFlip: '360° 反転アニメーション GIF (.gif)',
  btnExportZip: '.tcg3d.zip アーカイブ保存',
  btnCopyEmbed: '<banana-tcg> 埋込コードをコピー',

  modalTitle: 'Gemini Nano Banana 3 API 設定 (BYOK)',
  modalDesc: 'ご自身の API キーを入力すると、Antigravity 外部でも Nano Banana 3 のネイティブ層分解・2K超解像・G-Buffer 3D化・拡張アート生成を実行できます。キーはブラウザ内のみに保持され、書き出しファイルやログには一切出力されません。',
  lblProvider: 'プロバイダー',
  optProviderGoogle: 'Google 公式 Gemini API (aistudio.google.com)',
  optProviderRelay: 'OpenAI 互換リレー (OpenRouter / カスタム)',
  lblApiKey: 'API キー',
  lblRelayUrl: 'リレー Base URL',
  lblImageModel: '画像生成モデル（任意）',
  lblVisionModel: 'ビジョン解析モデル',
  chkSessionOnly: 'このセッションのみ保持（localStorage に保存しない）',
  btnClearKey: 'キーを削除',
  btnSaveApi: '設定を保存',

  mcpDropFront: 'カード表面 PNG をドロップ',
  mcpUploadBack: 'カスタム裏面 PNG を選択',
  mcpSelectCard: '下に任意の TCG カード PNG をドロップ',
  mcpInit: 'BananaTCG 3D を初期化中...',
  demoTitle: 'BananaTCG 3D ショーケース',
  demoSubtitle: 'アート全面表示・要素別立体レリーフ＆指紋加工・ドラッグで 360° 回転',
  demoCardAMeta: 'モード A・1ショット G-Buffer＋要素別立体レリーフ＋PTCG SAR 加工',
  demoCardBMeta: 'モード B・4層立体厚縁シャドーボックス＋DTCG SP 24K 箔押し',
  btnCycleCase: 'ケース切替',
  btnCycleFoil: 'ホロ加工切替',
  standaloneHint: 'ドラッグで 360° 回転・ダブルクリックでリセット・BananaTCG で作成',

  stApiCleared: 'ブラウザから API キーを削除しました。',
  stApiSaved: 'API を設定しました（{provider}・{storage}）。',
  stApiStorageSession: 'セッションメモリのみ',
  stApiStorageLocal: 'ローカル保存',
  stApiNone: 'ブラウザの API キーは未設定です（サーバー側 .env があれば使用します）。',
  stApiNeedKey: '先に Gemini API キー（またはリレーキー）を入力してください。',
  stLoadedRawGbuffer: '2×2 G-Buffer（{title}）を読み込みました（立体レリーフ＆アンチティア適用）。',
  stLoadedFlat: '「{title}」の API 不要 3D エンボスプレビューを表示中！裏面を追加するか Nano Banana 3 で本格 3D 化できます。',
  stCustomBackPrefix: 'カスタム裏面：{name}',
  stCustomBackApplied: 'カスタム裏面「{name}」を適用しました —「360° 反転」で確認できます！',
  stRevertedBack: '既定の裏面スタイル（{style}）に戻しました。',
  stSwitchedBack: '既定の裏面を {style} に変更しました（360° 反転で確認）。',
  stImporting: '{name} をインポート中...',
  stImported: 'アーカイブ「{title}」をインポートしました。',
  stImportErr: 'インポート失敗：{err}',
  stGenDone: 'Nano Banana 3 で「{title}」（{mode}）を生成しました！',
  stGenErr: '生成エラー：{err}',
  stLoadingCard: '「{title}」を読み込み中...',
  stLoadedCard: '「{title}」を読み込みました',
  stLoadedExtHint: '・AI 拡張アート搭載（ケース → 拡張アートフレームをお試しください！）',
  stLoadErr: '読み込みエラー：{err}',
  stRecordingWebm: '4.2 秒 60fps 3D ショーケース WebM を録画中...',
  stSavedWebm: '60fps WebM 動画を保存しました！',
  stRecordErr: '録画エラー：{err}',
  stExportingHtml: '現在の 3D レリーフ設定を埋め込んだスタンドアロン HTML を作成中...',
  stExportedHtml: '単一ファイル HTML「{file}」を書き出しました — ブラウザでそのまま開けます！',
  stExportHtmlErr: 'HTML 書出し失敗：{err}',
  stExportingGif: '3D GIF をレンダリング中 {frame}/{total} フレーム...',
  stEncodingGif: 'GIF89a カラーパレットを最適化中...',
  stExportedGif: '3D アニメーション GIF「{file}」（{kb} KB）を書き出しました！',
  stExportGifErr: 'GIF 書出し失敗：{err}',
  stNeedCard: '書き出す前に TCG カードを選択またはドロップしてください。',
  stNeedVaultZip: '.tcg3d.zip の書き出しには保管庫カード（または生成済みカード）を選択してください。',
  stCopiedEmbed: '<banana-tcg> 埋込スニペットをクリップボードにコピーしました！',
  stReadyMcp: '準備完了・{title}（ドラッグで 360° 回転）',
};

export const TRANSLATIONS: Record<Locale, Record<I18nKey, string>> = {
  en: EN,
  zh: ZH,
  ja: JA,
};

export function detectInitialLocale(): Locale {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
      if (saved === 'zh' || saved === 'ja' || saved === 'en') return saved;
    }
  } catch {
    // ignore storage errors
  }
  const lang = (typeof navigator !== 'undefined' ? navigator.language || '' : '').toLowerCase();
  if (lang.startsWith('zh')) return 'zh';
  if (lang.startsWith('ja')) return 'ja';
  return 'en';
}

export function saveLocale(locale: Locale): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    }
  } catch {
    // ignore
  }
}

export function t(locale: Locale, key: I18nKey, vars?: Record<string, string | number>): string {
  const dict = TRANSLATIONS[locale] || TRANSLATIONS.en;
  let text = dict[key] ?? TRANSLATIONS.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return text;
}

export function applyI18nToDom(root: ParentNode, locale: Locale): void {
  if (typeof document !== 'undefined' && root === document) {
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : locale;
  }
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n as I18nKey | undefined;
    if (key && key in TRANSLATIONS.en) {
      el.textContent = t(locale, key);
    }
  });
  root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-i18n-placeholder]').forEach((el) => {
    const key = el.dataset.i18nPlaceholder as I18nKey | undefined;
    if (key && key in TRANSLATIONS.en) {
      el.placeholder = t(locale, key);
    }
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((el) => {
    const key = el.dataset.i18nTitle as I18nKey | undefined;
    if (key && key in TRANSLATIONS.en) {
      el.title = t(locale, key);
    }
  });
}
