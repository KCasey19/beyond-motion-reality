# Beyond Reality Online（BRO）

桌面版 0.2.0 · TypeScript 手勢函式庫、SpatialMenu 同互動桌面。可透過 GitHub Pages 使用，亦支援本機啟動。尚未上架 npm。

## [直接試用 Beta](https://kcasey19.github.io/beyond-motion-reality/beta/)

初次開啟有八步教學。想用滑鼠可以跳過教學，選「手動」再按「進入桌面」。白色背景係預設桌面，按 **Space** 或向下拖曳就可以叫出選單。游標移到畫面最頂、最底，或輕按桌面空白位置，可顯示工具列。要長期顯示，可以喺「控制設定」開啟「固定顯示工具列」。

## Mac 本機啟動

下載完整 ZIP，解壓縮，在 VS Code 打開包含 start.py 的資料夾，選 Terminal → New Terminal，輸入以下指令。完整 ZIP 已附上 web/dist，毋須先執行 npm install。

```sh
python3 start.py
```

需要 Python 3.9 或以上。腳本只會喺本機啟動伺服器，並開啟 http://127.0.0.1:4173/ 。如果你慣用 Node.js，亦可以直接執行 `node serve.mjs`，然後自己開啟同一條網址。建議使用近期版本 Chrome。直接雙擊 HTML 會受瀏覽器安全限制。用完先關閉鏡頭同頁面，再到 Terminal 按 Control + C 停止伺服器。

### 試用路線

1. 預設係手動模式，未啟用鏡頭。五個圓形圖示依次係角色、我的空間、教學與開發、切換背景、系統設定。喺選項停留 0.4 秒可展開下一層，捏合或點擊先執行。試下人物圖示 → Items → 音樂播放器，按 Space 再開記事簿。拖動標題列移位，拉右下角調整大小。
2. 按右上角齒輪，先揀「並用」，允許攝影機。macOS 如需授權，可到系統設定 → 私隱與保安 → 攝影機檢查瀏覽器權限。毋須麥克風。右上「手動」、停止鍵或 F2（部分 Mac 要按 fn + F2）都會釋放鏡頭。
3. 對話圖示 → 手勢工作室 → 追蹤測試。保持光線均勻，同鏡頭相距約一臂，讓鏡頭見到手腕同五隻手指。伸出食指移動指標，用拇指同食指捏合一瞬再鬆開。捏合後移動可以拖曳。手勢不穩時調高游標平滑度，或開啟停留點擊。
4. 只舉一隻手，食指同中指伸直並攏，收起其餘手指，成隻手快速向下掃。選單會喺指尖附近展開。張開單掌，向左或右橫掃收起。捏住或拖動圓形圖示可以移動整個選單，雙掌開合、滾輪或加減鍵可縮放。方向鍵切換，Enter 確認，Escape 關閉。
5. 手勢工作室 → 手勢編輯器 → 選擇選單或程式。可指定邊幾隻手指伸直、擷取單一定格，或者在倒數完結後用約 1.3 秒錄低一段手掌移動。用一隻手示範，保持手腕入鏡。移動幅度要明顯，重做時盡量保持相同方向同速度。可以先試用一個未用過的手勢，避免同內置規則同時觸發。網站示範每次保留一條自訂綁定，重新整理會清除。函式庫可同時註冊多條規則。
6. 控制設定支援手動、手勢、自動、並用。自動模式會喺滑鼠停低約 1.4 秒後切回手勢。鏡頭顯示可揀背景、隱藏、右下預覽。隱藏畫面仍會追蹤。定位圖示可切換純白空間、浮空庭園、浮空城、星夜之境或實景。選擇實景唔會自動開鏡頭。

### 私隱及離線

- 模型、WASM、背景、字型都在本機。網站唔需要帳戶、API Key 或雲端推理，無遙測。完整 ZIP 解壓後可在離線環境啟動。正式建置會用 Service Worker 快取靜態檔，瀏覽器可能清理快取，保留下載包即可再啟動。
- 影像及手勢追蹤資料唔會傳送或寫入磁碟。自訂姿勢範本只在目前網頁記憶體保留。名稱同記事簿會存入瀏覽器 localStorage，清除網站資料會移除。音樂檔只作本機播放。
- 關閉本機伺服器唔等同關閉攝影機，請用「手動」或關閉分頁。

## 畀開發者

獨立套件使用方式及 API 請睇 [library/README.md](library/README.md)。暫名記錄喺 library/package.json，改名時要同步更新 web 依賴、匯入路徑、文件及 package-lock。

從原始碼開發建議 Node.js 22.12+，已在 Node 24 測試。首次安裝依賴需連網。

```sh
npm ci
npm run dev
```

