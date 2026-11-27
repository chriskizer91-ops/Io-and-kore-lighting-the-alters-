import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ctx=b.new_context(viewport={'width':960,'height':600})
    ctx.add_init_script("""localStorage.setItem('eleven-altars.progress', JSON.stringify({learned:['moonstep','lantern'],kindled:[5,7]}))""")
    pg=ctx.new_page(); e=[]; pg.on('pageerror',lambda x:e.append(str(x)))
    pg.goto('file:///home/claude/moonwood/dist/index.html#auto-laptop'); pg.wait_for_function('window.__G && window.__G().S.started',timeout=560000)
    print(pg.evaluate("(()=>{const g=__G(); return {kindled:g.altars.list.filter(a=>a.kindled).map(a=>a.name), learned:g.progress().learned, chip:document.querySelector('#cdRite').textContent}})()"))
    pg.evaluate("(()=>{const g=__G(); g.player.pos.set(40,g.world.h(40,-480)+0.1,-480); g.S.spell='lantern';})()"); time.sleep(1.5)
    pg.keyboard.press('KeyT'); time.sleep(4); pg.screenshot(path='/home/claude/shots/sp_lantern2.png')
    print('toast:', pg.evaluate("document.querySelector('#toast').textContent"), 'errors', e[:4]); b.close()
