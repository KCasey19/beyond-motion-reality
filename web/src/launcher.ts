import { type MenuItem } from 'beyond-reality-online'
import { apps, type Key } from './shared'
import { tr } from './locale'

// Filled, single-colour glyphs inherit the reversed colours of the selected badge.
const paths = {
  person: 'M8 5Q12 1 16 5V11L14 14V16L22 19V22H2V19L10 16V14L8 11Z',
  people:
    'M9 5Q12 2 15 5V10L13 13V15L19 18V21H5V18L11 15V13L9 10ZM2 9Q4 5 7 8V13L6 14L8 15L4 17V20H0V17L4 15ZM22 9Q20 5 17 8V13L18 14L16 15L20 17V20H24V17L20 15Z',
  talk: 'M1 4H17V14H8L4 18V14H1ZM18 8H23V18H20V21L16 18H9V15H18Z',
  map: 'M12 2A6 6 0 0 0 6 8Q6 12 12 19Q18 12 18 8A6 6 0 0 0 12 2M12 6A2 2 0 1 1 12 10A2 2 0 1 1 12 6M5 16H8L11 20H13L16 16H19L23 22H1Z',
  gear: 'M10 1H14L15 4L17 5L20 4L22 7L20 10L21 11L24 12L23 15L20 16L19 18L20 20L17 22L15 20L14 21L14 24H10L9 21L7 20L4 22L2 19L4 16L3 15L0 14V11L3 10L4 8L2 5L5 3L8 5L9 4ZM12 8A4 4 0 1 0 12 16A4 4 0 1 0 12 8',
  bag: 'M4 7H20L22 22H2ZM7 6V4Q12 -1 17 4V6H15V5Q12 2 9 5V6Z',
  helmet: 'M3 19V10A9 9 0 0 1 21 10V19L16 23V16L19 13L13 14L12 19L11 14L5 13L8 16V23Z',
  shirt: 'M1 7L8 2Q12 8 16 2L23 7L20 13L17 11V22H7V11L4 13Z',
  swords:
    'M2 1L7 3L18 15L20 13L22 15L19 18L23 21L21 23L17 19L14 22L12 20L15 17L3 6ZM22 1L21 6L15 12L12 9L17 3ZM9 12L12 15L9 18L11 20L9 22L6 19L3 23L1 21L5 17L2 14L4 12L7 15Z',
  sword: 'M12 0L15 5L14 16H18V18H13V23H11V18H6V16H10L9 5Z',
  track:
    'M4 3Q0 5 5 14L10 12Q10 1 4 3M6 16L10 14L11 18L8 19ZM19 6Q23 8 18 17L13 15Q13 4 19 6M17 19L13 17L12 21L15 22Z',
  pinch: 'M3 13L6 11L9 14V4Q11 1 12 4V10L20 11L21 16L17 23H9ZM15 3H22V9H19V6H15Z',
  move: 'M0 12L6 6V10H18V6L24 12L18 18V14H6V18Z',
  zoom: 'M0 12L6 6V10H10V14H6V18ZM24 12L18 6V10H14V14H18V18Z',
  music: 'M8 4L22 1V17A4 4 0 1 1 19 13V7L11 9V19A4 4 0 1 1 8 15Z',
  notes: 'M4 2H20V22H4ZM7 6V8H17V6ZM7 11V13H17V11ZM7 16V18H13V16Z',
  clock: 'M12 1A11 11 0 1 1 12 23A11 11 0 1 1 12 1M11 4V13L17 16L18 14L13 11V4Z',
  grid: 'M2 2H11V11H2ZM13 2H22V11H13ZM2 13H11V22H2ZM13 13H22V22H13Z',
  view: 'M1 5H17V19H1ZM18 10L24 6V18L18 14Z',
  cube: 'M12 1L22 6L12 11L2 6ZM2 8L11 13V23L2 18ZM22 8L13 13V23L22 18Z',
  scene: 'M1 21L8 8L13 16L17 11L24 21ZM17 2A3 3 0 1 1 17 8A3 3 0 1 1 17 2',
  book: 'M1 3Q6 2 11 6V22Q7 18 1 19ZM23 3Q18 2 13 6V22Q17 18 23 19Z',
}
type Icon = keyof typeof paths
function icon(id: Icon) {
  return () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 24 24')
    const path = document.createElementNS(svg.namespaceURI, 'path')
    path.setAttribute('fill-rule', 'evenodd')
    path.setAttribute('d', paths[id])
    svg.append(path)
    return svg
  }
}
export const scenes = () => [
  tr('純白空間', 'White Space'),
  tr('浮空庭園', 'Sky Garden'),
  tr('浮空城', 'Floating Castle'),
  tr('星夜之境', 'Night Realm'),
  tr('實景', 'Reality'),
]
function item(id: string, label: string, symbol: Icon, description?: string): MenuItem {
  return { id, label, icon: icon(symbol), description }
}
function app(id: Key, symbol: Icon, description?: string) {
  return item(
    id,
    apps[id][0],
    symbol,
    description ?? tr('捏合再放開，或點擊開啟。', 'Pinch and release or click to open.'),
  )
}
function branch(
  id: string,
  label: string,
  symbol: Icon,
  children: MenuItem[],
  preferred = 0,
): MenuItem {
  return { ...item(id, label, symbol), children, preferred }
}
export function menuItems(): MenuItem[] {
  const skills = [
    item(
      'guide',
      tr('雙手縮放', 'Zoom'),
      'zoom',
      tr(
        '張開雙手。\n雙掌拉開放大選單，\n靠近就縮細。\n亦可用滑鼠滾輪。',
        'Show both palms. Spread them apart to enlarge the menu or bring them closer to shrink it.',
      ),
    ),
    item(
      'lab',
      tr('追蹤', 'Tracking'),
      'track',
      tr(
        '將整隻手放入鏡頭。\n開啟追蹤測試，\n查看關節位置同\n辨識到嘅手勢。',
        'Keep your hand in view. Open the tracking lab to inspect landmarks and gestures.',
      ),
    ),
    item(
      'guide',
      tr('單指指向', 'Point'),
      'sword',
      tr(
        '伸出食指移動游標。\n喺選項上停留 0.4 秒，\n就可以展開子選單。',
        'Point to move the cursor. Hold over a category for 0.4 seconds to expand it.',
      ),
    ),
    item(
      'guide',
      tr('雙指下掃', 'Twin swipe'),
      'swords',
      tr(
        '食指同中指伸直並攏，\n收起其餘手指，\n快速向下掃開啟選單。\n亦可按空白鍵。',
        'Hold your index and middle fingers together. Curl the rest and sweep down to open the menu. Space also works.',
      ),
    ),
    item(
      'guide',
      tr('捏合', 'Pinch'),
      'pinch',
      tr(
        '將食指移到選項上。\n拇指同食指捏合，\n放開就可以確認。',
        'Point at an item. Touch your thumb and index finger together, then release to select.',
      ),
    ),
    item(
      'guide',
      tr('手掌橫掃', 'Palm swipe'),
      'move',
      tr(
        '張開一隻手掌。\n向左或向右快速橫掃，\n收起選單。',
        'Sweep one open palm left or right to close the menu.',
      ),
    ),
    item(
      'guide',
      tr('拖曳', 'Drag'),
      'pinch',
      tr(
        '捏住主選單圓形圖示，\n移動手掌，\n放開固定位置。',
        'Pinch a round menu icon, move your hand and release to reposition the menu.',
      ),
    ),
  ]
  const tools = [
    app('music', 'music'),
    app('notes', 'notes'),
    app('clock', 'clock'),
    app('calc', 'grid'),
    app('keys', 'grid'),
  ]
  return [
    branch(
      'player',
      tr('角色', 'Character'),
      'person',
      [
        branch('items', 'Items', 'bag', tools),
        branch('skills', 'Skills', 'helmet', skills, 3),
        branch('equipment', 'Equipment', 'shirt', [
          app('profile', 'person'),
          app('settings', 'gear'),
          app('view', 'view'),
        ]),
      ],
      1,
    ),
    branch('space', tr('我的空間', 'My space'), 'people', [
      app('profile', 'person'),
      branch('play', tr('遊樂場', 'Playground'), 'cube', [
        app('cube', 'cube'),
        app('game', 'swords'),
        app('custom', 'grid'),
      ]),
      app('custom', 'grid'),
    ]),
    branch('learn', tr('教學與開發', 'Learn & build'), 'talk', [
      branch('gestures', tr('手勢工作室', 'Gesture Studio'), 'pinch', [
        app('guide', 'book'),
        app('lab', 'track'),
        app('studio', 'pinch'),
      ]),
      branch('developer', tr('開發者文件', 'Developers'), 'book', [
        app('docs', 'book'),
        app('api', 'notes'),
        app('examples', 'grid'),
      ]),
      item('replay', tr('重播教學', 'Replay tutorial'), 'track'),
    ]),
    branch(
      'world',
      tr('切換背景', 'Backgrounds'),
      'map',
      scenes().map((label, i) =>
        item(
          'scene' + i,
          label,
          i === 4 ? 'view' : 'scene',
          i === 4
            ? tr(
                '使用已啟用嘅鏡頭做背景。鏡頭關閉時，先到設定啟用。',
                'Use a live camera background. Enable the camera first in settings.',
              )
            : tr(
                '切換桌面背景。\n選擇會儲存喺呢部裝置。',
                'Switch the desktop background. Your choice is saved locally.',
              ),
        ),
      ),
      3,
    ),
    branch(
      'system',
      tr('系統設定', 'System'),
      'gear',
      [
        item(
          'home',
          tr('首頁', 'Home'),
          'map',
          tr('關閉鏡頭，返回首頁。', 'Stop the camera and return home.'),
        ),
        app('about', 'book'),
        app('view', 'view'),
        app('settings', 'gear'),
      ],
      3,
    ),
  ]
}
// Paths for the six existing gesture-editor shortcuts.
export const groupPaths = [[1], [0, 0], [1, 1], [2, 0], [2, 1], [4]]
