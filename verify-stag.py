from playwright.sync_api import sync_playwright
url='http://127.0.0.1:5293/winterfall-stag-review.html'
moves=['Antler Charge','Winterfall Sweep','Lock the Plates','Avalanche Windup','Avalanche Slam','Iron Refit']
with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',headless=True)
  for width,height in [(1200,800),(375,667)]:
    page=browser.new_page(viewport={'width':width,'height':height})
    errors=[]
    page.on('pageerror', lambda e: errors.append(str(e)))
    assert page.goto(url,wait_until='domcontentloaded',timeout=40000).status==200
    idle=page.locator('.winterfall-stag-idle')
    idle.wait_for(timeout=20000)
    page.wait_for_function("document.querySelector('.winterfall-stag-idle').naturalWidth === 384")
    stage=page.get_by_role('region',name='Animation stage')
    for move in moves:
      page.get_by_role('button',name=move,exact=True).click()
      cue=page.locator('[data-winterfall-cue="'+move+'"]')
      cue.wait_for(timeout=4500)
      assert cue.evaluate("(el) => getComputedStyle(el).backgroundSize")=='400% 400%'
      bounds=cue.bounding_box()
      wrap=stage.bounding_box()
      assert bounds['x'] >= wrap['x']-1 and bounds['x']+bounds['width'] <= wrap['x']+wrap['width']+1, (bounds,wrap)
      if move=='Avalanche Slam':
        cue.evaluate("(el) => el.getAnimations().forEach(a => {a.pause();a.currentTime=290;})")
        page.screenshot(path='stag-slam-'+str(width)+'.png',timeout=5000)
      cue.wait_for(state='detached',timeout=3000)
    assert not errors, errors
    if width==1200:
      page.get_by_role('button',name='Fight the Iron Stag').click()
      page.locator('.dueling-table .winterfall-stag-idle').first.wait_for(timeout=15000)
      page.wait_for_function("!!document.querySelector('.table-end') && !document.querySelector('.table-end').closest('[inert]')",timeout=22000)
      page.locator('button.table-end').first.click(timeout=10000)
      page.locator('.dueling-table [data-winterfall-cue]').first.wait_for(timeout=10000)
      print('live combat rendered:',page.locator('.dueling-table [data-winterfall-cue]').first.get_attribute('data-winterfall-cue'))
    print('PASS',width)
    page.close()
  browser.close()
