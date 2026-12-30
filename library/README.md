# Beyond Reality Online · BRO

獨立 TypeScript / ESM 手勢函式庫。毋須 React。可用內置攝影機追蹤，亦可以自行提供關節點資料。選單外觀、音效同動作對應由你決定。

## 整合到 Vite 網站

要有 Node.js 22.12+。此版只提供本地安裝，尚未發布上 npm。將壓縮套件放入你自己嘅專案根目錄。

```sh
npm install ./beyond-reality-online-0.2.0.tgz
npx bro-assets public/bro
```

執行第二行會把模型、授權文件及 WASM 複製到網站。升級套件後要重新執行。非 Vite 網站可選擇其他公開目錄，並傳入對應嘅 URL 路徑，例如 new Motion({ assets: '/static/bro' })。請用 localhost 或 HTTPS，並將 .wasm 設為 application/wasm。

### 1. 開啟現有網頁嘅按鈕

```ts
import { Motion } from 'beyond-reality-online'

const input = new Motion({ maxHands: 2 })
const unbind = input.enablePointer({ dwell: false })
document.querySelector('#start')!.addEventListener('click', async () => {
  try { await input.start() }
  catch (error) { console.warn('Camera unavailable', error) }
})
document.querySelector('#stop')!.addEventListener('click', () => input.stop())
window.addEventListener('pagehide', () => input.destroy())
```

在 HTML 加入兩個按鈕 #start 和 #stop。手動控制會繼續運作。用食指指向，拇指與食指捏合再放開就可以點擊。可傳入現有 video 元素到 start(video)。預設座標已作左右鏡像，預覽畫面可用 CSS transform: scaleX(-1)。

enablePointer 適用於一般按鈕，連結及自訂拖曳區。傳入 root 限制範圍，cursor: false 隱藏指標，enabled: () => boolean 控制是否接收手勢。使用 [data-bro-hover] 設計指向效果，拖曳區加 data-bro 並處理 pointerdown / pointermove / pointerup / pointercancel。原生檔案選擇、全螢幕、部分音訊和權限對話框可能仍要手動確認。合成事件唔能夠當作系統滑鼠。卸載時呼叫 unbind() 或 destroy()。

### 2. 使用 SpatialMenu

以下例子需要三個 HTML 按鈕 #show、#start、#stop 同一個 #result 元素。手動開啟毋須鏡頭。

```ts
import { Motion, SpatialMenu, MenuSounds } from 'beyond-reality-online'

const motion = new Motion()
const sound = new MenuSounds()
const menu = new SpatialMenu({
  name: 'Traveler',
  theme: 'bro',
  sound,
  animation: true,
  hoverMs: 400,
  items: [{
    id: 'tools', label: 'Tools', icon: 'T',
    children: [
      { id: 'clock', label: 'Time', description: 'Show local time' },
      { id: 'notes', label: 'Notes', children: [{ id: 'new', label: 'New note' }] }
    ]
  }],
  onSelect(item) {
    document.querySelector('#result')!.textContent =
      item.id === 'clock' ? new Date().toLocaleTimeString() : 'New note'
    menu.close()
  }
})
menu.bind(motion)
motion.enablePointer()
document.querySelector('#show')!.addEventListener('click', () => {
  sound.unlock()
  menu.open()
})
document.querySelector('#start')!.addEventListener('click', async () => {
  sound.unlock()
  try { await motion.start() }
  catch { menu.open() }
})
document.querySelector('#stop')!.addEventListener('click', () => motion.stop())
window.addEventListener('pagehide', () => {
  menu.destroy()
  motion.destroy()
  sound.destroy()
})
```

- 選單最多三層。每個項目有 id、label，可選 children、description、disabled、icon。icon 接受文字或回傳新 DOM 元素嘅函式。preferred 指定預選子項，從 0 開始。省略 name 會隱藏角色卡。theme 可改用 `{accent:'#cd8700', ink:'#444'}`。
- `open({x, y}, [0, 1])` 用視窗 CSS 像素定位第一個圓形圖示，並展開指定索引路徑。省略座標會用預設位置。用 `resize(0.85)`、`setName('Casey')`、`setLandscape(true)` 更新比例、名稱同深色背景對比。方向鍵選擇，Enter 執行，Escape 收起。
- onChange(path) 通知預選路徑。onSelect(item, path) 只會喺使用者確認末端項目時觸發。onVisibility(open) 可用嚟暫停背後嘅操作。選單提供滑鼠同行動裝置點擊，網站自行決定開啟快捷鍵。
- bind(motion, enabled) 訂閱 menuOpen、menuClose 同雙掌縮放，回傳解除訂閱函式。enabled 可省略，或者傳入回傳布林值嘅函式。捏合選取同拖動需另行啟用 enablePointer。destroy() 會移除選單、事件同計時器。
- sound 可設為 false、true 或共用 MenuSounds。建議喺用戶按鈕事件呼叫 unlock()，瀏覽器先容許手勢觸發聲音。音效由 Web Audio 合成。animation 設為 false 或裝置開啟減少動態效果時，選單會即時顯示。

