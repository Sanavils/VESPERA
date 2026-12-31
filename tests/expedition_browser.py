"""Rejoue une expédition par les commandes de l’interface et vérifie la reprise."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from functools import partial
from pathlib import Path
from shutil import which
from subprocess import check_output
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
plan = json.loads(check_output(["node", "--input-type=module", "-e",
    "import {simulate} from './tests/play.ts';console.log(JSON.stringify(simulate(2)))"], cwd=root))
key = "vespera:expedition:2"
errors = []
handler = partial(SimpleHTTPRequestHandler, directory=root / "dist")
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/VESPERA.html"
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={"width": 1366, "height": 768})
    p.set_default_timeout(6000)
    p.on("pageerror", lambda e: errors.append(str(e)) or print(str(e)[:200],flush=True))
    p.on("request", lambda r: errors.append(r.url[:120]) if r.url.startswith("http") and r.url != url else None)
    # Profil du lot 02. La formation historique sert de référence au simulateur.
    p.add_init_script("""if (!localStorage.getItem('vespera:bestiaire:1'))localStorage.setItem('vespera:bestiaire:1','["roi"]')""")
    p.goto(url, wait_until='networkidle',timeout=30000)
    p.evaluate("localStorage.setItem('vespera:options',JSON.stringify({speed:3,reduced:true}))")
    def click(label):
        p.get_by_text(label,exact=True).click()

    def seals():
        return p.evaluate("JSON.parse(localStorage['vespera.collection.v1']).seals")

    click('Nouvelle partie')
    click('Observatoire')
    click('Lancer l’invocation gratuite ×10')
    click('Passer l’animation')
    click('Confirmer · +5 sceaux')
    assert seals()==5
    p.keyboard.press('Escape')
    for label in ['Archives','Copier dans le journal','Taverne ›','Choisir Varek','Marché ›',
                  'Prendre l’offrande','Forge ›','Graver le sceau','Observatoire ›','Lune','Couronne',
                  'Soleil','Grand portail ›','Révéler le souvenir','Lancer l’expédition']:
        click(label)
    assert seals()==7
    p.locator('header nav button').last.click()
    p.get_by_text("Nouvelle expédition").click()
    p.locator('input[type=number]').fill("2")
    p.get_by_text('Commencer').click()

    def save():
        state = p.evaluate('k=>JSON.parse(localStorage[k])', key)
        del state["elapsed"]
        return state

    def reload():
        old = save()
        p.reload(wait_until='networkidle',timeout=30000)
        assert save() == old

    reward_id=save()['rewardId']
    for n, d in enumerate(plan['steps']):
        assert not errors, errors
        if 'play' in d:
            play = d['play']
            if play:
                card = play['cardId']
                p.locator('.ultimate' if card.endswith("U1") else f'[data-card="{card}"]').click()
                p.locator('.unit.valid.'+play['target']).click()
            else:
                p.locator('.end').click()
            p.wait_for_selector('main:not(.busy)', state='attached')
            if n==1:
                reload()
        elif d['type']=='enter':
            print('Étape',save()['step']+1,flush=True)
            assert p.locator('.waypoint').count()==10
            p.locator('.enter').click()
        elif d['type']=='take':
            if save()['screen']=='relic':
                reload()
            p.locator('.x-option').first.click()
            p.locator('.take').click()
            if save()['step']==3:
                reload()
        elif d['type']=='choose':
            p.locator('.x-choice').nth(d['index']).click()
        else:
            step=save()['step']
            p.locator('dialog .choices button').click()
            if step==6:
                assert seals()==10 and save()['sealsWon']==3
                reload()
                assert seals()==10
    assert p.locator('h1').inner_text()=='Victoire'
    reload()
    assert 'Victoire' in p.locator('h1').inner_text()
    expected = plan['r']
    del expected['elapsed']
    expected.update(rewardId=reward_id,sealsWon=11,embersWon=110,
        ascension={h:dict(level=1,path=None) for h in expected["team"]},
        xpWon={h:100 for h in expected["team"]},
        gear={h:dict(atk=0,shield=0,speed=0,ult=0,heal=0) for h in expected['team']})
    assert p.evaluate("JSON.parse(localStorage['vespera.forge.v1']).embers")==230
    assert save()==expected,save()
    assert p.evaluate("JSON.parse(localStorage['vespera.eveil.v1']).xp")==expected["xpWon"]
    assert seals()==18, seals()
    assert 'Sceaux gagnés · 11' in p.locator('.x-summary small').text_content()
    assert p.locator('.x-summary aside').evaluate('el=>el.getBoundingClientRect().bottom<=innerHeight+1')
    assert not errors,errors
    print('Expédition, sauvegarde et bilan OK',flush=True)
    browser.close()
    server.shutdown()
