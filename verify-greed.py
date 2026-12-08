from playwright.sync_api import sync_playwright
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',headless=True)
  for w,h in [(1400,780),(375,667)]:
    page=b.new_page(viewport={'width':w,'height':h})
    page.on('pageerror',lambda err:print('PAGE ERROR',err))
    page.goto('http://127.0.0.1:5294/greed-shelf-review.html',wait_until='domcontentloaded')
    shelf=page.get_by_role('list',name='World item stock');shelf.wait_for(timeout=22000)
    normal=page.get_by_role('list',name='Shop stock',exact=True)
    assert normal.locator('li').count()==5 and shelf.locator('li').count()==4
    for name in ['Apple','Tome of Regret','Realm Apple','Hex Box']:
      rect=shelf.get_by_role('button',name='Inspect '+name,exact=True).bounding_box()
      assert 0<=rect['x']<rect['x']+rect['width']<=w and 0<=rect['y']<rect['y']+rect['height']<=h,(name,rect)
    page.screenshot(path='greed-'+str(w)+'.png',timeout=6500)
    shelf.get_by_role('button',name='Inspect Tome of Regret',exact=True).click(timeout=8500)
    assert page.get_by_text('Rare world item',exact=True).is_visible()
    shelf.get_by_role('button',name='Buy Tome of Regret for 95 Gold',exact=True).click(timeout=8500)
    page.get_by_text('Bought: Tome of Regret',exact=True).wait_for()
    assert shelf.get_by_text('Sold',exact=True).count()==1 and normal.locator('li').count()==5
    print('Verified',w,h,': original five offers, four world items, real purchase and sold slot.')
    page.close()
