"""Validate the spatial interface in the website and a standalone library consumer."""
import os
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

url = os.getenv("BRO_URL", "http://127.0.0.1:4173/")
dist = Path(os.getenv("BRO_DIST", "library/dist"))
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width": 1366, "height": 810}, service_workers='block')
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.set_default_timeout(8000)
    page.add_init_script("""
        localStorage.setItem('bro.lessonSeen','yes')
        localStorage.setItem('bro.beta.lessonSeen','yes')
        window.notes = 0
        const create = AudioContext.prototype.createOscillator
        AudioContext.prototype.createOscillator = function() {
            window.notes++
            return create.call(this)
        }
    """)
    page.goto(url + '#desktop')
    menu = page.locator('.bro-menu')
    menu.wait_for(state='attached')
    assert not menu.is_visible()
    page.keyboard.press('Space')
    menu.wait_for()
    page.wait_for_timeout(880)
    assert page.evaluate("notes>10")
    assert menu.locator('.bro-slot').count() == 12
    assert menu.locator('.bro-rail button').count() == 5
    assert menu.locator('.bro-title').inner_text() == '雙指下掃'
    items = menu.locator('[data-id=items]')
    items.hover()
    page.wait_for_timeout(150)
    assert items.get_attribute('aria-pressed') == 'false'
    page.wait_for_function("document.querySelector('[data-id=items]').ariaPressed==='true'")
    page.wait_for_timeout(450)
    assert menu.locator('.bro-title').inner_text() == '音樂播放器'
    assert not page.locator('.pane').count()
    page.keyboard.press('Escape')
    assert not menu.is_visible()
    page.mouse.move(200, 180)
    page.mouse.down()
    page.mouse.move(200, 420, steps=8)
    page.mouse.up()
    menu.wait_for()
    page.wait_for_timeout(880)
    page.keyboard.press('-')
    page.keyboard.press('-')
    box = menu.bounding_box()
    icon = menu.locator('[data-id=player]').bounding_box()
    page.mouse.move(icon['x'] + 20, icon['y'] + 20)
    page.mouse.down()
    page.mouse.move(icon['x'] + 130, icon['y'] + 10, steps=8)
    page.mouse.up()
    assert menu.bounding_box()['x'] > box['x'] + 90
    page.mouse.wheel(0, -110)
    page.wait_for_timeout(200)
    assert menu.bounding_box()['width'] > box['width']
    page.set_viewport_size({'width': 390, 'height': 844})
    box = menu.bounding_box()
    assert box['x'] >= 0 and box['x'] + box['width'] <= 390
    assert box['y'] >= 0 and box['y'] + box['height'] <= 844
    page.set_viewport_size({'width': 1366, 'height': 810})
    menu.locator('[data-id=world]').click()
    menu.locator('[data-id=scene2]').click()
    page.wait_for_function("document.querySelector('.desktop.scenic')!=null")
    page.reload()
    page.locator('.desktop.scenic').wait_for()
    assert 'castle.png' in page.locator('.desktop').get_attribute('style')
    page.mouse.move(500, 1)
    page.get_by_role('button', name='靜音', exact=True).click()
    count = page.evaluate('notes')
    page.keyboard.press('Space')
    page.wait_for_timeout(900)
    assert count == page.evaluate('notes')
    print('Desktop menu, hover, drag, sizing, sound controls and saved scene passed')

    def route(r):
        name = r.request.url.split('/')[-1]
        if name.endswith('.js'):
            r.fulfill(path=str(dist / name), content_type='text/javascript')
        else:
            r.fulfill(body='<body></body>', content_type='text/html')
    page.route('https://bro.test/**', route)
    page.goto('https://bro.test/')
    page.evaluate("""async ()=>{
        const {SpatialMenu, Motion} = await import('./index.js')
        const motion = new Motion({margin:0,smoothing:0})
        const menu = new SpatialMenu({
            items:[{id:'root',label:'Custom',children:[{id:'new',label:'<i>Safe</i>'}]}],
            sound:false,animation:false,onSelect:item=>window.selected=item.id
        })
        motion.enablePointer()
        menu.bind(motion)
        let t=0
        function hand(type,x,y,side='Right'){
            const p=Array.from({length:21},()=>({x,y:y+.38}))
            p[0].y=y+.435
            for(let i=0;i<4;i++)for(let j=0;j<4;j++){
                p[5+4*i+j]={x:x+i*.065,y:y+(i<(type==='two'?2:4)?.225-.075*j:[.225,.155,.225,.285][j])}
            }
            p[4]=type==='two'?{x:x+.12,y:y+.28}:{x:x+(type==='pinch'?.02:-.15),y}
            return {landmarks:p,side,score:.99}
        }
        function feed(...args){motion.feed(args,t+=80)}
        feed(hand('two',.4,.18))
        feed(hand('two',.4,.42))
        const row=document.querySelector('.bro-list button')
        if(!menu.visible||row.querySelector('i'))throw Error('Summon or text escaping failed')
        const rect=row.getBoundingClientRect()
        const x=(rect.left+rect.width/2)/innerWidth,y=(rect.top+rect.height/2)/innerHeight
        feed(hand('palm',x,y))
        feed(hand('pinch',x,y))
        feed(hand('pinch',x,y))
        feed(hand('palm',x,y))
        if(window.selected!=='new')throw Error('Pinch failed')
        for(let i=0;i<4;i++)feed(hand('palm',.3,.45),hand('palm',.6,.45,'Left'))
        feed(hand('palm',.21,.45),hand('palm',.69,.45,'Left'))
        if(menu.zoom<1.4||!menu.visible)throw Error('Zoom failed')
        menu.destroy()
        feed(hand('palm',.4,.4))
        motion.destroy()
        if(document.querySelector('.bro-menu'))throw Error('Leaked menu')
    }""")
    assert not errors, errors
    print('Standalone Motion + SpatialMenu, pinch activation, zoom and cleanup passed')
    browser.close()
