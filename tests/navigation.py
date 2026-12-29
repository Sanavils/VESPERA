"""Contrôle du build sous un préfixe et de la découverte entre deux tentatives."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
handler = partial(SimpleHTTPRequestHandler, directory=root)
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={"width": 1920, "height": 1080})
    p.set_default_timeout(9000)
    errors = []
    p.on('response', lambda r: errors.append(r.url[:100]) if r.status>=400 else None)
    p.on('pageerror', lambda e: errors.append(str(e)))
    url = f'http://127.0.0.1:{server.server_port}/dist/'
    p.goto(url, wait_until='networkidle')
    p.get_by_role('button',name='Bestiaire').click()
    assert p.locator('.entries button:enabled').count()==0
    assert p.locator('.entries button').count()==13
    p.get_by_text('Expédition ›').click()
    p.locator('header nav button').last.click()
    p.get_by_text('Nouvelle expédition').click()
    p.locator('input[type=number]').fill("3")
    p.get_by_text('Commencer').click()
    for width,height in [(1920,1080),(1366,768)]:
        p.set_viewport_size(dict(width=width,height=height))
        p.wait_for_timeout(350)
        for obj in p.locator('.waypoint,.x-bag,.x-brief,.enter,.x-nav,.life').all():
            box = obj.bounding_box()
            assert box['x']>=-1 and box['x']+box['width']<=width+1
            assert box['y']>=-1 and box['y']+box['height']<=height+1
    p.locator('.enter').click()
    p.locator('.mob').first.wait_for()
    assert p.locator('.mob').count()==2
    p.keyboard.press('1')
    p.locator('.chosen').wait_for()
    p.keyboard.press('ArrowRight')
    p.locator('.estimate').wait_for()
    p.keyboard.press("Escape")
    p.locator('[aria-label="Pause"]').click()
    p.get_by_text('Abandonner',exact=True).click()
    p.get_by_text('Confirmer l’abandon').click()
    p.get_by_text('Nouvelle expédition').click()
    p.get_by_text('Commencer').click()
    p.get_by_role('button',name='Bestiaire').click()
    p.reload(wait_until='networkidle')
    p.get_by_label('Zone').select_option(label="Sylve")
    p.get_by_label('Rang').select_option(label="Ordinaire")
    p.get_by_label('Recherche').fill('ronce')
    assert p.locator('.entries button:enabled').count()==1
    assert 'Lame des ronces' in p.locator('.page').inner_text()
    assert not errors,errors
    print('Chemin relatif, résolutions PC, doublons, abandon, reprise et bestiaire OK')
    browser.close()
    server.shutdown()
