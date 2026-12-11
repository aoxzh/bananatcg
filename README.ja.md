<div align="center">

<p>
  <a href="./README.md">English</a> · <a href="./README.zh-CN.md">简体中文</a> · <strong>日本語</strong>
</p>

<img src="./assets/logo.svg" width="96" alt="BananaTCG ロゴ — 3D ペーパーレリーフ・シャドーボックス TCG ビューアー" />

# BananaTCG

**あらゆる平面トレーディングカード（TCG）を、インタラクティブな 3D ペーパーレリーフ・シャドーボックス立体カードへ変換**

*ロスレス AI ペーパーカット階層化（Gemini Nano Banana 3） · 依存ゼロ WebGL 1.0 · Antigravity プラグイン（Skill + 3D MCP App） · スタンドアロン BYOK Web Studio & CLI · 単一オフライン HTML & 3D GIF 書き出し*

[![ライブデモ](https://img.shields.io/badge/%E3%83%A9%E3%82%A4%E3%83%96%E3%83%87%E3%83%A2-API%E3%82%AD%E3%83%BC%E4%B8%8D%E8%A6%81_Pages-10b981?logo=githubpages&logoColor=white)](https://aoxzh.github.io/bananatcg/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)](./tsconfig.json)
[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A520-22c55e?logo=node.js&logoColor=white)](https://nodejs.org/)
[![WebGL](https://img.shields.io/badge/Viewer-Zero--Dep_WebGL_1.0-38bdf8)](./src/viewer/banana-tcg.ts)
[![Gemini](https://img.shields.io/badge/AI-Gemini_Nano_Banana_3-facc15?logo=googlegemini&logoColor=black)](https://aistudio.google.com/docs/models/gemini-nano-banana-3)
[![i18n](https://img.shields.io/badge/UI-EN_%7C_%E4%B8%AD%E6%96%87_%7C_%E6%97%A5%E6%9C%AC%E8%AA%9E-f59e0b)](./src/i18n/translations.ts)
[![Follow @aoxzh](https://img.shields.io/badge/X-Follow_%40aoxzh-000000?logo=x&logoColor=white)](https://x.com/aoxzh)
[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-a78bfa.svg)](./LICENSE)

</div>

---

## 概要（TL;DR）

> **BananaTCG** は、**ポケモンカード（PTCG）、デジモンカード（DTCG）、ワンピースカード（OPCG）、遊戯王（OCG）、マジック：ザ・ギャザリング（MTG）、ロルカナ、ヴァイスシュヴァルツ、オリジナル同人カード**などの平面 2D トレカ画像を、ブラウザ上で 360° 鑑賞できる **立体シャドーボックス（3D ペーパーレリーフ）** へと変換する、Strict TypeScript 製オープンソースエンジン兼 **Antigravity プラグイン** です。画像全体を AI で描き直すフィルターや深度マップ変形によるテキスト崩れを避けるため、**Google Gemini Nano Banana 3（`gemini-nano-banana-3`）**（`v1beta` `thinking_level: "high"`、ハードマスク精密背景補完、`2K`/`4K`/`8K` ダイレクト `upscale`、`svg_layering`）と **Gemini 4 Hydrogen（`gemini-4-hydrogen`）** ビジョン解析を組み合わせ、**元のカードピクセルを 100% 無劣化のまま切り抜き**。350gsm マット紙の断面厚み・柔らかな層間シャドウ・カスタム実物カード裏面の自動余白トリミング＆360°反転・ワンクリックの **オフライン単一 `.html`** および **3D アニメーション `.gif`** 書き出しを実現します。
>
> **最高品質のための推奨モデル**：輪郭切り抜き精度・ハードマスクによる背景無劣化補完・`2K`/`4K`/`8K` 高精細化を最大限に引き出すため、**Google Gemini Nano Banana 3（`gemini-nano-banana-3`）** の利用を強く推奨します（Antigravity プラグイン経由の追加キー不要実行、または公式 Gemini API BYOK に対応）。

---

## オンライン無料体験デモ（GitHub Pages・API キー不要）

> **▶ [BananaTCG 3D ライブデモを開く（インストール・API キー一切不要）](https://aoxzh.github.io/bananatcg/)**
>
> **100% 純フロントエンド動作・バックエンドなし・プライバシー＆キー完全保護**：GitHub Pages デモは静的クライアントサイド WebGL アプリとして完全にブラウザ内メモリのみで動作します。**バックエンドサーバー・アクセス解析・画像アップロードは一切なく、API キーや個人画像を記録・保存・送信することは決してありません。** 内蔵 3D デモの鑑賞や手元カード画像の即席 3D プレビュー、オフライン `.html` / 3D `.gif` 書き出しを安心して体験できます。

---

## 30 秒プロモーション動画 ＆ スクリーンショット

<div align="center">

<a href="./assets/showcase/BananaTCG_Launch_Promo_30s.mp4">
  <img src="./assets/showcase/promo-preview.gif" width="820" alt="BananaTCG 30秒プロモ動画プレビュー — 3D ペーパーレリーフ・シャドーボックス TCG" />
</a>

<p>
  <strong>▶ <a href="./assets/showcase/BananaTCG_Launch_Promo_30s.mp4">音声付きフル 30 秒 HD プロモ動画を視聴 / ダウンロード（1280×720 MP4）</a></strong>
  &nbsp;·&nbsp;
  <strong><a href="https://aoxzh.github.io/bananatcg/">API キー不要ライブデモを試す ↗</a></strong>
</p>

</div>

| 350gsm ペーパーレリーフ立体カード | ロスレス AI 4 層展開構造（`L0`–`L3`） |
| :---: | :---: |
| ![3D ペーパーレリーフ](./assets/showcase/hero-paper-relief.png) | ![4層シャドーボックス展開図](./assets/showcase/exploded-4-layer-stack.png) |
| **英・中・日 3 言語 Web Studio** | **白余白自動トリミング実物裏面＆360° 反転** |
| ![BananaTCG Web Studio UI](./assets/showcase/studio-workbench.png) | ![カスタムカード裏面 360° 反転](./assets/showcase/card-back-360-flip.png) |

<p align="center">
  <img src="./assets/showcase/four-card-showcase.png" width="820" alt="4枚同時 3D シンクロショーケースとワンクリック HTML / GIF 書き出し" />
</p>

---

## なぜ BananaTCG か？技術アプローチ比較

通常のキャラクターイラストとは異なり、実物の **TCG トレーディングカード** には高密度な効果テキスト、DP/HP・コストバッジ、メタリック枠、複数キャラの重なり、枠飛び出し構図が密集しています。BananaTCG はトレカ本来の印刷品質と可読性を守るために設計されています：

| 評価項目 | 通常の 2D スキャン | 2.5D 深度マップ変形 | 画像全体 AI 再描画フィルター | **BananaTCG ペーパーレリーフ（標準）** |
| :--- | :---: | :---: | :---: | :---: |
| **原画タッチ・表情の忠実度** | 100% | 境界付近で歪み・引き伸ばし発生 | 顔立ちや線画が変化しやすい | **元カードのピクセルを 100% そのまま保持** |
| **カード効果テキスト・数値バッジ** | 鮮明 | 傾きが大きいと歪み・破綻 | 文字化けや潰れが発生しやすい | **前面フレームを `z = 0` に固定 — 常に鮮明・見切れゼロ** |
| **シャドーボックス立体感** | なし | ゴム状の連続的な隆起表現 | 平面上の擬似陰影 | **4 層の 350gsm 断裁マット紙エッジ + 柔らかな層間ドロップシャドウ** |
| **実物カード裏面＆360° 反転** | 片面のみ | 多くは表面のみ | 片面のみ | **白余白の自動トリミング対応 + 8 種の内蔵裏面 + 360° 反転** |
| **オフライン共有・書き出し** | 静止画 | 専用サーバーが必要 | 静止画 | **単一オフライン `.html`、純 TS 3D `.gif`、`.tcg3d.zip`** |
| **ブラウザ実行時の依存関係** | — | Three.js 等の重量バンドル | — | **依存関係ゼロの `<banana-tcg>` WebGL 1.0 Web Component** |

---

## アーキテクチャ：ロスレス AI ペーパーカット・シャドーボックス構造

```mermaid
flowchart LR
    A["元の平面 TCG カード PNG"] --> B["Gemini Nano Banana 3\n4色ピクセル同期カットマスク"]
    A --> C["Gemini Nano Banana 3\n奥行き背景インペイント (L0)"]
    A --> D["オリジナルピクセル無劣化スライサー\n(Node.js + Sharp)"]
    B --> D
    C --> E["前面固定 4 層シャドーボックス\nL0 背景 · L1 中景 · L2 主役 · L3 前面枠・文字"]
    D --> E
    F["カスタム実物カード裏面\n(白枠・余白を自動トリミング)"] --> G["依存ゼロ WebGL 1.0\n<banana-tcg> エンジン"]
    E --> G
    G --> H["対話型 Web Studio &\nAntigravity サイドパネル"]
    G --> I["ワンクリック書き出し\n.HTML · 3D .GIF · WebM · .tcg3d.zip"]
```

### 3 つの 3D レンダリングエンジン ＆ Nano Banana 3（`v1beta`）フル活用
1. **モード 1 · ロスレス・ペーパーカット・シャドーボックス（`paper-relief`・デフォルト）**：Nano Banana 3（`thinking_level: "high"`・ロスレス `image/png`）で 4 色カットマスクを生成し、同一解像度の二値遮蔽マスクへ変換したうえで **Nano Banana 3 `v1beta` ハードマスク精密編集**（`ImageContent.annotations` `base_image` + `mask`）を実行。前景に隠れた領域のみを補完し、見えている背景ピクセルは 100% 無改変で保持します。Node.js が **100% 原画ピクセル** を 4 層へスライスし、10 スライスの 350gsm アイボリー紙断面（`paperThick`）、9 タップの柔らかな層間シャドウ、コットン紙グレイン、任意の **24K 箔押しアクセント（`paper-gold`）** を描画します。
2. **モード A · 1-Shot G-Buffer POM（`gbuffer`）**：`thinking_level: "high"` で 2×2 整合高密度視覚マップ（`Albedo` + `Depth` + `OpenGL Normal` + `Subject/Foil Mask`）を抽出し、**TCG テキスト平面固定**、Edge-NCC 自動位置合わせ、`--albedo` 無劣化合成に対応。
3. **モード B · マルチレイヤー・ジオラマ（`diorama`）**：Nano Banana 3 ネイティブの **1 回呼出フルキャンバス層分解**（`background: "auto"`・`mime_type: "image/png"`・`thinking_level: "high"`、不透明 L0＋透明 RGBA 前景層）により、リアルタイム透視視差と **分解展開 X 線インスペクター** を提供。
4. **ネイティブ `2K`/`4K`/`8K` 超解像・`svg_layering`・Gemini 4 Hydrogen 解析**：画像単体入力のネイティブ超解像（`task: "upscale"`）、編集可能な階層 `<svg>` 出力（`task: "svg_layering"`）、`previous_interaction_id` によるマルチターン微調整、最新 **`gemini-4-hydrogen`** による自動カード構成解析を搭載。もちろん **API キー不要のローカル即時プレビュー** も可能です。

### コレクター向け仕上げ・カスタム裏面・サーバー不要エクスポート
- **紙質感と多彩な TCG 加工**：標準の 350gsm ペーパーレリーフ（`paper-relief`）および 24K 箔押しアクセント（`paper-gold`）に加え、抑制の効いたコレクター向け加工（`sar-etch`、`dtcg-sp`、`opcg-manga`、`cosmos`、`gold`、`prism`、`pbr`）も選択可能。
- **実物カード裏面のアップロード（自動白余白トリミング）**：手元の PTCG / DTCG / OPCG / OCG カード裏面スキャン画像をアップロードすると、外周の白い余白を自動で綺麗にトリミング。著作権フリーのオリジナル内蔵裏面 8 種も備え、**360° の実物回転・裏面鑑賞**に対応します。
- **6 種類のディスプレイケース（標準は枠なしの素体カード `none`）**：`none`（素の紙断面カード）、`onetouch`（マグネットローダー）、`extended`（Nano Banana 3 による実拡張アートフレーム）、`ars`（下部メタルプレート鑑定ケース風）、`bgs-black`、`psa`。
- **ワンクリック・サーバー不要書き出し**：
  - **単一ファイル・オフライン `.html`**：すべてのレイヤーと WebGL ビューアーを 1 ファイルへ内包。ブラウザでダブルクリックするだけで完全オフライン動作。
  - **真 3D アニメーション `.gif`**：純 TypeScript 製 `gifenc` により FFmpeg 不要でブラウザ直生成。**3D チルト鑑賞** と **360° 表裏フリップ** の両モードに対応。
  - **60fps `.webm` 動画** ＆ **ポータブルアーカイブ `.tcg3d.zip`**。
- **英 / 中 / 日 3 言語 UI**：Web Studio とビューアー内でワンクリック切り替え可能。

---

## クイックスタート：2 つの導入方法

### 方法 1：Antigravity プラグインとして利用（追加 API キー不要）

Antigravity のプラグインディレクトリへ導入すると、内蔵 Nano Banana 3（`image-generator`）を活用する **`bananatcg` Agent Skill** と、Antigravity サイドパネル内にライブ 3D カードを表示する **BananaTCG 3D MCP App** の両方が有効になります：

**Windows (PowerShell):**
```powershell
git clone https://github.com/aoxzh/bananatcg.git "$env:USERPROFILE\.gemini\config\plugins\bananatcg"
cd "$env:USERPROFILE\.gemini\config\plugins\bananatcg"
npm install
npm run build
```

**macOS / Linux:**
```bash
git clone https://github.com/aoxzh/bananatcg.git ~/.gemini/config/plugins/bananatcg
cd ~/.gemini/config/plugins/bananatcg
npm install
npm run build
```

あとは Antigravity のチャットに TCG カード画像をドロップして指示するだけです：
> *「bananatcg を使って、この TCG カードを 3D ペーパーレリーフのシャドーボックスにして」*

エージェントが内蔵 `image-generator`（同時実行 ≤3 制限）で 4 色カットマスクと背景補完を生成し、Node.js で原画ピクセルを無劣化スライスしたうえで、**BananaTCG 3D** サイドパネルに立体カードを表示します。

---

### 方法 2：Antigravity なしでスタンドアロン実行（BYOK Web Studio & CLI）

Antigravity をお持ちでない場合でも、ご自身の **Google Gemini API キー**（`aistudio.google.com`）または **OpenAI 互換リレー**（OpenRouter 等）を使ってローカル実行できます。デモ鑑賞や即席プレビューは **API キー不要** です：

```bash
git clone https://github.com/aoxzh/bananatcg.git
cd bananatcg
npm install
npm run build
cp .env.example .env   # 任意：GEMINI_API_KEY を設定、または Web UI 上で入力
npm run studio
```

ブラウザで **`http://127.0.0.1:4390`** を開くと **BananaTCG 3D Studio** が起動します：
1. **API キー不要**で、内蔵の 100% オリジナルデモ 3D カードをすぐに操作できます。
2. 任意の TCG カード PNG をドラッグ＆ドロップまたは `Ctrl+V` 貼り付けでローカル 3D プレビュー。
3. **API Key (BYOK)** から Gemini または OpenAI 互換キーを設定（標準は**セッション限定メモリ保持**でディスクへ保存されません）。
4. カスタムカード裏面（自動白余白トリミング）を読み込み、紙断面厚・視差深度・層間シャドウ・24K 箔押しを調整して **`.html`**、**3D `.gif`**、**`.webm`**、**`.tcg3d.zip`** へ書き出せます。

#### スタンドアロン CLI コマンド例
```bash
# 標準モード：ロスレス 4 層ペーパーレリーフ + v1beta ハードマスク精密背景補完 + カスタム裏面
npx bananatcg render ./my-card.png --mode paper-relief --thinking high --image-size 2K --back-image ./my-back.png --title "My Card"

# 生成済みの Nano Banana 3 マスク＆背景をローカル処理し、オフライン HTML を書き出し
npx bananatcg process-paper-relief --input ./my-card.png --mask ./mask.png --bg ./bg.png --back-image ./my-back.png --out ./tasks/my-card --export-html

# モード A：1-Shot G-Buffer PBR カード（ネイティブ 2K アップスケール＋拡張アート枠対応）
npx bananatcg render ./my-card.png --mode gbuffer --upscale --extended-art --foil dtcg-sp

# モード B：マルチレイヤー・ジオラマ（Nano Banana 3 1回呼出フルキャンバス層分解）
npx bananatcg render ./my-card.png --mode diorama --thinking high --foil sar-etch

# 単体での Nano Banana 3 ネイティブ 2K/4K/8K 超解像・編集可能 SVG 階層化・拡張アート外描き
npx bananatcg upscale ./lowres-scan.png --size 2K
npx bananatcg svg-layers ./my-card.png --size 2K --out ./my-card-layers.svg
npx bananatcg extended-art ./my-card.png --out ./extended_art.png

# 単一オフライン HTML またはポータブル .tcg3d.zip 書き出し
npx bananatcg export-html ./tasks/my-card --out ./my-card-3d.html
npx bananatcg pack ./tasks/my-card --out ./my-card.tcg3d.zip
```

---

## 任意の Web ページへ `<banana-tcg>` を埋め込む（依存ゼロ）

ビルド済みの単一ファイル（`dist/viewer/banana-tcg.js`、ソース：[`src/viewer/banana-tcg.ts`](./src/viewer/banana-tcg.ts)）を読み込むだけで動作します。Three.js や React、ランタイムバンドラーは不要です：

```html
<script type="module" src="./dist/viewer/banana-tcg.js"></script>

<banana-tcg
  manifest="./demos/celestia-blossom/card.manifest.json"
  foil-mode="paper-relief"
  paper-thick="1.35"
  paper-grain="0.30"
  slab="none"
  back-style="obsidian-gold"
  gyro
  style="width: 360px;"
></banana-tcg>
```

---

## 技術仕様

| 項目 | 仕様 |
| :--- | :--- |
| **開発言語** | Strict TypeScript（`tsc --noEmit`、ESM、Node.js `>=20`） |
| **描画エンジン** | 依存関係ゼロの WebGL 1.0 カスタム要素（`<banana-tcg>`） |
| **標準 3D パイプライン** | 前面固定 4 層ペーパーカット・シャドーボックス（`L0`–`L3`、10 スライス 350gsm 紙断面、9 タップ柔和シャドウ） |
| **AI モデル連携** | **Gemini Nano Banana 3（`gemini-nano-banana-3`・推奨）**（`v1beta` `thinking_level`・ハードマスク `image_metadata`・`2K`/`4K`/`8K` `upscale`・`svg_layering`・`previous_interaction_id`）＋ **Gemini 4 Hydrogen（`gemini-4-hydrogen`）** ビジョン解析 |
| **対応書き出し形式** | 単一オフライン `.html`、純 TS 3D `.gif`（`gifenc`：鑑賞＆360°反転）、60fps `.webm`、`.tcg3d.zip` |
| **多言語 UI** | English (`en`)、简体中文 (`zh`)、日本語 (`ja`) |
| **ライセンス** | GNU AGPL-3.0 |

---

## よくある質問（FAQ）

### なぜ BananaTCG はカード原画や細かい効果テキストが滲まず鮮明なのですか？
標準の `paper-relief` パイプラインでは、キャラクターやテキストそのものを AI に描き直させません。Nano Banana 3 はピクセル同期の 4 色カットマスクと遮蔽された背景の補完だけを担当し、Node.js が **元のカード画像から 100% 無劣化でピクセルを切り抜き**、外枠とテキスト層（`L3`）を `z = 0` に固定します。そのため、大きく傾けても文字や数値バッジが一切歪まず鮮明なまま保たれます。

### どのトレーディングカードゲーム（TCG）に対応していますか？
**デジモンカードゲーム（DTCG）、ポケモンカード（PTCG）、ワンピースカードゲーム（OPCG）、遊戯王 OCG/TCG、Magic: The Gathering（MTG）、ディズニー・ロルカナ、ヴァイスシュヴァルツ** など、あらゆる標準・カスタム TCG カード画像に対応します。

### Antigravity や有料 API キーがなくても試せますか？
はい。`npm run studio` を実行するだけで、**API キーなし**で内蔵のオリジナル MIT 3D デモカードやローカル画像の即席 3D プレビューを体験できます。本格的な 4 層 AI シャドーボックス生成には、**Antigravity プラグイン**（追加キー不要）または **ご自身の Gemini / OpenAI 互換 API キー（BYOK）** をご利用ください。

### 360° 回転時に実物のカード裏面を表示できますか？
はい。Web Studio から裏面画像をアップロードするか CLI で `--back-image` を指定すると、スキャン画像周辺の白い余白を自動トリミングして裏面にぴったり貼り付けます。リアルタイム 360° 反転や書き出した 360° `.gif` / `.html` でもそのまま表示されます。

### 書き出した 3D カードは専用ソフトなしで閲覧できますか？
はい。**単一 `.html`** は WebGL エンジンとレイヤー画像を丸ごと内包しているため、受け取った相手は Chrome / Safari / Edge / Firefox でダブルクリックするだけでオフライン鑑賞できます。**3D `.gif`** も FFmpeg 不要で生成でき、X（旧 Twitter）、Discord、GitHub README 等へそのまま投稿可能です。

### この GitHub リポジトリに著作物の実物トレカ画像は含まれていますか？
いいえ。[`demos/`](./demos/) 内のデモカードおよび内蔵カード裏面はすべて 100% オリジナル素材です。個人のカードコレクションは `.gitignore` で永久除外されている `local-samples/` に保管でき、`npm run check:privacy` で公開前の自動検査を行えます。

---

## プライバシー・セキュリティ・著作権衛生

- **ローカル絶対パス不使用**：`mcp_config.json` は `${PLUGIN_ROOT}` と `${PLUGIN_DATA}` のみを使用します。
- **API キー分離**：エラーログからキーを自動マスクし、書き出し `.html` / `.tcg3d.zip` には一切保存しません。Web Studio では標準で**セッション限定メモリ保持**となります。
- **公開前自動チェック**：コミットやプッシュ前に `npm run check:privacy` を実行し、ローカルパス・API シークレット・`.env`・私用サンプル（`local-samples/`）の混入を自動防止します。

---

## プロジェクト構成

```text
bananatcg/
├── plugin.json                     # Antigravity プラグインマニフェスト
├── mcp_config.json                 # Antigravity MCP App 設定 (${PLUGIN_ROOT})
├── tsconfig.json                   # Strict TypeScript 設定
├── assets/logo.svg                 # プラグインベクターロゴ
├── skills/bananatcg/               # Antigravity Agent Skill & TCG プロンプト資料
├── src/
│   ├── core/                       # 型定義、TCG プロンプト、Nano Banana 3 クライアント、各種3Dプロセッサ＆エクスポーター
│   ├── viewer/                     # 依存ゼロ WebGL <banana-tcg>、GLSL シェーダー、gifenc 3D GIF & HTML 書き出し
│   ├── i18n/                       # 英・中・日 3 言語翻訳
│   ├── mcp-server/                 # Antigravity MCP App サーバー & サイドパネル UI
│   ├── server/                     # Pure Node HTTP + SSE Web Studio バックエンド
│   ├── studio/                     # スタンドアロン BYOK Web Studio UI
│   └── cli/                        # スタンドアロン CLI エントリポイント
├── demos/                          # 100% オリジナル内蔵デモカード
├── scripts/
│   ├── build.mjs                   # esbuild 統合ビルドスクリプト
│   └── check-privacy.mjs           # 公開前プライバシー＆機密自動スキャナー
└── tests/core.test.ts              # Strict TypeScript ユニットテスト
```

---

## 作者フォロー ＆ 最新情報

**[@aoxzh](https://x.com/aoxzh)** が開発・公開しています。BananaTCG が気に入ったらぜひリポジトリに ⭐ Star を付けて、X（旧 Twitter）もフォローしてください！AI × クリエイティブ開発、Antigravity プラグイン、3D トレカ表現の最新アップデートを発信しています：

[![X で @aoxzh をフォロー](https://img.shields.io/badge/Follow_%40aoxzh_on_X-000000?style=for-the-badge&logo=x&logoColor=white)](https://x.com/aoxzh)

---

## インスピレーションと謝辞

BananaTCG は以下の 3 つの素晴らしい MIT オープンソースプロジェクトの知見を統合・発展させています：
- [`BlacksoilShi/banana-relight-card`](https://github.com/BlacksoilShi/banana-relight-card) — 単一画像 2×2 G-Buffer プロンプト、Edge-NCC 位置合わせ、依存ゼロ WebGL POM リライティング
- [`maobao-ai/banana3-25d-parallax`](https://github.com/maobao-ai/banana3-25d-parallax) — Nano Banana 3 ネイティブ 4 チャンネル RGBA マルチレイヤー分解および安全な並列実行ワークフロー
- [`haskaomni/koma-rig`](https://github.com/haskaomni/koma-rig) — マルチプロバイダー BYOK Gemini / OpenAI 互換リレーおよびスタジオ UX
- プロモ動画 BGM：Arulo - *"Cat Walk"*（[Mixkit Free Stock Music](https://mixkit.co/free-stock-music/) ロイヤリティフリー音源）

## ライセンス

GNU AGPL-3.0 — 詳細は [`LICENSE`](./LICENSE) をご覧ください。