### 自訂介面

如只需要辨識手勢，可以直接訂閱事件。

```ts
const panel = document.querySelector<HTMLElement>('#quick-menu')!
const off = input.on('menuOpen', () => { panel.hidden = false })
input.on('menuClose', () => { panel.hidden = true })
// 呼叫 off() 取消單一訂閱
```

| 事件 | 觸發條件 |
| --- | --- |
| point / dwell | 僅伸直食指 / 指向同一位置約 950 ms |
| openPalm / fist | 四指伸直 / 握拳 |
| twoFingers / swipeDown | 食指和中指伸直 / 保持雙指向下掃 |
| menuOpen / menuClose | 單手食指中指並攏向下掃 / 單掌左右橫掃 |
| swipeLeft / swipeRight | 雙指或張開手掌水平移動 |
| pinch / drag / click | 捏合 / 捏合後移動 / 未拖曳並正常放開 |
| rotate | 張開手掌轉動，value 為相對起始角度嘅弧度 |
| zoom | 兩隻手掌同時打開，value 為兩掌距離相對起始值嘅倍數 |
| pointer / lost | 每隻手每幀更新 / 追蹤中斷或停止 |

除 menuOpen、menuClose、swipe、click、pointer、lost 及 frame 外，持續手勢會先觸發一次事件名，再依序發出 :start、:move、:end。每隻手可獨立觸發，第一隻持續追蹤嘅手 primary 為 true。事件帶有 name、hand、hands、primary、value、time、aspect、cancelled。追蹤中斷時 :end 的 cancelled 為 true，唔好當成完成操作。使用事件自行處理 click 時，避免同時開啟相同目標嘅自動點擊。

### 3. 直接讀取資料

```ts
input.on('frame', ({hands, time}) => {
  for (const hand of hands) {
    const raw = hand.landmarks[8]
    const screen = hand.cursor
    // 用 screen.x * innerWidth 和 screen.y * innerHeight 定位
    console.log(time, hand.id, hand.side, raw, screen)
  }
})
```

time 為毫秒。landmarks 為每隻手 21 個 MediaPipe 標記點，x/y 由左上角起，通常在 0 到 1 之間。z 表示相對深度。cursor 為平滑及邊緣映射後嘅座標。score 係左右手分類分數，唔係手勢準確率。id 透過手腕距離和左右手估計，雙手交疊時可能交換。原始影像唔會上載。

### 4. 自訂規則、姿勢範本及插件

```ts
import { pose, matchPose } from 'beyond-reality-online'

const remove = input.use(engine => engine.registerGesture('rock', h =>
  h.index.extended && h.pinky.extended &&
  !h.middle.extended && !h.ring.extended
))
input.on('rock', open)

const capture = input.on('frame', frame => {
  if (!frame.hands.length) return
  const sample = pose(frame.hands[0], frame.aspect)
  input.registerGesture('myShape', matchPose(sample, 0.19))
  capture()
})
```

註冊名稱要以英文字母開頭，唔可以同內置事件同名。rule 每幀執行，連續符合約 65 ms 後觸發。remove() 移除規則。姿勢範本會對手腕位置及手掌尺寸正規化，再比較 2D 座標均方根誤差。誤差容許值越細越嚴格。此功能只比對靜態手勢，未包含訓練時序模型。

## 設定及測試資料

| Motion 選項 | 預設 | 用途 |
| --- | --- | --- |
| maxHands | 2 | 1 或 2 |
| mirror | true | 水平鏡像座標 |
| margin | 0.12 | 兩邊縮細活動範圍，0 至 0.4 |
| smoothing | 0.55 | 越高越平滑，亦會增加延遲 |
| pinch | 0.32 | 指尖距離相對掌寬門檻 |
| dwellMs | 950 | 停留時間 |
| minScore | 0 | 左右手分類分數下限 |
| fps | 30 | 目標處理幀率上限，視硬件而定 |
| camera | 960 × 540 偏好 | MediaTrackConstraints |
| assets | /bro | 本機模型資源路徑 |
| onError | 無 | 啟動後追蹤錯誤處理器，啟動失敗請 catch start() |

