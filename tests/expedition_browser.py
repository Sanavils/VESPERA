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
    p.goto(url, wait_until='networkidle',timeout=30000)
    p.evaluate("localStorage.setItem('vespera:options',JSON.stringify({speed:3,reduced:true}))")
    p.get_by_role('button',name='Expédition',exact=True).click()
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
            p.locator('dialog .choices button').click()
    assert p.locator('h1').inner_text()=='Victoire'
    reload()
    assert 'Victoire' in p.locator('h1').inner_text()
    expected = plan['r']
    del expected['elapsed']
    assert save()==expected,save()
    assert not errors,errors
    print('Expédition, sauvegarde et bilan OK',flush=True)
    browser.close()
    server.shutdown()
