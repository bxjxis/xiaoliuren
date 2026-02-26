# 小六壬起课 · Xiao Liu Ren Oracle PWA

> 传统小六壬起课工具，支持时课与数课，完全离线可用。
> A traditional Xiao Liu Ren divination tool with time-based and number-based readings. Fully offline-capable PWA.

---

## Project Structure / 项目结构

```
xiao-liu-ren/
├── index.html              # Main page / 主页面
├── manifest.json           # PWA configuration / PWA 配置
├── sw.js                   # Service Worker (offline cache) / 离线缓存
├── generate-icons.html     # Browser-based icon generator / 图标生成工具
├── README.md
├── css/
│   └── style.css           # Styles + Dark Mode / 样式（含暗黑模式）
├── js/
│   ├── divination.js       # Core divination logic / 核心占卜逻辑
│   └── app.js              # UI control & PWA registration / UI 控制
└── icons/
    ├── icon.svg            # Vector source icon / 矢量图标
    ├── icon-72.png
    ├── icon-96.png
    ├── icon-128.png
    ├── icon-144.png
    ├── icon-152.png
    ├── icon-192.png
    ├── icon-192-maskable.png
    ├── icon-384.png
    ├── icon-512.png
    └── icon-512-maskable.png
```

---

## Divination Algorithm / 起课算法

### The Six Palaces / 六宫顺序

| # | Palace / 宫名 | Element / 五行 | Nature / 吉凶 |
|---|--------------|---------------|--------------|
| 1 | 大安 Dà Ān   | Wood 木        | Auspicious 吉 |
| 2 | 留连 Liú Lián | Water 水       | Inauspicious 凶 |
| 3 | 速喜 Sù Xǐ   | Fire 火        | Auspicious 吉 |
| 4 | 赤口 Chì Kǒu | Metal 金       | Inauspicious 凶 |
| 5 | 小吉 Xiǎo Jí | Earth 土       | Auspicious 吉 |
| 6 | 空亡 Kōng Wáng | Water 水     | Inauspicious 凶 |

### Time Reading / 时课

Starting from palace 1 (大安), count forward by month, day, then hour branch (时辰).
从大安(1)起，依次顺数月份、日期、时辰数，所止之宫即为结果。

```
Month palace = ((month - 1) % 6) + 1
Day palace   = ((month_palace - 1 + day - 1) % 6) + 1
Hour palace  = ((day_palace - 1 + hour_branch - 1) % 6) + 1  ← result
```

> Uses the Gregorian (solar) calendar. Hour branch (时辰) is derived from the current Beijing time.
> 使用公历月/日，时辰按北京时间换算为十二时辰序号(1-12)。

### Number Reading / 数课

Think of a question, then speak three spontaneous positive integers.
心中默想所问之事，随口报出三个正整数。

```
Palace 1 = ((n1 - 1) % 6) + 1
Palace 2 = ((palace1 - 1 + n2 - 1) % 6) + 1
Palace 3 = ((palace2 - 1 + n3 - 1) % 6) + 1  ← result
```

---

## Running Locally / 本地运行

Service Workers require **HTTPS or localhost** — opening the HTML file directly will not work.
Service Worker 要求 HTTPS 或 localhost，不能直接双击 HTML 文件打开。

**Option 1 — VS Code Live Server (recommended)**

1. Install the [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) extension
2. Right-click `index.html` → **Open with Live Server**
3. Visit `http://127.0.0.1:5500`

**Option 2 — Python**
```bash
python -m http.server 8080
# visit http://localhost:8080
```

**Option 3 — Node.js**
```bash
npx serve .
```

---

## Generating Icons / 生成图标

Open `generate-icons.html` in a browser and click **"一键下载全部 / Download All"**.
Save all downloaded PNG files into the `icons/` directory.

> The SVG icon (`icon.svg`) works natively in modern browsers.
> PNG icons are required for iOS Safari home screen and older Android WebView.
>
> SVG 图标已内置，现代浏览器可直接使用。PNG 图标主要用于 iOS Safari 添加到主屏幕场景。

---

## Deploying to GitHub Pages / 部署到 GitHub Pages

### Step 1 — Push to GitHub / 推送到 GitHub

```bash
git init
git add .
git commit -m "feat: 小六壬起课 PWA"
git remote add origin https://github.com/YOUR_USERNAME/xiao-liu-ren.git
git push -u origin main
```

### Step 2 — Enable GitHub Pages / 启用 Pages

1. Go to your repo → **Settings** → **Pages**
2. Source: **Deploy from a branch**
3. Branch: `main`, directory: `/ (root)`
4. Click **Save**
5. Wait ~1 minute, then visit `https://YOUR_USERNAME.github.io/xiao-liu-ren/`

### Step 3 — Verify PWA / 验证 PWA

Open Chrome DevTools → **Application** tab and confirm:
打开 Chrome DevTools → Application 标签，确认：

1. **Manifest** — app name and icons load without errors / 应用名称和图标正常显示
2. **Service Workers** — status shows "activated and running" / 状态为"已激活并运行"
3. An install button **(⊕)** appears in the address bar / 地址栏出现安装按钮

### Custom Domain / 自定义域名（可选）

Create a `CNAME` file in the project root:
在项目根目录创建 `CNAME` 文件，内容为你的域名：

```
your-domain.com
```

Then add a CNAME record at your DNS provider pointing to `YOUR_USERNAME.github.io`.
然后在域名服务商处添加 CNAME 记录指向 `YOUR_USERNAME.github.io`。

---

## Tech Stack / 技术栈

| Technology | Purpose / 用途 |
|------------|---------------|
| HTML5      | Semantic structure / 语义化结构 |
| CSS3       | Custom properties, animations, Dark Mode / 自定义属性、动画、暗黑模式 |
| Vanilla JS | Zero dependencies / 零依赖，无框架 |
| Service Worker | Offline caching, Cache First strategy / 离线缓存 |
| Web App Manifest | PWA install configuration / PWA 安装配置 |

---

## Browser Compatibility / 浏览器兼容性

| Platform / 平台 | Browser / 浏览器 | PWA Install / 安装 |
|----------------|-----------------|-------------------|
| iOS 16.4+      | Safari          | ✅ Add to Home Screen / 添加到主屏幕 |
| Android 8+     | Chrome          | ✅ Install prompt / 安装提示 |
| Android 8+     | Firefox         | ✅ |
| macOS / Windows | Chrome / Edge  | ✅ |
| Other modern browsers | —        | Works, no install prompt / 功能正常，无安装提示 |

---

## License

MIT © 2025
