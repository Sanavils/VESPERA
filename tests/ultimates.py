"""Contrôle des 12 ultimes sur des duels jetables. VESPERA_CAPTURES active les captures."""
import json, os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from subprocess import check_output
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
pictures = os.getenv('VESPERA_CAPTURES')
battles = json.loads(check_output(['node','--input-type=module','-e',"""
import {start} from './src/engine/combat.ts'
import {heroes} from './src/data/units.ts'
import {ultimate} from './src/data/cards.ts'
let battles={}
for(const h of Object.keys(heroes)){
 const slots=[h,...Object.keys(heroes).filter(k=>k!==h).slice(0,3),null,null]
 const b=start(123,undefined,slots)
 b.active=h
 b.actors[h].ult=100
 for (const id of b.team) b.actors[id].hp-=400
 battles[h]={b,name:ultimate(h).name}
}
console.log(JSON.stringify(battles))
"""],cwd=root))
handler=partial(SimpleHTTPRequestHandler,directory=root/'dist')
with ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/'
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page(viewport=dict(width=1366,height=768))
    p.set_default_timeout(6200)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('response',lambda r: errors.append(r.url[:120]) if r.status>=400 else None)
    p.add_init_script("""
        window.played=[]
        const sound=new WeakMap(), decode=AudioContext.prototype.decodeAudioData
        const src=new WeakMap(), read=Response.prototype.arrayBuffer
        Response.prototype.arrayBuffer=async function(){
          const a=await read.call(this); src.set(a,this.url);return a
        }
        AudioContext.prototype.decodeAudioData=async function(a){
          const b=await decode.call(this,a);sound.set(b,src.get(a));return b
        }
        const start=AudioBufferSourceNode.prototype.start
        AudioBufferSourceNode.prototype.start=function(...args){
          played.push(sound.get(this.buffer));return start.apply(this,args)
        }
    """)
    p.goto(url)
    def cast(h,speed=1,reduced=False,mute=False):
        if p.url.endswith('#duel'):
            p.evaluate("location.hash='accueil'")
            p.locator('.accueil').wait_for()
        p.evaluate("""d=>{localStorage.setItem('vespera:combat:1',JSON.stringify(d));played.length=0;location.hash='duel'}""",
                   dict(version=1,b=battles[h]['b'],speed=speed,reduced=reduced))
        p.locator('.ultimate.ready').wait_for()
        assert p.locator('.sigil .rays path').count()==16,h
        p.keyboard.press('u')
        p.keyboard.press('ArrowRight')
        p.keyboard.press('Enter')
        p.locator('.cinematic.'+h).wait_for(state='attached')
        assert p.locator('.signature strong').text_content()==battles[h]['name']
        if not reduced:
            p.evaluate("Promise.all(Array.from(document.querySelectorAll('.cinematic img'),i=>i.decode()))")
            assert p.evaluate("""()=>{let [a,b]=document.querySelectorAll('.cinematic img')
              return a.naturalWidth>0&&b.naturalWidth>0&&a.src!==b.src}""")
            if pictures and speed==1 and not mute:
                p.wait_for_timeout(1260)
                p.screenshot(path=Path(pictures)/(h+'.png'))
        p.locator('.cinematic').wait_for(state='detached')
        sounds=p.evaluate("played")
        if mute:
            assert not sounds,sounds
        elif not p.url.startswith(url+'VESPERA'):
            assert sum(s.endswith('/vespera-fix/audio/'+h+'.mp3') for s in sounds if s)==1,(h,sounds)
        else:
            assert len(sounds)>=2 and all(s.startswith('blob:') for s in sounds),sounds
        assert not errors,errors
        print(h,speed,reduced,mute,'OK',flush=True)
    for i,h in enumerate(battles):
        if i==4:
            p.set_viewport_size(dict(width=1920,height=1080))
        cast(h)
    cast('abel',2)
    cast('morrigan',3)
    p.goto(url+'VESPERA.html')
    p.locator('.accueil').wait_for()
    p.context.set_offline(True)
    for h in battles:
        cast(h,2,True)
    p.evaluate("localStorage.setItem('vespera:audio:1',JSON.stringify({master:65,music:40,effects:80,mute:true}))")
    p.context.set_offline(False)
    p.goto(url+'VESPERA.html?muet')
    p.locator('.accueil').wait_for()
    p.context.set_offline(True)
    cast('nyx',1,False,True)
    browser.close()
    server.shutdown()
