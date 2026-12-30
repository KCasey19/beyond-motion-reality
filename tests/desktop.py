"""Smoke tests for built desktop. Use a local server, Python Playwright and Chromium.
Optionally pass a path to a pointing hand image to exercise real model inference.
"""
import base64
import os
import shutil
import sys

from playwright.sync_api import sync_playwright

url = os.getenv("BRO_URL", "http://127.0.0.1:4173/")
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which("chromium"),args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(reduced_motion="reduce",viewport={"width": 1280,"height": 800})
    errors = []
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.set_default_timeout(6500)
    page.add_init_script("localStorage.setItem('bro.lessonSeen','yes');localStorage.setItem('bro.beta.lessonSeen','yes')")
    page.goto(url+'#desktop')
    page.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    page.context.set_offline(True)
    page.reload()
    assert page.title().startswith("BRO")
    def button(label):
        page.get_by_role("button",name=label,exact=True).last.click()
    def launch(group,name):
        page.locator('.bro-menu').wait_for(state='attached')
        if not page.locator('.bro-menu').is_visible():
            page.mouse.move(5,250)
            page.evaluate('document.activeElement.blur()')
            page.keyboard.press('Space')
        path=[['space'],['player','items'],['space','play'],['learn','gestures'],['learn','developer'],['system']][group]
        for part in path:
            page.locator('.bro-menu [data-id="'+part+'"]').click()
        page.locator(".bro-list button").filter(has_text=name).first.click()
        page.locator(".pane").last.wait_for()
    def close():
        page.locator(".pane").last.locator("header button").click()

    launch(1,"計算機")
    for key in ["7","×","6","="]:
        button(key)
    assert page.locator(".result").inner_text().strip()=="42"
    box=page.locator(".pane").bounding_box()
    page.mouse.move(box["x"]+130,box["y"]+25)
    page.mouse.down()
    page.mouse.move(190,126,steps=8)
    page.mouse.up()
    assert page.locator(".pane").bounding_box()["x"]<130
    launch(1,"記事簿")
    assert page.locator(".pane").count()==2
    page.locator("textarea").fill("BRO")
    button("虛擬鍵盤")
    button("X")
    assert page.locator(".note").input_value()=="BROX"
    page.reload()
    launch(1,"記事簿")
    assert page.locator(".note").input_value()=="BROX"
    close()
    for group,app in [(0,"個人檔案"),(1,"音樂播放器"),(1,"時鐘"),(2,"立體模型"),(2,"光點挑戰"),(2,"自訂應用"),(3,"操作教學"),(3,"手勢編輯器"),(4,"快速入門"),(4,"程式範例"),(4,"開發介面"),(5,"控制設定"),(5,"鏡頭顯示"),(5,"關於")]:
        launch(group,app)
        if app=="音樂播放器":
            button("播放")
            button("下一首")
            button("暫停")
        if app=="光點挑戰":
            button("開始挑戰")
            button("光點")
            assert "得分 1" in page.locator(".content").inner_text()
        if app=="手勢編輯器":
            button("套用手指規則")
            button("清除綁定")
        close()
    page.evaluate("""()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('denied','NotAllowedError')}}""")
    page.mouse.move(610,1)
    button("手勢")
    assert "未獲" in page.locator(".notice").inner_text()
    button("手動")
    print("Passed desktop, tools, persistence, multiple windows, offline reload and permission denial")
    if len(sys.argv)>1:
        data=base64.b64encode(open(sys.argv[1],"rb").read()).decode("ascii")
        page.evaluate("""async url=>{
            const img=new Image();img.src=url;await img.decode()
            const canvas=document.createElement('canvas')
            canvas.width=img.width;canvas.height=img.height
            const ctx=canvas.getContext('2d')
            setInterval(()=>ctx.drawImage(img,0,0),50)
            navigator.mediaDevices.getUserMedia=async()=>window.testStream=canvas.captureStream(20)
        }""","data:image/jpeg;base64,"+data)
        launch(3,"追蹤測試")
        button("啟用鏡頭並保留滑鼠")
        page.wait_for_function("document.querySelector('pre')?.innerText.includes('dwell')",timeout=25000)
        print("Offline model result",page.locator("pre").inner_text())
        page.mouse.move(610,1)
        button("手動")
        assert page.evaluate("!testStream.active")
        print("Passed camera shutdown")
    assert not errors,errors
    browser.close()
