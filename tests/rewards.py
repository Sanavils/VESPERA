"""Reprend des écrans de victoire et de défaite sur des profils de test jetables."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import json
from pathlib import Path
from shutil import which
from subprocess import check_output
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
data=json.loads(check_output(['node','--input-type=module','-e',"""
import {createRun,decide} from './src/expedition/run.ts'
import * as p from './src/profile/rules.ts'
const profile=p.confirmStarter(p.rollStarter(p.initialCollection(true),()=>0))
profile.claimed=['exp:5:elite','exp:5:boss']
profile.seals=3
function battle(step){
 const r=createRun(5)
 r.step=step;r.history=Array(step).fill(true)
 const done=decide(r,{type:'enter'})
 done.b.result='Victoire'
 delete done.slots
 return done
}
console.log(JSON.stringify({profile,elite:battle(6),boss:battle(9)}))
"""],cwd=root))
collection='vespera.collection.v1'
run='vespera:expedition:2'
handler=partial(SimpleHTTPRequestHandler,directory=root/'dist')
with ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/'
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page()
    p.set_default_timeout(6000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url)
    def put(k,x):
        p.evaluate('([k,s])=>localStorage.setItem(k,JSON.stringify(s))',[k,x])
    def read(k):
        return p.evaluate('k=>JSON.parse(localStorage.getItem(k))',k)
    def scene(h):
        p.evaluate('h=>location.hash=h',h)
    put(collection,data['profile'])
    p.reload()
    p.wait_for_function('k=>JSON.parse(localStorage.getItem(k)).seals===8',arg=collection)
    p.reload()
    assert read(collection)['seals']==8
    for kind,ref,result,total,earned in [
        ('elite',None,'Victoire',8,0),
        ('boss',None,'Victoire',8,0),
        ('elite','a','Défaite',8,0),
        ('elite','b','Victoire',10,2),
        ('elite','b','Victoire',10,0),
        ('boss','b','Victoire',13,3),
        ('elite','c','Victoire',15,2),
        ('boss','c','Victoire',18,3)]:
        scene('accueil')
        p.locator('.accueil').wait_for()
        r=data[kind].copy()
        if ref:
            r.update(rewardId='r'+ref*24,sealsWon=0)
        r['b']['result']=result
        put(run,r)
        scene('expedition')
        p.locator('dialog .choices button').click()
        p.wait_for_function("key=>JSON.parse(localStorage.getItem(key)).screen!=='battle'",arg=run)
        assert read(collection)['seals']==total,(kind,ref,read(collection)['seals'])
        assert read(run).get('sealsWon',0)==earned
    print('Anciens gains, défaite, relecture et tentatives distinctes OK',flush=True)
    for k,h in [(run,'expedition'),('vespera:combat:1','duel')]:
        scene('accueil')
        p.locator('.accueil').wait_for()
        p.evaluate("k=>localStorage.setItem(k,'illisible')",k)
        scene(h)
        p.get_by_role('alert').first.wait_for()
        assert p.evaluate("k=>localStorage.getItem(k)",k)=='illisible'
    assert not errors,errors
    print('Conservation des données de combat invalides OK')
    browser.close()
    server.shutdown()
