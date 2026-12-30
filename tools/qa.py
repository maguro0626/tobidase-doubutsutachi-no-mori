"""Browser regressions. python -m pip install playwright && playwright install chromium"""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
import os
import shutil

from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def test(page, base):
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.route("https://**", lambda route: route.abort())
    page.route("**/assets/**", lambda route: route.abort())
    # Drive the simulation explicitly so low GPU speeds cannot affect timed actions.
    page.add_init_script("""window.framesQA=[];
        window.requestAnimationFrame = f => window.framesQA.push(f);
        window.tickQA = (i=0) => window.framesQA.splice(0).forEach(f=>f(performance.now()+i*50));""")

    def load(query):
        page.goto(base + '?quality=3&' + query, wait_until='domcontentloaded', timeout=120000)
        assert not errors, errors

    def game(js):
        return page.evaluate("""async()=>{const g=window.__HOSHIZORA__, S=g.S;
          const click=s=>document.querySelector(s).click();
          const cmd=s=>click('[data-j="'+s+'"]');
          const act=()=>g.detectAction().run();
          const end=()=>{for(let i=0;i<30&&g.ui.mode==='dialogue';i++)
            document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'e',bubbles:true}));};
        """ + js + "}")

    load("test=1")
    log = page.locator('#testlog').text_content().split('STATE')[0]
    assert 'FAIL' not in log and log.count('PASS') >= 70, log
    print("Game checks", log.count('PASS'))
    game("""localStorage.setItem('hoshizora_mura_v1', JSON.stringify({
      saveVersion:3,started:true,playerName:'テスト',money:1234,tools:{watering:true},
      pos:[-8,2],timeMode:'fixed',fixedHour:11,weatherMode:'fixed',weatherOverride:'sunny',
      bag:{shell:3},museum:{fish_tai:true},friendship:{mochi:2}
    }))""")
    load("autostart=1")
    assert game("return [S.saveVersion,S.money,S.bag.shell,S.playerName,S.friendship.mochi]")==[4,1234,3,'テスト',2]
    assert game("""act();cmd('sow:carrot');cmd('water');
      cmd('tab:story');cmd('report');return S.harvest.chapter===1&&S.harvest.plots[0].wet""")
    load("autostart=1")
    assert game("""S.harvest.plots[0].end=Date.now()-1;
      act();cmd('gather');cmd('tab:kitchen');cmd('cook:potage');cmd('tab:story');cmd('report');
      return [S.harvest.chapter,S.bag.carrot,S.bag.potage,S.furniture.basket]""")==[2,1,1,1]
    for width in [320,390]:
        page.set_viewport_size({'width':width,'height':720})
        for tab in ['farm','story','kitchen','trail','friends']:
            assert game("cmd('tab:"+tab+"""');const el=document.querySelector('#panelBody');
                return el.scrollWidth<=el.clientWidth+1"""),(tab,width)
    assert game("""cmd('tab:trail'); cmd('go:beach');g.setPos(-5,16);act();
      return !!S.harvest.stamps.beach""")
    game("end(); g.openPanel('map');click('[data-guide=farm]');")
    assert game("return g.ui.mode==='play'")
    assert game("""g.setPos(31,22);await g.travelIsland(true);
      g.post.render=()=>{};
      const tree=g.fruitTrees.find(t=>t.island);
      g.setPos(tree.x,tree.z);act();
      for(let i=1;i<=40;i++)tickQA(i);
      const p=g.pickups.find(p=>p.islandFruit);
      g.setPos(p.x,p.z);act();return S.bag[tree.item]===1&&g.bugs.every(b=>b.pos.z>190)""")
    assert game("""g.startContest('fish');g.startFishing({x:0,z:227});
      g.finishContest();end();await g.travelIsland(false);
      return !g.state().onIsland&&g.ui.mode==='play'&&!g.contest.active""")
    assert game("""g.villagers.forEach(v=>v.group.visible=false);g.setPos(0,5.3);act();
        click('[data-deal="6"]');return document.querySelectorAll('[data-card]').length===12""")
    assert game("""g.closePanel(); g.openPanel('dex');click('[data-filter=now]');
        return document.querySelectorAll('.grid .cell').length>0""")
    assert game("""g.closePanel();g.setPos(0,5.5);
      const {stops,recipes}=await import('./js/harvest.js');
      S.harvest.stamps=Object.fromEntries(stops.map(s=>[s.id,true]));
      S.harvest.made=Object.fromEntries(Object.keys(recipes).map(k=>[k,1]));
      S.stats.gifts=2; S.museum={fish_tai:true,bug_morpho:true,fossil:true};
      click('#btnJournal');
      for(let i=2;i<8;i++)cmd('report');
      return S.harvest.chapter===8&&S.furniture.beacon===1&&g.ui.mode==='play'""")
    assert game("""g.enterHouse();g.openPanel('decorate');
      return document.querySelectorAll('[data-place]').length>=8""")
    assert game("""g.closePanel();g.exitHouse();g.openPanel('settings');
        click('#sndOff');return S.muted&&g.AudioSys.muted""")
    assert not errors, errors
    print("Migration, harvest, journal, widths, island trip and contest passed")


if __name__ == '__main__':
    os.chdir(Path(__file__).resolve().parents[1])
    with ThreadingHTTPServer(('127.0.0.1',0),Quiet) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader'])
        test(browser.new_page(service_workers='block'),f'http://127.0.0.1:{server.server_port}/classic.html')
        browser.close()
        server.shutdown()
