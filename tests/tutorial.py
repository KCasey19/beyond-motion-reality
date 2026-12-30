"""Exercise the built-in lesson with a synthetic camera and prerecorded landmark patterns."""
import os,shutil
from playwright.sync_api import sync_playwright
url=os.environ.get('BRO_URL','http://127.0.0.1:4173/')
stub="""
export const FilesetResolver={forVisionTasks(){}}
export const HandLandmarker={createFromOptions:()=>({
 close(){},detectForVideo(){
 const [type,x,y]=window.testPose
 if(!type)return {landmarks:[],handedness:[]}
 const point=(a,b)=>({x:1-(a+x),y:b+y,z:0})
 const p=Array.from({length:21},()=>point(.5,.7))
 p[0]=point(.5,.76)
 const straight={point:1,two:2,palm:4,fist:0,pinch:4}[type]
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  const dx=[-.09,0,.065,.125][i]
  p[5+i*4+j]=point(.5+dx,i<straight?.55-.075*j:[.55,.48,.55,.61][j])
 }
 p[3]=point(.37,.64)
 p[4]=type==='pinch'?point(.43,.34):['fist','two'].includes(type)?point(.54,.6):point(.26,.55)
 return {landmarks:[p],handedness:[[{categoryName:'Left',score:.99}]]}
 }
})}
"""
with sync_playwright() as playwright:
    browser=playwright.chromium.launch(executable_path=shutil.which("chromium"),args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1280,'height':800},service_workers='block',reduced_motion='reduce')
    page.set_default_timeout(16000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/vision_bundle-*.js',lambda r:r.fulfill(content_type="text/javascript",body=stub))
    page.add_init_script("""
    window.testPose=[null,0,0]
    window.calls=0
    navigator.mediaDevices.getUserMedia=async()=>{
      if(++calls===1)throw new DOMException('denied','NotAllowedError')
      const c=document.createElement('canvas')
      c.width=640;c.height=480
      const ctx=c.getContext('2d');ctx.fillStyle='#346599'
      setInterval(()=>ctx.fillRect(0,0,c.width,c.height),30)
      return window.stream=c.captureStream(30)
    }
    """)
    def step(n):
        page.locator('dialog .rail .current i').filter(has_text='0'+str(n)).wait_for()
        print('Step',n)
    def pose(hand,dx=0,dy=0):
        page.evaluate("p=>{window.testPose=p}",[hand,.1356+dx,.1674+dy])
    page.goto(url)
    step(1)
    assert page.evaluate('calls')==0
    page.locator('dialog .start').click()
    page.locator('dialog .error').filter(has_text='允許').wait_for()
    page.locator('dialog .cam').click()
    page.locator('dialog .start').click()
    step(2)
    pose('palm')
    step(3)
    pose('point')
    step(4)
    pose('pinch')
    page.locator('dialog .grabbed').wait_for()
    pose('point')
    step(5)
    pose('pinch')
    page.locator('dialog .grabbed').wait_for()
    pose(None)
    page.locator('dialog .grabbed').wait_for(state='detached')
    step(5)
    pose('point')
    page.wait_for_timeout(260)
    pose('pinch')
    page.locator('dialog .grabbed').wait_for()
    pose('pinch',.175)
    page.wait_for_timeout(480)
    if os.getenv('BRO_CAPTURE'):page.screenshot(path='drag.png')
    pose('point',.175)
    step(6)
    for _ in range(8):
        pose('two',0,-.25)
        page.wait_for_timeout(160)
        pose('two',0,.0)
        page.wait_for_timeout(250)
        if page.locator('dialog .menu').is_visible():break
    step(7)
    pose('fist')
    page.wait_for_timeout(400)
    step(7)
    for _ in range(6):
        pose('palm',-.25)
        page.wait_for_timeout(160)
        pose('palm')
        page.wait_for_timeout(250)
        if page.locator('dialog .menu').is_hidden():break
    step(8)
    pose(None)
    menu=page.locator('.bro-menu')
    menu.wait_for(state='attached')
    assert not menu.is_visible()
    pose('palm')
    page.wait_for_timeout(450)
    assert not menu.is_visible()
    for _ in range(4):
        pose('two',0,-.23)
        page.wait_for_timeout(160)
        pose('two')
        page.wait_for_timeout(200)
        if menu.is_visible():break
    menu.wait_for()
    pose('fist')
    page.wait_for_timeout(750)
    assert menu.is_visible()
    for _ in range(4):
        pose('palm')
        page.wait_for_timeout(160)
        pose('palm',-.22)
        page.wait_for_timeout(200)
        if not menu.is_visible():break
    menu.wait_for(state='hidden')
    pose(None)
    page.mouse.move(600,799)
    assert page.evaluate('calls===2&&stream.active')
    page.get_by_role('button',name='重播教學').click()
    step(2)
    page.locator('dialog .skip').click()
    assert page.evaluate('calls===2&&stream.active')
    page.keyboard.press('F2')
    assert page.evaluate('!stream.active')
    page.reload()
    page.locator('.replay').click()
    step(1)
    page.locator('dialog .skip').click()
    page.reload()
    page.locator('.launch').wait_for()
    assert page.locator('dialog').count()==0
    assert not errors,errors
    browser.close()
    print('Tutorial passed, including lost tracking, retry, handoff, replay and skip')
