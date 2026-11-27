import time, os, json
from playwright.sync_api import sync_playwright
out='/home/claude/shots/ws4'; os.makedirs(out, exist_ok=True)
D=[ # id, opts, x, z, extra
 ('hexfloor',{},0,0,{}),
 ('dressed',{'stone':'violet','emblem':'moth'},0,0,{}),
 ('chapel',{},0,-0.95,{}),
 ('block',{'height':'low','stone':'violet'},0,-0.25,{}),
 ('skull',{'size':'medium'},0,-0.27,{}),
 ('jar',{'size':'large'},0.95,-0.22,{'turn':-20}),
 ('pot',{},-0.95,-0.28,{}),
 ('runner',{'color':'indigo','width':'medium'},0,0.2,{}),
 ('book',{},0.55,0.28,{'turn':-25}),
 ('books',{'count':'five','candle':'on'},-0.62,0.12,{'turn':18}),
 ('moonstone',{'count':'seven'},0.18,0.3,{}),
 ('bottle',{'color':'pink'},1.0,0.32,{}), ('bottle',{'color':'gold','size':'small'},1.15,0.18,{}),
 ('crystal',{'color':'amethyst','size':'medium'},1.2,-0.48,{}), ('crystal',{'color':'ice','size':'small'},-1.22,0.42,{}),
 ('candle',{'height':'tall','wax':'lilac','smoke':'on'},-1.15,-0.45,{}), ('candle',{'height':'medium','wax':'lilac'},-0.95,-0.52,{}),
 ('candle',{'height':'short','wax':'bone','dish':'brass'},-1.25,-0.15,{}), ('candle',{'height':'stub','wax':'plum','dish':'iron'},-0.35,0.42,{}),
 ('candle',{'height':'pillar','wax':'bone','smoke':'on'},1.18,-0.2,{}), ('candle',{'height':'short','wax':'lilac'},0.7,-0.5,{}),
 ('candle',{'height':'stub','wax':'rose','dish':'brass'},0.35,0.45,{}), ('candle',{'height':'medium','wax':'midnight'},-0.4,-0.5,{}),
 ('candle',{'height':'tall','wax':'bone'},0.42,-0.42,{}), ('candle',{'height':'short','wax':'green','dish':'iron'},-1.25,0.2,{}),
 ('lamp',{},-0.42,1.38,{}), ('lamp',{},0,1.5,{}), ('lamp',{},0.42,1.38,{}),
 ('cap',{'size':'large','color':'violet'},-1.95,0.55,{}), ('cap',{'size':'medium','color':'teal'},1.85,0.85,{}),
 ('cap',{'size':'giant','color':'green'},2.7,-1.7,{}), ('capcluster',{'color':'mixed'},-1.6,1.3,{}), ('capcluster',{'color':'pink'},1.55,1.45,{}),
 ('fern',{'size':'large'},-2.6,-0.4,{}), ('fern',{'size':'medium','tone':'dark'},2.5,0.6,{}), ('flower',{'kind':'clump','color':'white'},-2.2,1.6,{}),
 ('flower',{'kind':'clump','color':'lilac'},2.2,1.9,{}), ('flower',{'kind':'clump','color':'rose'},0.9,2.4,{}),
 ('banner',{'color':'plum'},-2.45,0.1,{'turn':25}), ('banner',{'color':'midnight'},2.45,0.0,{'turn':-25}),
 ('staff',{'top':'galaxy'},-2.0,-1.4,{}), ('fairyring',{},0,0,{}),
 ('roundel',{'emblem':'flame','size':'medium'},-1.5,-0.7,{'wall':1,'y':1.75}), ('roundel',{'emblem':'tree','size':'medium'},1.5,-0.7,{'wall':1,'y':1.75}),
]
VIEWS=[('front',[0,1.5,0],[0.6,2.2,6.8]),('close',[0,1.45,-0.1],[1.6,1.95,2.6])]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1280,'height':800}); errs=[]; pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto('file:///home/claude/moonwood/dist/workshop.html'); pg.wait_for_function('window.__W',timeout=300000); time.sleep(2)
    t0=time.time()
    for d in D:
        r=pg.evaluate('([id,o,x,z,e])=>__W.drop(id,o,x,z,e)',list(d))
        if r is None: print('could not place',d[0])
    print('placed',len(D),'in',round(time.time()-t0,1),'s;', pg.evaluate("document.querySelector('#count').textContent"))
    pg.evaluate("document.querySelector('#tray').classList.add('small')")
    for name,tg,cam in VIEWS:
        pg.evaluate('([t,c])=>{__W.controls.target.set(...t); __W.camera.position.set(...c); __W.controls.update();}',[tg,cam]); time.sleep(3.5)
        pg.screenshot(path=f'{out}/{name}.png')
    pg.evaluate("__W.setPhoto(true)"); pg.evaluate("__W.controls.autoRotate=false"); pg.evaluate('([t,c])=>{__W.controls.target.set(...t); __W.camera.position.set(...c); __W.controls.update();}',[[0,1.5,0],[2.2,2.0,5.6]]); time.sleep(3)
    pg.screenshot(path=f'{out}/photo.png')
    pg.evaluate("__W.setPhoto(false)"); pg.evaluate("__W.setLit(false)"); time.sleep(3); pg.screenshot(path=f'{out}/dark.png')
    json.dump(pg.evaluate("__W.items()"), open('/home/claude/shots/ws4/showcase.altar_items.json','w'))
    print('errors:',errs[:6]); b.close()
