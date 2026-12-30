"""Run from the repository root with Python Playwright and Chromium."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def verify(page, base):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    # Keep the first WebGL render. Drive navigation and modal timers explicitly
    # after this, so software rasterizer latency does not affect the test.
    scene = Path('wind/scene.js').read_text()
    scene = scene.replace('renderer.render(scene,cam);', 'if(initialFrame()){renderer.render(scene,cam)}')
    page.route('**/wind/scene.js', lambda r: r.fulfill(body=scene, content_type='text/javascript'))
    page.add_init_script("""
    let drawn = false, queue = [], stamp=0;
    window.initialFrame=()=>{if(drawn)return false;drawn=true;return true};
    window.requestAnimationFrame=f=>queue.push(f);
    window.tick=(n=1)=>{for(let i=0;i<n;i++){
      stamp=Math.max(performance.now(),stamp+80);queue.splice(0).forEach(f=>f(stamp));
    }};
    window.press=action=>{
      let base=document.querySelector('dialog[open]')||document;
      const el=base.querySelector('[data-go="'+action+'"]');
      if(!el)throw Error(action+' missing on '+base.innerText.slice(0,90));el.click();
    };
    window.saveState=()=>JSON.parse(localStorage.kazemachi_post_1);
    """)
    page.goto(base, wait_until='domcontentloaded',timeout=90000)
    def run(js):
        return page.evaluate('()=>{'+js+'}')
    assert not errors,errors
    assert '話す' in page.inner_text('#action')
    page.screenshot(path='/tmp/harbour.png',timeout=60000)
    run("press('act')")
    assert '郵便屋さんになる' in page.inner_text('#content')
    page.screenshot(path='/tmp/kork.png',animations='disabled')
    assert run("press('deliver:fennec');press('close');return saveState().level")==1
    assert run("""press('letter');press('find:apple');tick(30);
        window.dispatchEvent(new Event('pagehide'));return saveState().bag.apple""")==2
    assert run("""press('letter');press('walk:cat');tick(45);press('deliver:cat');press('close');
        return saveState().level""")==2
    run("""press('letter');press('find:plank');press('find:wood');tick(70);
        press('craft');press('craftTab:工作');press('craftOne:plank');press('close');
        press('letter');press('find:stone');tick(70);
        press('letter');press('walk:bear');tick(200);press('deliver:bear');press('close');""")
    assert run('return saveState().level')==3
    run("""press('map');press('walk:rabbit');tick(200);""")
    assert 'シロップ' in page.inner_text('#content')
    run("""press('close');press('letter');press('find:tea');press('find:mint');tick(120);
        press('craft');press('craftTab:料理');press('craftOne:tea');press('close');
        press('letter');press('walk:rabbit');tick(140);press('deliver:rabbit');press('close');""")
    assert run('return saveState().level')==4
    run("""press('book');press('book:虫');press('find:bug20');tick(80);
        if(!document.getElementById('target'))throw Error(document.body.innerText);for(let i=0;i<3;i++)document.querySelector('#target').click();tick(4);""")
    assert run('return saveState().stats.caught')==1
    run("""press('map');press('walk:dock2');tick(100);
        for(let i=0;i<80&&document.querySelector('dialog[open] #reel');i++){
          tick();const zone=document.querySelector('#sea i').style;
          const x=parseFloat(document.querySelector('#sea svg').style.left);
          if(Math.abs(x-parseFloat(zone.left)-parseFloat(zone.width)/2)<6)document.querySelector('#reel').click();
        }""")
    assert run('return saveState().stats.caught')==2
    run("""Math.random=()=>0.1;press('book');press('book:宝物');press('find:dig20');tick(100);
       document.querySelectorAll('#tiles button')[1].click()""")
    assert run('return saveState().stats.caught')==3
    run("""press('book');press('stamps');press('claim:2');press('close');
        press('book');press('book:畑');press('find:wheat');tick(220);press('sow:wheat');tick(6);
        press('map');press('walk:home');tick(200);press('sleep');tick(5);
        press('book');press('book:畑');press('find:wheat');tick(200);""")
    assert run('return saveState().bag.wheat')==3
    run("""press('letter');press('puzzle');press('guess:cat');tick(200);press('puzzle');press('guess:bear');tick(180);press('close')""")
    assert run('return saveState().lostCount')==1
    run("""press('menu');press('save');localStorage.hoshizora_mura_v1='untouched'""")
    page.reload(wait_until='domcontentloaded',timeout=90000)
    run("press('menu');press('save')")
    assert run("return saveState().level===4&&localStorage.hoshizora_mura_v1==='untouched'")
    for w,h in [(320,640),(390,844),(740,390),(1365,768)]:
        page.set_viewport_size({'width':w,'height':h})
        for cmd in ['menu','map','book','bag','letter','craft']:
            width=run("press('"+cmd+"');const x=document.querySelector('section');const d=x.scrollWidth-x.clientWidth;press('close');return d")
            assert width<3,(cmd,w,width)
    page.add_init_script("""const s=JSON.parse(localStorage.kazemachi_post_1);s.level=18;s.day=3;s.time=1200;s.coins=9800;
        s.bag.plank=3;s.bag.stone=2;localStorage.kazemachi_post_1=JSON.stringify(s)""")
    page.reload(wait_until='domcontentloaded',timeout=90000)
    run("""press('menu');press('projects');press('build:bench');tick();
        press('map');press('walk:market');tick(180);press('shop');press('buy:boots');
        press('menu');press('relay');press('startRelay');tick();
        for(let i=0;i<4;i++){press('track');tick(210)}""")
    assert run('return saveState().best>0&&saveState().gear.boots&&saveState().built.bench')
    assert not errors,errors
    print('OK • first four deliveries, bridges, all mini-games, crops, save, 4 layouts')


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),Quiet) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader'])
        verify(browser.new_page(viewport={'width':390,'height':844}),f'http://127.0.0.1:{server.server_port}/')
        browser.close()