stop() 釋放鏡頭和模型，保留訂閱以便再開。destroy() 亦會解除自動游標。on、registerGesture 和 sequence 都會回傳清理函式。

純資料處理可直接使用 new Engine()，逐幀呼叫 feed(samples, timeMs, width / height)。每個 Sample 包含 landmarks、side（Left / Right / Unknown）同 score，座標由呼叫端決定方向。無手時必須送入空陣列，重播前呼叫 reset()。毋須開鏡頭或載入模型。

## 授權

原創程式碼使用 MIT。模型、WASM 及其他第三方資源請參閱 THIRD-PARTY.md。

### 短動作錄製

```ts
import { sampleMotion, matchMotion, type MotionSample } from 'beyond-reality-online'

const frames: MotionSample[] = []
let id = -1
const finish = input.on('frame', f => {
  const h = f.hands[0]
  if (!h || h.id !== id) frames.length = 0
  if (h) {
    id = h.id
    frames.push(sampleMotion(h, f))
  }
})
setTimeout(() => {
  finish()
  try {
    input.registerGesture('wave', matchMotion(frames))
    input.on('wave', open)
  } catch {
    console.warn('請將手掌移動遠一點，保持手掌入鏡再試')
  }
}, 1400)
```

matchMotion 以手掌起點作基準，同時比較相對路徑同指形。錄製時間須為 350 至 4000 ms，最少五幀，掌心位移至少約畫面高度 14%。會比對約 0.8、1 及 1.2 倍時長嘅範本，無需訓練大型模型。只移動手指請使用 matchPose。兩者均屬實驗功能。

## 互動教學 / Interactive tutorial

### 內置介面

```ts
import { Motion } from 'beyond-reality-online'

const motion = new Motion()
document.querySelector('#learn')!.addEventListener('click', async () => {
  const result = await motion.startTutorial({
    language: 'zh',     // 'en' | 'zh'
    background: 'garden', // 'garden' | 'camera'
    gardenUrl: './garden.png', // 自選本機背景圖
    sound: true,
    onPreferences: prefs => console.log(prefs.language)
  })
  if (result === 'completed') motion.enablePointer()
})
```

教學介面使用原生 dialog、Shadow DOM 同 Three.js。呼叫 startTutorial 時先載入 3D 模組。開啟介面後，要按「啟用鏡頭」先會要求權限。已經啟動嘅鏡頭可直接重用。無 WebGL 時會提供文字指引，實際追蹤仍需要瀏覽器支援 MediaPipe。自訂背景可省略，預設顯示漸層。網站有提供浮空庭園插畫。

- 成功回傳 'completed'，保留追蹤，開發者決定進入咩介面。跳過或 Escape 回傳 'skipped'，會釋放教學啟動嘅鏡頭，原本已在運作嘅鏡頭會保持啟用。F2 一律停止鏡頭。
- 可傳入 signal 取消教學。唔好同時啟動多個教學。呼叫期間 motion.tutorialActive 為 true，輸入幀會轉交獨立練習引擎，避免觸發原本網站嘅按鈕同自訂規則。
- 重播時可重新呼叫 startTutorial。是否記住進度由網站決定，SDK 唔會寫入 localStorage。音效受瀏覽器自動播放限制，系統減少動態效果設定會停用震動、粒子及連續動畫。

### 自訂畫面 / Headless engine

```ts
import { createTutorial, Motion } from 'beyond-reality-online'

const tracker = new Motion()
const lesson = createTutorial(tracker, {
  hit(zone, cursor) {
    const x = zone === 'source' ? 0.56 : 0.79
    return Math.hypot(cursor.x - x, cursor.y - 0.49) < 0.07
  },
  onStep(step, index) { console.log(index + 1, step) },
  onGrab(held) { console.log('Holding', held) },
  onSuccess(step) { console.log('Passed', step) },
  onExit(result) { tracker.stop() }
})
document.querySelector('#start')!.addEventListener('click', async () => {
  await tracker.start()
  lesson.cameraReady()
})
document.querySelector('#skip')!.addEventListener('click', () => lesson.skip())
```

createTutorial 唔會繪圖或自動啟用鏡頭。開發者負責提供練習目標、進度顯示、鏡頭錯誤處理同資源釋放。步驟為 camera → palm → point → pinch → drag → swipe → dismiss → finish。指向、捏合及拖曳均檢查目標位置。放手或追蹤丟失會重設抓取狀態。可自訂 feedbackMs 決定成功提示長度。此模式直接訂閱傳入嘅引擎，建議獨立使用一個實例。

0.2.0 教學第七步由 fist 改為 dismiss。原有 fist、swipeDown 等通用事件仍然可以單獨訂閱。