修改 library/src 後另開 Terminal 執行 `npm run build -w library -- --watch` 產生新 dist。開發環境唔啟用離線快取。

| 指令 | 作用 |
| --- | --- |
| npm test | 編譯 SDK，執行 Node 測試 |
| npm run build | 編譯 SDK、複製資源、檢查網站型別、建置 web/dist 同離線快取 |
| npm start | 啟動已建置網站 |
| npm run pack:lib | 生成可本地安裝嘅 .tgz，唔會發布 |

### 結構

- library/src/hand.ts 將 21 個關節點轉換成指形、掌寬同座標。
- library/src/engine.ts 管理每隻手嘅狀態、手勢生命週期、組合及自訂事件。支援手動輸入幀，毋須依賴 DOM。
- library/src/trajectory.ts 短動作範本錄製同滑動視窗比對。
- library/src/index.ts 管理瀏覽器鏡頭、MediaPipe 同資源釋放。pointer.ts 係可選 DOM 橋接。
- library/src/spatial-menu.ts 提供獨立三層選單。web/src/launcher.ts 定義桌面選項，web/src/main.tsx 管理視窗同輸入。panels.tsx 包含編輯器、追蹤及說明。tools.tsx 內提供 registerApp('計數器', Counter) 範例，可註冊自訂 React 程式。
- tests/desktop.py 測試本機網站、權限拒絕同離線重載。可選傳入一張食指指向嘅 JPEG，透過 canvas 模擬視訊執行真實模型。tests/pointer.py 檢查 DOM 事件。tests/menu.py 測試選單動畫、停留、捏合、拖動、縮放、背景記憶及獨立套件。呢啲測試另外需要 Python Playwright 同 Chromium。

### 本版範圍

桌面瀏覽器原型。未實作系統級滑鼠、智能家居、原生 SDK、全身或眼球追蹤。手機未作完整適配。手勢使用幾何規則及範本，雙手交疊、快速移動、遮擋或背光可令追蹤中斷。攝影機預覽同游標使用唔同邊緣映射，兩者唔一定完全重疊。自動指標可操作常用按鈕及拖曳，檔案選擇、下拉選單、全螢幕及音訊等原生控制可能需要實際滑鼠或鍵盤。追蹤效能受硬件及瀏覽器影響。

### 授權

BRO 原創程式碼使用 [MIT](LICENSE)。MediaPipe 模型及執行環境見 [第三方說明](library/THIRD-PARTY.md)。示範網站使用 React、Lucide、Barlow Condensed，第三方授權隨建置存於 web/dist/notices.txt。浮空庭園、浮空城同星夜之境為本項目生成嘅原創插畫。選單優先使用本機 SAO UI，冇安裝會用隨網站提供嘅 Barlow Condensed 同系統中文字體。專案冇包含 SAO UI 字體檔。

## GitHub Pages

- 正式版由 main 建置，Beta 由 develop 建置，分別位於網站根目錄及 beta/。首頁提供切換連結。
- 首次開啟可選繁體中文或 English、控制模式及下次是否直入桌面。再次開啟會保留設定，但需手動開啟鏡頭。按桌面右上角房屋圖示可回首頁。
- 每次推送會先執行 BRO checks。通過後，由預設分支執行 Publish Stable and Beta 工作流程，取兩個分支各自的版本合併成一份 Pages 成品。只發布建置產物。兩個版本的 localStorage 和離線快取採用分開的名稱，但仍共用同一瀏覽器來源及鏡頭授權。
- 一般改動測試完成後推送 develop。確認發布後先合併入 main。兩個版本可從首頁查看短提交識別碼。
- 從 GitHub 下載的原始碼不包含 web/dist，請先執行 npm ci 及 npm run build。啟動後可執行 python3 tests/portal.py 檢查語言和偏好。

## 八步互動教學

首次進入會顯示教學，按「啟用鏡頭」後跟住 3D 手部示範練習。上方可切換浮空庭園或即時實景、語言及音效。舉手、指向、捏合、拖放、雙指並攏向下掃及單掌橫掃完成後，自動以「並用」模式進入桌面。無需校準。

按「跳過教學」或 Escape 可離開。首頁「重播手勢教學」同桌面底部「重播教學」都可以再試。完成或跳過嘅狀態只留喺目前瀏覽器，正式版同 Beta 各自記錄。3D 示範使用 Three.js，授權見 web/dist/notices.txt。教學模組同無介面版本嘅用法見 library/README.md。

建置後啟動本機伺服器，執行 python3 tests/tutorial.py 可以用模擬鏡頭及關節點重播完整流程。此測試需要 Python Playwright 同 Chromium，並唔會使用實體攝影機。
