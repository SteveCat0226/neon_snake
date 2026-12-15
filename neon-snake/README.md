# NEON SNAKE · 霓虹貪食蛇

經典貪食蛇，換上深色霓虹介面。吃下珊瑚色光點，讓薄荷綠的蛇不斷成長，挑戰自己的最高分。

**純 HTML、CSS、JavaScript，無框架、無外部套件、無需編譯。下載後就能遊玩，也能部署到 GitHub Pages。**

## 立即遊玩

1. 下載或解壓縮專案。
2. 用 Chrome、Edge、Firefox 或 Safari 開啟 `index.html`。
3. 點選「開始遊戲」，或按 `Enter`。

不需要安裝 Node.js、Python 或執行 `npm install`。遊戲不會連線載入外部字型、圖片或套件，下載完整資料夾後可離線遊玩。

若希望用本機伺服器預覽，且電腦已安裝 Python，可在這個資料夾執行：

```sh
python -m http.server 8000 --bind 127.0.0.1
```

接著開啟 <http://127.0.0.1:8000>。手機可在部署至 GitHub Pages 後，直接使用網站連結遊玩。

## 遊戲功能

- 24 × 24 棋盤，蛇吃到食物後增加一節身體及 **10 分**。
- 每得到 **30 分**提升一級，移動間隔從 160 ms 逐級縮短，最快 65 ms。
- 撞牆或撞到身體時結束，顯示 **Game Over** 與最終分數。
- 棋盤填滿時顯示完美通關。
- 開始、暫停、繼續與隨時重新開始。
- 即時分數、最高紀錄、等級與速度倍率。
- 最高分使用瀏覽器 `localStorage` 保存；重新開啟仍可讀取。
- 響應式桌面／手機介面，手機方向鍵就在棋盤下方。
- 最多緩衝兩次轉向，一個移動節拍只套用一次，避免快速按鍵導致直接反向。
- 切換分頁或視窗失去焦點時自動暫停，回來後手動繼續。
- 可切換音效，預設關閉。
- 支援鍵盤焦點標示、按鈕文字標籤與遊戲狀態播報。

## 操作方式

| 操作 | 電腦 | 手機 |
| --- | --- | --- |
| 開始 | `Enter` 或「開始遊戲」 | 點「開始遊戲」 |
| 控制方向 | `↑` `↓` `←` `→` | 點按方向按鈕 |
| 暫停／繼續 | `Space`、`P` 或畫面按鈕 | 點「暫停遊戲／繼續遊戲」 |
| 重新開始 | `R` 或「重新開始」 | 點「重新開始」 |
| 遊戲結束後再玩 | `Enter` 或「再玩一次」 | 點「再玩一次」 |
| 音效 | 點「音效已關閉／已開啟」 | 同左 |

蛇無法直接反向。例如正在向右時，不能直接轉向左。重新開始會立即開啟新的一局，保留最高分。

當鍵盤焦點停在按鈕或連結上時，`Enter`／`Space` 保留瀏覽器原本的啟動操作；`P` 與 `R` 仍可作為遊戲快捷鍵。

## 專案結構

```text
neon-snake/
├── index.html                 # 頁面與無障礙標記
├── styles.css                 # 深色介面、響應式版面
├── engine.js                  # 遊戲規則：移動、食物、碰撞、計分
├── game.js                    # Canvas 繪圖、輸入、計時、儲存、音效
├── assets/
│   └── favicon.svg            # 自製網站圖示
├── tests/
│   ├── engine.test.cjs        # 20 項遊戲規則測試
│   └── controller.test.cjs    # 12 項瀏覽器控制器整合測試
├── .gitignore
├── .nojekyll                  # 靜態網站標記
└── README.md
```

## 上傳 GitHub

### 方式一：GitHub 網頁上傳

1. 在 GitHub 建立儲存庫，例如 `neon-snake`。若使用免費帳號部署 Pages，選擇 **Public**。
2. 在儲存庫選擇 **Add file → Upload files**。
3. 將此資料夾「裡面的檔案與子資料夾」上傳，再提交變更。請上傳解壓後的內容，**不是 ZIP 本身**。
4. 確認儲存庫根目錄能直接看到 `index.html`、`styles.css`、`engine.js`、`game.js` 與 `README.md`。

`README.md` 使用 GitHub 標準檔名，會自動顯示在儲存庫首頁。

### 方式二：Git 指令

先建立空的 GitHub 儲存庫，再於本資料夾執行。請將 `YOUR_USERNAME` 換成你的 GitHub 帳號：

```sh
git init
git add .
git commit -m "Build NEON SNAKE web game"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/neon-snake.git
git push -u origin main
```

上述指令適用於尚未初始化 Git 的新專案資料夾。

## 部署 GitHub Pages

1. 開啟儲存庫的 **Settings → Pages**。
2. 在 **Build and deployment → Source** 選擇 **Deploy from a branch**。
3. 分支選擇 **main**，資料夾選擇 **/ (root)**，再按 **Save**。
4. 等待部署完成，使用 Pages 顯示的 **Visit site** 連結遊玩。網址通常為 `https://YOUR_USERNAME.github.io/neon-snake/`。

不需要額外設定建置指令。`index.html` 必須在發布來源的根目錄。若上傳時保留外層 `neon-snake/` 資料夾，遊戲網址會再多一層 `/neon-snake/`；建議直接上傳資料夾內的內容。

部署設定參考 [GitHub 官方 Pages 文件](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。

## 開發與驗證

遊玩不需要 Node.js。若要執行測試，安裝 Node.js 後，在本資料夾執行：

```sh
node tests/engine.test.cjs
node tests/controller.test.cjs
```

測試完全使用 Node.js 內建模組，不必安裝套件。涵蓋四邊牆壁、自撞、合法移入移動中的尾端、成長計分、加速下限、快速轉向、暫停與繼續、重置、滿盤勝利、所有觸控按鈕、計時器去重、快捷鍵、最高分儲存與儲存被封鎖時的降級行為。控制器測試使用模擬 DOM 與可控計時器；實際裝置的排版與音效仍應在目標瀏覽器檢查。

## 設定與注意事項

- 棋盤大小與初始身體長度：`engine.js` 的建構子與 `reset()`。
- 計分與加速規則：`engine.js` 的 `step()`、`level`、`interval`。
- 介面配色：`styles.css` 頂部的 CSS 變數。
- 最高分 key：`game.js` 的 `neon-snake-best-v1`。
- 最高紀錄屬於目前瀏覽器與網站來源；不同裝置、瀏覽器、本機檔案與網站之間不會同步。
- 清除網站資料可能移除紀錄。無痕模式、停用儲存或部分本機檔案環境可能只保留本次紀錄，遊戲仍可使用。
- 音效使用 Web Audio API；若瀏覽器不支援或限制播放，不影響遊戲功能。
- 本專案為純前端遊戲，沒有後端、帳號或線上排行榜。
