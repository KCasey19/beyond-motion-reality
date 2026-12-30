"""Exercise both project paths in an otherwise empty browser."""
from playwright.sync_api import sync_playwright

import shutil,sys
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which("chromium"))
    page=browser.new_page(viewport={"width":1366,"height":810})
    page.set_default_timeout(20000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    root=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:4173/'
    def click(label):
        page.get_by_role('button',name=label,exact=True).first.click()
    page.goto(root)
    page.locator('dialog .skip, .launch').first.wait_for()
    if page.locator('dialog .skip').count():
        page.locator('dialog .skip').click()
    page.locator('.launch').wait_for()
    assert 'STABLE' in page.locator('.edition').inner_text()
    page.screenshot(path='portal-check.png')
    click('English')
    page.get_by_text('Launch BRO').wait_for()
    page.locator('input').check()
    click('Launch BRO')
    page.locator('.bro-menu').wait_for(state='attached')
    assert not page.locator('.bro-menu').is_visible()
    page.keyboard.press('Space')
    page.locator('.bro-branch').get_by_text('Skills').wait_for()
    page.reload()
    page.locator('.bro-menu').wait_for(state='attached')
    assert not page.locator('.bro-menu').is_visible()
    page.keyboard.press('Space')
    page.locator('.bro-branch').get_by_text('Skills').wait_for()
    page.screenshot(path='desktop-check.png')
    page.mouse.move(520,1)
    click('Home')
    page.get_by_text('Launch BRO').wait_for()
    print('Stable bilingual portal OK')
    if len(sys.argv)>1:
        page.goto(root+'beta/')
        page.locator('dialog .skip').click()
        page.locator('.launch').wait_for()
        assert 'BETA' in page.locator('.edition').inner_text()
        click('進入桌面')
        page.locator('.bro-menu').wait_for(state='attached')
        page.keyboard.press('Space')
        page.locator('.bro-leaves').get_by_text('雙指下掃').wait_for()
        print('Beta separated OK')
    assert not errors,errors
    browser.close()
