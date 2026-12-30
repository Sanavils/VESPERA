"""Parcours Forge sur profils jetables, version Vite et fichier autonome isolé."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from shutil import which
from subprocess import check_output
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
profile = json.loads(check_output(['node', '--input-type=module', '-e', """
import * as p from './src/profile/rules.ts'
import {heroIds} from './src/data/units.ts'
const c=p.confirmStarter(p.rollStarter(p.initialCollection(true),()=>0))
c.owned=heroIds
console.log(JSON.stringify(c))
"""], cwd=root))
key = 'vespera.forge.v1'
run = 'vespera:expedition:2'
collection = 'vespera.collection.v1'


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=root/'dist')) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for page in ['', 'VESPERA.html']:
        ctx = browser.new_context()
        p = ctx.new_page()
        p.set_default_timeout(12000)
        url = f'http://127.0.0.1:{server.server_port}/{page}#forge'
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('response', lambda r: errors.append(r.url[:120]) if r.status >= 400 else None)
        if page:
            p.on('request', lambda r: errors.append(r.url[:120]) if r.resource_type != 'document' and r.url.startswith('http') else None)

        def reload():
            ctx.set_offline(False)
            p.reload(wait_until='load', timeout=30000)
            ctx.set_offline(bool(page))

        def read(k=key):
            return p.evaluate('k=>JSON.parse(localStorage[k])', k)

        def scene(h):
            p.evaluate('h=>location.hash=h', h)

        def click(label):
            p.get_by_text(label, exact=True).click()

        def piece(id):
            return p.locator('[data-gear='+id+']')

        def hero(name):
            p.locator('.forge-party').get_by_role('button', name=name, exact=True).click()

        p.goto(url, timeout=30000)
        p.get_by_text('Aucun Éveillé').wait_for()
        assert p.locator('[data-gear]').count() == 12
        assert p.locator('.forge-primary').is_disabled()
        p.evaluate('([k,c])=>localStorage.setItem(k, JSON.stringify(c))', [collection, profile])
        reload()
        p.locator('.forge-party').wait_for()
        assert read()['embers'] == 120
        assert p.locator('.forge-party button').count() == 12
        for w, h in [(1366, 768), (1920, 1080)]:
            p.set_viewport_size(dict(width=w, height=h))
            p.evaluate('document.fonts.ready')
            p.evaluate('Promise.all(Array.from(document.images,img=>img.decode()))')
            assert p.locator('.forge-panel').evaluate_all('panels=>panels.every(e=>e.scrollHeight<=e.clientHeight+1 && e.scrollWidth<=e.clientWidth+1)')
            piece('lys-armure').focus()
            p.locator('.forge-detail h2').get_by_text('Aube du sanctuaire').wait_for()
            p.keyboard.press('Enter')
            p.locator('.forge-inventory nav').get_by_text('Talisman').click()
            assert p.locator('[data-gear]').count() == 4
            click('Tout')
        hero('Lilith')
        for slot in ['arme', 'armure', 'talisman']:
            piece('brasier-'+slot).click()
            p.locator('.forge-primary').dblclick()
            click('Équiper')
        assert read()['embers'] == 30
        assert '+6 % ATQ' in p.locator('.forge-totals').inner_text()
        scene('expedition')
        p.locator('.enter').click()
        p.locator('.card').first.wait_for()
        battle = read(run)
        assert battle['gear']['lilith'] == dict(atk=6, shield=40, speed=2, ult=10, heal=0)
        assert battle['b']['actors']['lilith']['shield'] >= 40
        assert battle['b']['actors']['lilith']['atkRate'] >= .06
        assert battle['b']['actors']['lilith']['speed'] == 127
        p.locator('.end').click()
        p.locator('main:not(.busy)').wait_for()
        assert read(run)['b']['turn'] > battle['b']['turn']
        scene('forge')
        hero('Varek')
        piece('rempart-arme').click()
        p.locator('.forge-primary').click()
        click('Équiper')
        piece('brasier-arme').click()
        click('Transférer')
        dialog = p.locator('dialog[open]')
        assert all(t in dialog.inner_text() for t in ['Lilith', 'Varek', 'Marteau du guet'])
        p.keyboard.press('Escape')
        assert read()['worn']['varek']['arme'] == 'rempart-arme'
        click('Transférer')
        click('Confirmer le transfert')
        assert read()['worn']['varek']['arme'] == 'brasier-arme'
        assert 'arme' not in read()['worn']['lilith']
        assert read()['levels']['rempart-arme'] == 1
        reload()
        p.locator('.forge-grid').wait_for()
        assert read()['embers'] == 0
        hero('Varek')
        assert 'Fendrecendre' in p.locator('.forge-slots').inner_text()
        assert 'Il manque 15 braises' in p.locator('.forge-cost').inner_text()
        click('Retirer')
        assert 'varek' not in read()['worn']
        scene('expedition')
        p.locator('.card').first.wait_for()
        assert read(run)['gear'] == battle['gear']
        scene('taverne')
        p.get_by_text('Formation & Collection', exact=False).first.click()
        p.locator('.vc-hero-card').filter(has_text='Kael').first.click()
        p.locator('.vc-col-detail').get_by_text('Forge ›').click()
        p.locator('.forge-left h2').get_by_text('Kael').wait_for()
        if not page:
            second = ctx.new_page()
            second.goto(url)
            second.locator('.forge-grid').wait_for()
            click('Équiper')
            second.get_by_role('alert').first.wait_for()
            assert second.locator('.forge-actions button').last.is_disabled()
            second.close()
        p.evaluate("k=>localStorage[k]='invalide'", key)
        reload()
        p.get_by_role('alert').first.wait_for()
        assert p.evaluate('k=>localStorage[k]', key) == 'invalide'
        assert not errors, errors
        print(page or 'Vite', 'Forge, double clic, transfert, sauvegarde et combat OK', flush=True)
        ctx.close()
    browser.close()
    server.shutdown()
