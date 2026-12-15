"""Verify every gallery toggle and the comparison overlay without a WebGL context."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'))
    p=browser.new_page(viewport={'width':844,'height':390})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(os.getenv('LAB','http://127.0.0.1:8889/assets/temple/')+'../../temple/report/')
    buttons=p.locator('button')
    assert buttons.count()==16
    for button in buttons.all():
        button.click()
        p.evaluate("Promise.all(Array.from(document.images,img=>img.decode()))")
        assert p.locator('[aria-pressed=true]').count()==1
    p.get_by_text('Сравнить сетки').click()
    assert p.locator('#compare').is_visible()
    p.locator('input').fill('75')
    assert '25%' in p.locator('#compare').evaluate('img=>img.style.clipPath')
    assert not errors,errors
    print('16 views and comparison slider passed')
