<div align="center">

<p>
  <a href="./README.md">English</a> · <strong>简体中文</strong> · <a href="./README.ja.md">日本語</a>
</p>

<img src="./assets/logo.svg" width="96" alt="BananaTCG Logo — 3D 纸质浮雕 TCG 立体卡牌引擎" />

# BananaTCG

**将任意平面 TCG 集换式卡牌一键转化为可交互 3D 纸质浮雕立体卡（Shadowbox）与收藏级展示器**

*无损 AI 纸雕分层（Gemini Nano Banana 3） · 零依赖 WebGL 1.0 · Antigravity 插件（Skill + 侧边栏 3D MCP App） · 独立 BYOK Web Studio & CLI · 单文件离线 HTML & 3D GIF 导出*

[![在线体验](https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E4%BD%93%E9%AA%8C-%E9%9B%B6Key%E7%BA%AF%E5%89%8D%E7%AB%AF_Demo-10b981?logo=githubpages&logoColor=white)](https://aoxzh.github.io/bananatcg/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)](./tsconfig.json)
[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A520-22c55e?logo=node.js&logoColor=white)](https://nodejs.org/)
[![WebGL](https://img.shields.io/badge/Viewer-Zero--Dep_WebGL_1.0-38bdf8)](./src/viewer/banana-tcg.ts)
[![Gemini](https://img.shields.io/badge/AI-Gemini_Nano_Banana_3-facc15?logo=googlegemini&logoColor=black)](https://aistudio.google.com/docs/models/gemini-nano-banana-3)
[![i18n](https://img.shields.io/badge/UI-EN_%7C_%E4%B8%AD%E6%96%87_%7C_%E6%97%A5%E6%9C%AC%E8%AA%9E-f59e0b)](./src/i18n/translations.ts)
[![Follow @aoxzh](https://img.shields.io/badge/X-Follow_%40aoxzh-000000?logo=x&logoColor=white)](https://x.com/aoxzh)
[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-a78bfa.svg)](./LICENSE)

</div>

---

## 核心简介（TL;DR）

> **BananaTCG** 是一款开源、严格 TypeScript 编写的 **3D TCG 立体卡牌渲染引擎与 Antigravity 插件**，可将任意平面集换式卡牌图片——涵盖 **宝可梦 PTCG、数码宝贝 DTCG、海贼王 OPCG、游戏王 OCG、万智牌 MTG、Lorcana、黑白双翼 Weiss Schwarz 及原创同人卡**——转化为浏览器内可 360° 交互把玩的 **3D 纸质浮雕立体卡（Shadowbox）**。区别于直接重绘画面或深度拉伸滤镜容易导致文字模糊与人物失真的做法，BananaTCG 深度结合 **Google Gemini Nano Banana 3（`gemini-nano-banana-3`）**（完整接入 `v1beta` `thinking_level: "high"`、硬遮罩精准背景补全、原生 `2K`/`4K`/`8K` 无损超分与 `svg_layering`）以及 **Gemini 4 Hydrogen（`gemini-4-hydrogen`）** 视觉规划，直接裁切 **100% 原始卡面像素**，呈现 350gsm 哑光切纸白边、层间柔和纸影、自定义真实卡背 360° 翻转，以及一键导出 **单文件离线 `.html`** 和 **真 3D 动图 `.gif`**。
>
> **最佳画质建议**：为了获得最精准的四层刀模边缘、硬遮罩无损背景补全与高分辨率细节表现，**强烈建议使用 Google Gemini Nano Banana 3（`gemini-nano-banana-3`）**（支持通过 Antigravity 插件零额外 Key 直接调用，或使用官方 Gemini API BYOK）。

---

## 在线零 Key 体验（GitHub Pages 纯前端）

> **▶ [立即打开 BananaTCG 在线 3D 体验页（无需 API Key / 无需安装）](https://aoxzh.github.io/bananatcg/)**
>
> **100% 纯前端静态运行 · 无后端服务器 · 绝不暴露隐私或记录密钥**：GitHub Pages 体验站完全在你的本地浏览器内存内运行，**没有任何后端接口、无统计追踪、不上传你的任何卡图或自定义卡背，绝不记录、存储或回传任何 API Key**。支持直接把玩内置 3D 示例卡、拖入任意本地卡图即时预览，并纯前端离线导出 `.html` 与 3D `.gif`。

---

## 30 秒功能宣传视频与实机截图

<div align="center">

<a href="./assets/showcase/BananaTCG_Launch_Promo_30s.mp4">
  <img src="./assets/showcase/promo-preview.gif" width="820" alt="BananaTCG 30秒宣传视频预览 — 3D 纸质浮雕 TCG 立体卡牌" />
</a>

<p>
  <strong>▶ <a href="./assets/showcase/BananaTCG_Launch_Promo_30s.mp4">点击观看 / 下载完整 30 秒高清有声宣传视频（1280×720 MP4）</a></strong>
  &nbsp;·&nbsp;
  <strong><a href="https://aoxzh.github.io/bananatcg/">打开零 Key 纯前端体验站 ↗</a></strong>
</p>

</div>

| 350gsm 纸质浮雕立体卡效果 | 无损 AI 四层纸雕爆炸结构（`L0`–`L3`） |
| :---: | :---: |
| ![3D 纸质浮雕立体卡](./assets/showcase/hero-paper-relief.png) | ![四层无损纸雕爆炸图](./assets/showcase/exploded-4-layer-stack.png) |
| **三语交互式 Web Studio 工作台** | **自动去白边真实卡背 & 360° 翻转** |
| ![BananaTCG Web Studio 界面](./assets/showcase/studio-workbench.png) | ![自定义真实卡背 360° 翻转](./assets/showcase/card-back-360-flip.png) |

<p align="center">
  <img src="./assets/showcase/four-card-showcase.png" width="820" alt="四卡同屏 3D 视差联动与一键导出离线 HTML / 3D GIF" />
</p>

---

## 为什么选择 BananaTCG？技术方案对比

普通二次元角色立绘做 2.5D 视差相对容易，但**真正的 TCG 实体卡牌**同时包含高密度小号效果文本、金属质感 DP/HP/费用角标、双色稀有度边框与多层角色破框构图。BananaTCG 专为 TCG 原画印刷质感与细节保真而设计：

| 核心维度 | 平面 2D 扫描图 | 2.5D 深度图位移拉伸 | 全图 AI 重绘滤镜 | **BananaTCG 纸质浮雕（默认模式）** |
| :--- | :---: | :---: | :---: | :---: |
| **原画笔触与人物五官保真** | 100% | 边缘景深处易撕裂变形 | 易改写人脸与线条 | **100% 保留原始卡面像素** |
| **卡牌效果文字与数值角标** | 清晰 | 大角度倾斜时易拉伸 | 常出现乱码或糊字 | **前框层锁定在 `z = 0`，锐利清晰、永不裁切** |
| **实体立体纸雕层次感** | 无 | 连续橡胶感凸起 | 仅模拟 2D 光影 | **4 层独立 350gsm 切纸厚度白边 + 层间柔和阴影** |
| **真实卡背与 360° 翻转** | 仅单面 | 多数仅支持正面 | 仅单面 | **上传真实卡背自动去白边 + 8 款内置卡背 + 360° 翻转** |
| **便携离线分享格式** | 静态图 | 依赖前端运行时服务 | 静态图 | **单文件离线 `.html`、纯 TS 3D `.gif`、`.tcg3d.zip`** |
| **浏览器运行时依赖** | — | 通常依赖 Three.js 等重型库 | — | **零依赖 `<banana-tcg>` WebGL 1.0 原生 Web Component** |

---

## 架构原理：无损 AI 纸雕分层管线

```mermaid
flowchart LR
    A["原始平面 TCG 卡牌 PNG"] --> B["Gemini Nano Banana 3\n四色像素级精准刀模遮罩"]
    A --> C["Gemini Nano Banana 3\n纯净内凹背景层补全 (L0)"]
    A --> D["原始像素无损裁切器\n(Node.js + Sharp)"]
    B --> D
    C --> E["4 层前框锁定立体栈\nL0 背景 · L1 中景 · L2 主体 · L3 前框文字"]
    D --> E
    F["可选自定义真实卡背\n(自动检测并裁去白边)"] --> G["零依赖 WebGL 1.0\n<banana-tcg> 引擎"]
    E --> G
    G --> H["交互式 Web Studio\n与 Antigravity 侧边栏"]
    G --> I["一键零服务器导出\n.HTML · 3D .GIF · WebM · .tcg3d.zip"]
```

### 内置三种 3D 渲染模式与完整 Nano Banana 3（`v1beta`）特性
1. **模式 1 · 无损纸质浮雕立体卡（`paper-relief`，默认推荐）**：先由 Nano Banana 3（`thinking_level: "high"`、无损 `image/png`）生成像素级对齐的四色刀模，再自动生成同分辨率二值遮挡硬遮罩，调用 **Nano Banana 3 `v1beta` 硬遮罩手术级编辑**（`ImageContent.annotations` `base_image` + `mask`）仅对遮挡区域背后做无痕补全，未遮挡背景 100% 保持原像素；随后 Node.js 裁切 **100% 原始卡面像素** 为 4 层，WebGL 渲染 10 切片 350gsm 象牙白切纸边缘（`paperThick`）、9 采样柔和层间纸影、细腻棉纸肌理与可选 **24K 局部烫金（`paper-gold`）**。
2. **模式 A · 单次 G-Buffer 视差重打光（`gbuffer`）**：以 `thinking_level: "high"` 一次生成像素对齐 2×2 稠密视觉感知贴图集（`Albedo` + `Depth` + `OpenGL Normal` + `Subject/Foil Mask`），支持 **TCG 文本平面锁定**、Edge-NCC 自动防撕裂对齐与 `--albedo` 原图无损嫁接。
3. **模式 B · 真多层破框手办立牌（`diorama`）**：调用 Nano Banana 3 原生 **单次全画幅多层拆解**（`background: "auto"`、`mime_type: "image/png"`、`thinking_level: "high"`，保留底层不透明 + 前景原生 RGBA 透明层），支持实时透视视差与 **爆炸分层 X 光检视器**。
4. **原生 `2K`/`4K`/`8K` 超分、`svg_layering` 与 Gemini 4 Hydrogen 视觉规划**：支持 Nano Banana 3 纯图直出超分（`task: "upscale"`）、可编辑矢量分层提取（`task: "svg_layering"`）、多轮有状态精修（`previous_interaction_id`）及最新 **`gemini-4-hydrogen`** 卡牌自动视觉分析——同时也保留 **零 API Key 本地拖拽即时预览**。

### 收藏级工艺、真实卡背与一键导出
- **纸雕质感与可选 TCG 工艺**：默认 350gsm 纯净纸质浮雕（`paper-relief`）与纸雕+局部 24K 烫金（`paper-gold`），同时支持克制高雅的收藏工艺切换（`sar-etch`、`dtcg-sp`、`opcg-manga`、`cosmos`、`gold`、`prism`、`pbr`）。
- **自定义真实卡背（自动去白边）**：支持直接上传 PTCG / DTCG / OPCG / OCG 真实卡背扫描图，程序自动裁去外围白色留白至齐边贴合（Node 端与浏览器端均支持），另内置 8 款原创无版权风险矢量卡背，支持 **360° 实体翻转与自由旋转**。
- **6 款展示保护壳（默认无遮挡裸卡 `none`）**：`none`（纯裸卡象牙白纸边）、`onetouch`（磁吸亚克力砖）、`extended`（Nano Banana 3 真实扩画展示框）、`ars`（日式底部金属铭牌）、`bgs-black` 与 `psa`。
- **一键零服务器分享导出**：
  - **单文件离线 `.html`**：内嵌全部图层与零依赖 WebGL 引擎，发给朋友双击浏览器即可离线把玩，无需部署服务器。
  - **真 3D 动画 `.gif`**：纯 TypeScript `gifenc` 浏览器直出（无需安装 FFmpeg），支持 **3D 晃动展示** 与 **360° 正反面翻转** 两种动图模式。
  - **60fps `.webm` 视频** 与 **便携工程包 `.tcg3d.zip`**。
- **英 / 中 / 日三语界面**：Web Studio 与查看器支持一键无缝切换三语。

---

## 快速开始：两种使用方式

### 方式一：作为 Antigravity 插件使用（无需额外 API Key）

直接克隆到 Antigravity 插件目录，一次安装即可同时启用 **`bananatcg` Agent Skill**（自动调用 Antigravity 内置 Nano Banana 3 `image-generator`）和 **BananaTCG 3D MCP App**（在 Antigravity 侧边栏直接渲染可交互 3D 卡牌）：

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

安装完成后，在任意 Antigravity 对话中拖入一张 TCG 卡牌图片并输入：
> *“使用 bananatcg 把这张 TCG 卡牌做成 3D 纸质浮雕立体卡”*

Agent 会自动调用内置 `image-generator`（并发安全 ≤3）产出四色刀模与纯净背景，在本地 Node.js 无损裁切原始像素，并直接在 **BananaTCG 3D** 侧边栏打开可交互立体卡。

---

### 方式二：无 Antigravity 独立运行（BYOK Web Studio & CLI）

没有 Antigravity？同样可以在本地用自己的 **Google Gemini API Key**（`aistudio.google.com`）或任意 **OpenAI 兼容中转站**（OpenRouter 等）运行完整引擎，也可**零 API Key** 直接体验：

```bash
git clone https://github.com/aoxzh/bananatcg.git
cd bananatcg
npm install
npm run build
cp .env.example .env   # 可选：填写 GEMINI_API_KEY，或在网页端按需填写
npm run studio
```

浏览器打开 **`http://127.0.0.1:4390`** 即可启动 **BananaTCG 3D Studio**：
1. **零 API Key** 直接欣赏内置 100% 原创示例 3D 立体卡。
2. 拖拽或 `Ctrl+V` 粘贴任意 TCG 卡牌，立即获得本地 3D 预览。
3. 点击 **API Key (BYOK)** 配置 Gemini 或中转接口（默认**仅当前会话内存模式**，密钥不落盘）。
4. 上传自定义卡背（自动去白边），调节切纸白边厚度、视差深度、纸影柔和度或 24K 烫金，并一键导出 **`.html`**、**3D `.gif`**、**`.webm`** 或 **`.tcg3d.zip`**。

#### 独立命令行 CLI 示例
```bash
# 默认模式：无损 4 层纸质浮雕立体卡 + v1beta 硬遮罩精准背景补全 + 自定义卡背
npx bananatcg render ./my-card.png --mode paper-relief --thinking high --image-size 2K --back-image ./my-back.png --title "My Card"

# 使用已有 Nano Banana 3 四色刀模与纯净背景，本地裁切并导出离线 HTML
npx bananatcg process-paper-relief --input ./my-card.png --mask ./mask.png --bg ./bg.png --back-image ./my-back.png --out ./tasks/my-card --export-html

# 模式 A：单次 G-Buffer 视差卡（支持原生 2K 超分 + 真实 AI 扩画边框）
npx bananatcg render ./my-card.png --mode gbuffer --upscale --extended-art --foil dtcg-sp

# 模式 B：真多层破框 Diorama（Nano Banana 3 单次全画幅原生分层）
npx bananatcg render ./my-card.png --mode diorama --thinking high --foil sar-etch

# 独立调用 Nano Banana 3 原生 2K/4K/8K 超分、可编辑分层 SVG 提取或扩画外延
npx bananatcg upscale ./lowres-scan.png --size 2K
npx bananatcg svg-layers ./my-card.png --size 2K --out ./my-card-layers.svg
npx bananatcg extended-art ./my-card.png --out ./extended_art.png

# 导出单文件离线浏览器 HTML 或便携 .tcg3d.zip
npx bananatcg export-html ./tasks/my-card --out ./my-card-3d.html
npx bananatcg pack ./tasks/my-card --out ./my-card.tcg3d.zip
```

---

## 在任意网页嵌入 `<banana-tcg>`（零依赖）

只需引入单个编译产物（`dist/viewer/banana-tcg.js`，由 [`src/viewer/banana-tcg.ts`](./src/viewer/banana-tcg.ts) 构建），无需 Three.js、React 或任何打包工具：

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

## 技术参数一览

| 项目 | 规格说明 |
| :--- | :--- |
| **开发语言** | 严格模式 TypeScript（`tsc --noEmit`、ESM、Node.js `>=20`） |
| **渲染引擎** | 零依赖 WebGL 1.0 自定义元素（`<banana-tcg>`） |
| **默认 3D 管线** | 4 层前框锁定纸雕立体卡（`L0`–`L3`、10 切片 350gsm 哑光切纸白边、9 采样柔和阴影） |
| **AI 模型能力** | **Gemini Nano Banana 3（`gemini-nano-banana-3`，强烈推荐）**（`v1beta` `thinking_level`、硬遮罩 `image_metadata`、`2K`/`4K`/`8K` `upscale`、`svg_layering`、多轮 `previous_interaction_id`）+ **Gemini 4 Hydrogen（`gemini-4-hydrogen`）** 视觉规划 |
| **导出格式** | 单文件离线 `.html`、纯 TS 3D 动图 `.gif`（`gifenc`，支持巡演与 360° 翻转）、60fps `.webm`、`.tcg3d.zip` |
| **多语言支持** | English (`en`)、简体中文 (`zh`)、日本語 (`ja`) |
| **开源协议** | GNU AGPL-3.0 |

---

## 常见问题（FAQ）

### BananaTCG 如何保证 TCG 卡面原画和细小文字完全不糊？
默认 `paper-relief` 纸雕管线从不让 AI 重绘正面人物或文字。Nano Banana 3 仅用于生成像素级对齐的四色分层刀模与遮挡处的背景补全，随后由 Node.js **100% 无损裁切原始卡牌像素**，并将外框与文字层（`L3`）锁定在 `z = 0` 平面，因此无论从任何角度倾斜查看，卡面文字、DP/HP 图标和人物五官都与原图完全一致。

### 支持哪些 TCG 集换式卡牌？
支持任意常见或原创集换式卡牌图片，包括 **数码宝贝（DTCG）、宝可梦（PTCG）、海贼王（OPCG）、游戏王（OCG/TCG）、万智牌（MTG）、迪士尼 Lorcana、Weiss Schwarz** 以及独立原创/同人卡面。

### 没有 Antigravity 或没有 API Key 可以先体验吗？
可以。本地运行 `npm run studio` 即可在**零 API Key** 状态下流畅把玩内置原创 3D 示例卡，并支持拖入任意本地卡图即时预览。需要完整 4 层 AI 纸雕分层时，既可作为 **Antigravity 插件**使用内置 Nano Banana 3，也可填入自己的 **Gemini / OpenAI 兼容 API Key（BYOK）**。

### 支持展示真实卡背并 360° 翻转吗？
支持。在 Web Studio 上传或在 CLI 传入 `--back-image` 即可使用你自己的真实卡背扫描图，程序会自动裁切外围白边使其齐边贴合，完整呈现在 360° 实时翻转及导出的 360° `.gif` / 离线 `.html` 中。

### 导出后的立体卡发给别人需要安装软件吗？
不需要。导出的 **单文件 `.html`** 内置全部图层与 WebGL 引擎，任意浏览器双击即可离线交互；导出的 **3D `.gif`** 由纯 TypeScript 在浏览器直接渲染生成（无需 FFmpeg），可直接发微信、X/Twitter、Discord、小红书、B 站或嵌入 GitHub README。

### 这个 GitHub 仓库里包含受版权保护的实体卡图吗？
不包含。仓库 [`demos/`](./demos/) 下的全部示例卡及内置卡背均为 100% 原创开源素材。你本地收藏的商业 TCG 卡图可放在永久 `.gitignore` 忽略的 `local-samples/` 目录中，每次推送前运行 `npm run check:privacy` 即可自动拦截泄露风险。

---

## 隐私保护、密钥安全与版权规范

- **零本机硬编码路径**：`mcp_config.json` 严格采用 `${PLUGIN_ROOT}` 与 `${PLUGIN_DATA}` 变量。
- **密钥隔离保护**：错误日志自动脱敏 API Key，导出 `.html` / `.tcg3d.zip` 绝不写入任何密钥，Web Studio 默认仅存内存不写盘。
- **发布前自动化审计**：执行 `npm run check:privacy` 自动扫描并拦截本地绝对路径、API 密钥、`.env` 文件与私有卡图目录（`local-samples/`）。

---

## 目录结构

```text
bananatcg/
├── plugin.json                     # Antigravity 插件清单
├── mcp_config.json                 # Antigravity MCP App 配置 (${PLUGIN_ROOT})
├── tsconfig.json                   # 严格 TypeScript 配置
├── assets/logo.svg                 # 插件矢量徽标
├── skills/bananatcg/               # Antigravity Agent Skill 与 TCG 分层提示词参考
├── src/
│   ├── core/                       # 类型定义、TCG 提示词、Nano Banana 3 客户端、纸雕/G-Buffer/Diorama 处理器与导出器
│   ├── viewer/                     # 零依赖 WebGL <banana-tcg> 组件、GLSL 着色器、gifenc 3D GIF 与离线 HTML 导出器
│   ├── i18n/                       # 英/中/日三语词库
│   ├── mcp-server/                 # Antigravity MCP App 服务端与侧边栏交互界面
│   ├── server/                     # 纯 Node HTTP + SSE Web Studio 后端
│   ├── studio/                     # 独立 BYOK Web Studio 前端界面
│   └── cli/                        # 独立命令行工具入口
├── demos/                          # 100% 原创内置示例卡
├── scripts/
│   ├── build.mjs                   # esbuild 统一构建脚本
│   └── check-privacy.mjs           # 发布前隐私与密钥自动检查脚本
└── tests/core.test.ts              # 严格 TypeScript 单元测试
```

---

## 关注作者与交流反馈

本项目由 **[@aoxzh](https://x.com/aoxzh)** 开源维护。如果 BananaTCG 对你有帮助，欢迎点一颗 ⭐ Star，并关注我的 X (Twitter) 获取更多 AI 创意工具、Antigravity 插件与 3D TCG 玩法更新：

[![关注 @aoxzh](https://img.shields.io/badge/Follow_%40aoxzh_on_X-000000?style=for-the-badge&logo=x&logoColor=white)](https://x.com/aoxzh)

---

## 灵感来源与致谢

BananaTCG 吸收并融合了以下三个优秀 MIT 开源项目的思路：
- [`BlacksoilShi/banana-relight-card`](https://github.com/BlacksoilShi/banana-relight-card) — 单图 2×2 G-Buffer 提示词、Edge-NCC 防撕裂校准与零依赖 WebGL 视差重打光
- [`maobao-ai/banana3-25d-parallax`](https://github.com/maobao-ai/banana3-25d-parallax) — Nano Banana 3 原生 4 通道 RGBA 多层拆解与安全并发工作流
- [`haskaomni/koma-rig`](https://github.com/haskaomni/koma-rig) — 多提供商 BYOK Gemini / OpenAI 兼容中转适配与工作台体验
- 宣传视频配乐：Arulo - *"Cat Walk"*，来自 [Mixkit Free Stock Music](https://mixkit.co/free-stock-music/)（无版权商用授权）

## 开源协议

GNU AGPL-3.0 — 详见 [`LICENSE`](./LICENSE)。
