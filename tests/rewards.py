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
    forge='vespera.forge.v1'
    journal='vespera.eveil.v1'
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
        button=p.locator('dialog .choices button')
        button.wait_for()
        before=read(forge)
        old_xp=read(journal)
        active=read(run)
        assert 'gear' not in active and 'ascension' not in active
        assert active['rewardId'].startswith('r')
        if not ref:
            p.reload()
            button.wait_for()
            assert read(run)['rewardId']==active['rewardId']
        button.click()
        p.wait_for_function("key=>JSON.parse(localStorage.getItem(key)).screen!=='battle'",arg=run)
        assert read(collection)['seals']==total,(kind,ref,read(collection)['seals'])
        assert read(run).get('sealsWon',0)==earned
        token=active['rewardId']+'-'+str(active['step'])
        delta=0 if token in before['paid'] or result=='Défaite' else (20 if kind=='elite' else 40)
        assert read(forge)['embers']==before['embers']+delta
        assert read(forge)['paid'].count(token)==int(result=='Victoire')
        assert read(journal)['paid'].count(token)==int(result=='Victoire')
        gain=0 if not delta else (20 if kind=='elite' else 30)
        for hero in active['team']:
            assert read(journal)['xp'][hero]==old_xp['xp'].get(hero,0)+gain
    print('Anciens gains, défaite, relecture et tentatives distinctes OK',flush=True)
    # Une tentative remplacée pendant l'écran de victoire ne peut plus être payée.
    scene('accueil')
    p.locator('.accueil').wait_for()
    current=dict(data['elite'],rewardId='r'+'d'*24)
    put(run,current)
    scene('expedition')
    button.wait_for()
    before=read(forge)
    old_xp=read(journal)
    put(run,dict(current,rewardId='r'+'e'*24))
    button.click()
    p.get_by_role('alert').first.wait_for()
    assert read(forge)==before and read(collection)['seals']==18 and read(journal)==old_xp
    # Interruption après paiement, avant la sauvegarde de la nouvelle étape.
    p.reload()
    button.wait_for()
    p.evaluate('''k=>{
      const write=Storage.prototype.setItem
      Storage.prototype.setItem=function(key,value){
        if(key===k && JSON.parse(value).screen!=='battle')throw Error('interruption')
        return write.call(this,key,value)
      }
    }''', run)
    button.click()
    p.get_by_role('alert').first.wait_for()
    assert read(forge)['embers']==before['embers']+20 and read(collection)['seals']==20
    assert read(run)['screen']=='battle' and read(run)['pendingXp']
    paid_xp=read(journal)
    assert all(paid_xp['xp'][h]==old_xp['xp'][h]+20 for h in current['team'])
    p.reload()
    button.click()
    assert read(forge)['embers']==before['embers']+20 and read(collection)['seals']==20
    assert read(journal)==paid_xp and all(read(run)['xpWon'][h]==20 for h in current['team'])
    assert read(run)['embersWon']==20 and read(run)['sealsWon']==2
    print('Tentative obsolète et reprise après interruption OK',flush=True)
    # Échec au moment précis du crédit de l'éveil, avant la Forge et les sceaux.
    scene('accueil')
    p.locator('.accueil').wait_for()
    put(run,dict(current,rewardId='r'+'f'*24))
    scene('expedition')
    button.wait_for()
    p.evaluate('''k=>{
      const write=Storage.prototype.setItem
      Storage.prototype.setItem=function(key,value){
        if(key===k) throw Error('quota')
        return write.call(this,key,value)
      }
    }''',journal)
    button.click()
    p.get_by_role('alert').first.wait_for()
    assert read(journal)==paid_xp and read(run)['pendingXp']
    assert read(forge)['embers']==before['embers']+20 and read(collection)['seals']==20
    p.reload()
    button.click()
    assert all(read(journal)['xp'][h]==paid_xp['xp'][h]+20 for h in current['team'])
    assert read(forge)['embers']==before['embers']+40 and read(collection)['seals']==22
    assert all(read(run)['xpWon'][h]==20 for h in current['team'])
    print('Échec d’écriture du registre et reprise de la victoire OK',flush=True)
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
