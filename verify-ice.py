from playwright.sync_api import sync_playwright
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe', headless=True)
  page=b.new_page(viewport={'width':1200,'height':800}, reduced_motion='no-preference')
  page.on('pageerror', lambda e: print('PAGEERROR',e))
  page.add_init_script("""window.cues=[];
const anim=Element.prototype.animate;Element.prototype.animate=function(...args){if(this.classList.contains('player-ice-crack')){cues.push({kind:'crack',t:performance.now()});queueMicrotask(()=>document.documentElement.setAttribute('data-ice-cue','1'));}return anim.apply(this,args);};
const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...args){if(/player-ice-knockback|player-knockback-swoosh/.test(this.currentSrc||this.src)) cues.push({kind:(this.currentSrc||this.src).includes('ice')?'ice audio':'plain audio',t:performance.now()});return play.apply(this,args);};""")
  response=page.goto('http://127.0.0.1:5290/ice-knockback-review.html',wait_until='domcontentloaded',timeout=40000)
  assert response.status==200
  page.get_by_text('Frozen Lake',exact=True).first.wait_for(timeout=30000)
  turn=page.get_by_role('button',name='End Turn',exact=False).first
  print('initial',page.locator('body').inner_text()[-850:])
  page.keyboard.press('Shift')
  print('fixture prep',page.evaluate('window.iceFixture'))
  for i in range(4):
    page.get_by_role('button',name='Take the hit').click()
    try:
      page.wait_for_function("document.documentElement.dataset.iceCue === '1'",timeout=3600)
      page.locator('.player-ice-crack').evaluate('(el) => el.getAnimations().forEach(a => {a.pause();a.currentTime=55})')
      page.screenshot(path='ice-on-impact.png',timeout=5000)
      break
    except Exception:
      print('turn',i+1,page.evaluate('window.cues'),page.evaluate('window.iceFixture'))
  cues=page.evaluate('window.cues')
  print('cues',cues)
  print('svg ',page.locator('.player-ice-crack').count())
  assert len([x for x in cues if x['kind']=='crack'])==1
  assert len([x for x in cues if x['kind']=='ice audio'])==1
  assert abs(next(x['t'] for x in cues if x['kind']=='crack')-next(x['t'] for x in cues if x['kind']=='ice audio')) < 30
  print('Verified actual battle with one synchronous shatter')
  b.close()
