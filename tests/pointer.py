"""DOM integration test for the installed SDK or library/dist. Run after npm run build."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
import sys

dist = Path(sys.argv[1] if len(sys.argv)>1 else "library/dist")
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which("chromium"))
    page=b.new_page(viewport={"width":800,"height":600})
    def route(r):
        name=r.request.url.split('/')[-1]
        if name.endswith('.js'):
            r.fulfill(path=str(dist/name),content_type="text/javascript")
        else:
            r.fulfill(content_type="text/html",body='<button style="position:fixed;inset:20% 30% 50% 32%">Test</button>')
    page.route('https://bro.test/**',route)
    page.goto('https://bro.test/')
    log=page.evaluate("""async()=>{
        const {Motion}=await import('./index.js')
        const motion=new Motion({margin:0,smoothing:0})
        const button=document.querySelector('button')
        const events=[]
        for(const key of ['click','pointerdown','pointerup','pointercancel']){
            button.addEventListener(key,()=>events.push(key))
        }
        let t=0
        function feed(pinch,x=0) {
            const p=Array.from({length:21},()=>({x:.5+x,y:.7}))
            p[0].y=.79
            for(let i=0;i<4;i++)for(let j=0;j<4;j++){
                p[5+4*i+j]={x:.45+i*.06+x,y:.58-.07*j}
            }
            p[4]={x:(pinch?.46:.2)+x,y:.37}
            motion.feed([{landmarks:p,side:'Right',score:1}],t+=66)
        }
        const dispose=motion.enablePointer()
        feed(false);feed(true);feed(true);feed(false)
        feed(true);feed(true);feed(true,.12);feed(false,.12)
        feed(true);feed(true);motion.feed([],t+=66)
        dispose();feed(true);feed(true);feed(false)
        return events
    }""")
    assert log==['pointerdown','pointerup','click','pointerdown','pointerup','pointerdown','pointercancel'],log
    print('Passed DOM pinch, click, drag suppression, tracking loss and disposal')
    b.close()
