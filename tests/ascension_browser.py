"""Contrôle du registre permanent dans les deux distributions, sur profils jetables."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
from shutil import which
from subprocess import check_output
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
pictures = os.getenv('VESPERA_CAPTURES')
data = json.loads(check_output(['node', '--input-type=module', '-e', """
import * as p from './src/profile/rules.ts'
import {heroIds} from './src/data/units.ts'
import {initialGear,temper,equip} from './src/forge/forge.ts'
import {createRun,decide} from './src/expedition/run.ts'
const c=p.profileGifts(p.confirmStarter(p.rollStarter(p.initialCollection(true),()=>0)),false)
c.owned=heroIds
const gear=equip(temper(initialGear(),'brasier-armure'),heroIds,'varek','brasier-armure')
const run=decide(createRun(2,c.slots,gear),{type:'enter'})
run.rewardId='r'+'a'.repeat(24)
run.b.result='Victoire'
run.b.actors.elowen.hp=0
console.log(JSON.stringify({c,gear,run}))
"""],cwd=root))
key = 'vespera.eveil.v1'
run = 'vespera:expedition:2'
collection = 'vespera.collection.v1'
forge = 'vespera.forge.v1'
seed = dict(version=1,xp=dict(lilith=50,varek=170,elowen=395,soren=400,kael=32),paths={},paid=[])


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=root/'dist')) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for page in ['', 'VESPERA.html']:
        ctx = browser.new_context(viewport=dict(width=1366,height=768))
        p = ctx.new_page()
        p.set_default_timeout(12000)
        url = f'http://127.0.0.1:{server.server_port}/{page}'
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('response', lambda r: errors.append(r.url[:120]) if r.status >= 400 else None)
        if page:
            p.on('request', lambda r: errors.append(r.url[:120]) if r.resource_type != 'document' and r.url.startswith('http') else None)
        p.add_init_script("""
        window.played=[]
        const sound=new WeakMap(), decode=AudioContext.prototype.decodeAudioData
        const src=new WeakMap(), read=Response.prototype.arrayBuffer
        Response.prototype.arrayBuffer=async function(){
          const a=await read.call(this); src.set(a,a.byteLength);return a
        }
        AudioContext.prototype.decodeAudioData=async function(a){
          const b=await decode.call(this,a);sound.set(b,src.get(a));return b
        }
        const start=AudioBufferSourceNode.prototype.start
        AudioBufferSourceNode.prototype.start=function(...args){
          played.push(sound.get(this.buffer));return start.apply(this,args)
        }
        """)

        def reload():
            ctx.set_offline(False)
            p.reload(timeout=30000)
            ctx.set_offline(bool(page))

        def read(k=key):
            return p.evaluate('k=>JSON.parse(localStorage[k])', k)

        def put(k,value):
            p.evaluate('([k,v])=>localStorage.setItem(k,JSON.stringify(v))',[k,value])

        def scene(h):
            p.evaluate('h=>location.hash=h',h)

        def click(label):
            p.get_by_text(label,exact=True).click()

        def hero(name):
            p.locator('.ev-list button').filter(has_text=name).click()

        def sound(name):
            return (root/'public/vespera-eveil'/f'{name}.mp3').stat().st_size

        def snap(label):
            p.mouse.move(1,1)
            p.evaluate('document.fonts.ready')
            p.evaluate('Promise.all(Array.from(document.images,img=>img.decode()))')
            p.wait_for_timeout(800)
            assert p.locator('.ev-panel').evaluate_all('els=>els.every(e=>e.scrollHeight<=e.clientHeight+1 && e.scrollWidth<=e.clientWidth+1)')
            assert p.locator('.ev-grid button, .xp-victory, .ev-page[open]').evaluate_all('els=>els.every(e=>{const r=e.getBoundingClientRect();return r.top>=0 && r.bottom<=innerHeight+1 && r.left>=0 && r.right<=innerWidth+1})')
            if pictures and not page:
                p.screenshot(path=Path(pictures)/(label+'.png'))

        p.goto(url+'#sanctuaire',timeout=30000)
        click('Chapelle des Noms')
        p.get_by_text('Vers l’Observatoire ›').wait_for()
        assert read()['xp']=={}
        assert p.locator('.ev-gate').count()==0
        put(collection,data['c'])
        put(forge,data['gear'])
        put(key,seed)
        put(run,data['run'])
        reload()
        p.locator('.ev-grid').wait_for()
        scene('expedition')
        p.locator('.xp-victory').wait_for()
        assert read()==seed and 'ascension' not in read(run)
        assert p.locator('.xp-gate').count()==3
        assert 'Niveau maximal' in p.locator('.xp-victory').inner_text()
        await_confirm=p.locator('dialog .choices button')
        for w,h in [(1366,768),(1920,1080)]:
            p.set_viewport_size(dict(width=w,height=h))
            await_confirm.wait_for()
            await_confirm.evaluate('el=>el.focus()')
            snap('victoire'+str(w))
        p.keyboard.press('Tab')
        await_confirm.evaluate('b=>{b.click(); b.click()}')
        p.wait_for_function('n=>played.includes(n)',arg=sound('eveil'))
        assert p.evaluate('n=>played.filter(x=>x===n).length',sound('eveil'))==1
        assert sound('rang') not in p.evaluate('played')
        saved=read()
        assert saved['xp']==dict(lilith=60,varek=180,elowen=400,soren=400,kael=32)
        assert len(saved['paid'])==1 and read(forge)['embers']==100
        assert read(run)['xpWon']==dict(lilith=10,varek=10,elowen=5,soren=0)
        reload()
        assert read()==saved and 'ascension' not in read(run)
        scene('sanctuaire')
        click('Chapelle des Noms')
        p.locator('.ev-grid').wait_for()
        for w,h in [(1366,768),(1920,1080)]:
            p.set_viewport_size(dict(width=w,height=h))
            hero('Elowen')
            assert p.locator('.ev-gate:enabled').count()==3
            snap('chapelle'+str(w))
            hero('Morrigan')
            assert p.locator('.ev-gate:enabled').count()==0
            assert p.locator('.ev-roads button:enabled').count()==0
            hero('Lilith')
            assert p.locator('.ev-gate:enabled').count()==1
            p.locator('.ev-gate').first.focus()
            p.keyboard.press('Enter')
            p.locator('.ev-page[open]').wait_for()
            assert 'bénitier' not in p.locator('.ev-page').inner_text()
            p.wait_for_function('n=>played.includes(n)',arg=sound('page'))
            p.keyboard.press('Escape')
            p.locator('.ev-page').wait_for(state='detached')
            assert p.url.endswith('#chapelle')
            hero('Varek')
            if 'varek' not in read()['paths']:
                assert 'CHOISIR UNE VOIE' in p.locator('.ev-info').inner_text().upper()
            p.locator('.ev-roads button').first.click()
            assert read()['paths']=={'varek':'aube'}
            snap('aube'+str(w))
        p.keyboard.press('Escape')
        click('Taverne')
        p.locator('.vc-tabs button').filter(has_text='Formation').first.click()
        p.locator('.vc-hero-card').filter(has_text='Varek').first.click()
        assert '180 / 215 XP' in p.locator('.xp-sheet').inner_text()
        click('Éveil ›')
        p.locator('.ev-hero h2').get_by_text('Varek').wait_for()
        p.keyboard.press('Escape')
        p.locator('.vc-sheet h2').get_by_text('Varek').wait_for()
        scene('expedition')
        p.locator('header nav button').last.click()
        click('Nouvelle expédition')
        p.locator('input[type=number]').fill('2')
        click('Commencer')
        p.locator('.enter').click()
        p.locator('.card').first.wait_for()
        fresh_run=read(run)
        assert fresh_run['ascension']['varek']==dict(level=10,path='aube')
        assert fresh_run['ascension']['elowen']==dict(level=15,path=None)
        assert fresh_run['b']['actors']['varek']['shield']>=127
        scene('chapelle')
        hero('Varek')
        p.locator('.ev-roads button').last.click()
        assert read()['paths']=={'varek':'nuit'} and read()['xp']==saved['xp']
        reload()
        scene('expedition')
        p.locator('.card').first.wait_for()
        assert read(run)['ascension']==fresh_run['ascension']
        scene('duel')
        p.locator('.card').first.wait_for()
        assert read('vespera:combat:1')['b'].get('mission') is None
        assert read()['xp']==saved['xp']
        scene('chapelle')
        p.locator('.ev-grid').wait_for()
        if not page:
            other=ctx.new_page()
            other.goto(url+'#chapelle')
            other.locator('.ev-grid').wait_for()
            hero('Varek')
            p.locator('.ev-roads button').first.click()
            other.get_by_role('alert').first.wait_for()
            assert other.locator('.ev-roads button:enabled').count()==0
            other.close()
        # Une montée ordinaire n’utilise que le son de niveau.
        old=dict(data['run'],rewardId='r'+'b'*24)
        put(run,old)
        put(key,dict(seed,xp={h:0 for h in old['team']}))
        reload()
        scene('expedition')
        p.locator('dialog .choices button').click()
        p.wait_for_function('n=>played.includes(n)',arg=sound('rang'))
        assert sound('eveil') not in p.evaluate('played')
        assert read()['xp']=={h:10 for h in old['team']}
        scene('chapelle')
        p.locator('.ev-grid').wait_for()
        p.evaluate("k=>localStorage[k]='illisible'",key)
        reload()
        p.get_by_role('alert').first.wait_for()
        assert p.evaluate("k=>localStorage[k]",key)=='illisible'
        assert not errors,errors
        print(page or 'Vite','Paliers, plafond, K.O., voies, réouverture et Forge OK',flush=True)
        ctx.close()
    browser.close()
    server.shutdown()
