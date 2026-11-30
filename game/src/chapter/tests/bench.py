# The benchmark on all three settings (the page reloads between them), as Chris runs it: pause menu, Benchmark,
# "Run all three settings". Prints the table and writes <out>.json and a picture of the results.
#   python3 bench.py <page.html> <out-prefix> [W H]
import sys, time, json, os
from playwright.sync_api import sync_playwright
page, out = sys.argv[1], sys.argv[2]; Wd = int(sys.argv[3]) if len(sys.argv) > 3 else 1000; Ht = int(sys.argv[4]) if len(sys.argv) > 4 else 640
os.makedirs(os.path.dirname(out), exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    ctx = b.new_context(viewport={'width': Wd, 'height': Ht})
    ctx.add_init_script("""if(!sessionStorage.getItem('bt')){sessionStorage.setItem('bt','1');localStorage.setItem('eleven-altars.bench',JSON.stringify({queue:['laptop','ultra'],results:[]}));}""")
    pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda x: errs.append(str(x)))
    t0 = time.time(); pg.goto('file://' + page + '#bench-phone'); txt = ''
    while time.time() - t0 < 3600:
        time.sleep(10)
        try:
            txt = pg.evaluate("window.__benchText||''")
            if txt: break
        except Exception: pass
    print(round(time.time() - t0), 's'); print(txt)
    pg.screenshot(path=out + '_results.jpg', type='jpeg', quality=88)
    allr = pg.evaluate('window.__benchAll||null'); json.dump({'text': txt, 'all': allr, 'errors': errs}, open(out + '.json', 'w'), indent=1)
    print('errors', errs[:4]); b.close()
