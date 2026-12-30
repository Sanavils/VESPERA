"""Parcours sur profils jetables, dont conflit entre deux pages du même navigateur."""
import json, os
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
pictures = os.getenv('VESPERA_CAPTURES')
key = 'vespera.collection.v1'
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

handler = partial(Handler,directory=root/'dist')
with ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=which('chromium'))
    errors=[]
    for page in ['', 'VESPERA.html']:
        url=f'http://127.0.0.1:{server.server_port}/{page}'
        ctx=browser.new_context(viewport=dict(width=1366,height=768))
        p=ctx.new_page()
        p.set_default_timeout(10000)
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('response',lambda r: errors.append(r.url[:100]) if r.status>=400 else None)
        if page:
            p.on('request',lambda r:errors.append(r.url[:100]) if r.url.startswith('http') and r.resource_type!='document' else None)

        def get(k=key):
            return p.evaluate('k=>JSON.parse(localStorage.getItem(k))',k)
        def click(label):
            p.get_by_text(label,exact=True).click()
        def load(h='astres'):
            p.context.set_offline(False)
            if p.url.startswith(url):
                p.reload()
                p.evaluate("h=>location.hash=h",h)
            else:
                p.goto(url+'#'+h)
            p.context.set_offline(bool(page))
            p.locator('[data-scene='+h+']').wait_for()
        def snap(name):
            p.evaluate('document.fonts.ready')
            p.evaluate('Promise.all(Array.from(document.images,img=>img.decode()))')
            p.wait_for_timeout(560)
            if pictures and not page:
                p.screenshot(path=Path(pictures)/(name+'.png'))
        def validate_status(n):
            info=p.locator('.vc-banner-info [role=status]').inner_text()
            assert ('Aucun sceau disponible.' if not n else '1 invocation disponible.' if n==1 else f'{n} invocations disponibles.') in info,info
            assert (f'Il manque {10-n} sceau' + ('x' if n<9 else '') + ' pour ×10.' in info) if n<10 else 'manque' not in info
            assert p.get_by_text('Invoquer ×1 · 1 sceau').is_enabled()==(n>=1)
            assert p.get_by_text('Invoquer ×10 · 10 sceaux').is_enabled()==(n>=10)
        load()
        click('Voûte des astres')
        click('Invocations')
        click('Lancer l’invocation gratuite ×10')
        click('Passer l’animation')
        for n in [3,2,1]:
            click(f'Relancer ({n} rest.)')
            click('Passer l’animation')
        assert p.get_by_text('Aucune relance restante').is_disabled()
        pending=get()
        load()
        assert get()==pending and pending['rerolls']==3
        assert p.locator('.vc-pull-card').count()==10
        assert p.locator('.vc-dup-badge').count()==10-len(set(pending['pending']))
        snap('tirage')
        click('Confirmer · +5 sceaux')
        validate_status(5)
        confirmed=get()
        load()
        validate_status(5)
        assert get()==confirmed
        for w,h in [(1366,768),(1920,1080)]:
            p.set_viewport_size(dict(width=w,height=h))
            snap(f'invocations-{w}')
            assert p.locator('.vc-banner-info').evaluate('e=>e.scrollHeight<=e.clientHeight+1')
            click('Probabilités')
            click('Fermer')
            click('Historique (10)')
            click('Fermer')
        click('Invoquer ×1 · 1 sceau')
        click('Passer l’animation')
        assert get()['seals']==4 and get()['total']==11
        validate_status(4)
        print(page,'Relances, reprise, confirmation et invocation ×1 OK',flush=True)
        for i,stone in enumerate(['Cendres du trône','Anneau sans nom','Éclat de nuit']):
            p.evaluate("location.hash='accueil'")
            click('Rejouer le prologue')
            click('Recommencer')
            for name in ['Archives','Copier dans le journal','Taverne ›','Choisir Varek','Marché ›',stone,'Prendre l’offrande','Forge ›','Graver le sceau','Observatoire ›','Lune','Couronne','Soleil','Grand portail ›','Révéler le souvenir']:
                click(name)
            click(f'Souvenirs · {i+1}/3')
            p.locator('.memory-art').first.wait_for()
            assert get()['seals']==6 and len(get('vespera.sanctuaire.v1')['memories'])==i+1
            assert p.locator('.memory-art').count()==i+1
            snap(f'souvenirs-{i+1}')
        print(page,'Trois récits et une seule prime OK',flush=True)
        # Reprise de profils de test créés avant le correctif.
        for n in [0,1,9,10]:
            state=get()
            state.update(seals=n,shards=100)
            p.evaluate('([k,v])=>localStorage.setItem(k,JSON.stringify(v))',[key,state])
            load()
            validate_status(n)
        click('Invoquer ×10 · 10 sceaux')
        click('Passer l’animation')
        assert get()['total']==21 and get()['seals']==0
        amount=get()['shards']
        click(f'Marché · {amount} fragments')
        click('Échanger 100 fragments → 1 sceau')
        assert get()['seals']==1 and get()['shards']==amount-100
        assert not errors,errors
        if not page:
            load()
            second=p.context.new_page()
            second.goto(url+'#astres')
            second.get_by_text('Invoquer ×1 · 1 sceau').click()
            p.locator('#alerte').wait_for()
            assert p.get_by_text('Invoquer ×1 · 1 sceau').is_disabled()
            assert get()['seals']==0 and get()['total']==22
            second.close()
            p.evaluate("k=>localStorage.setItem(k,'illisible')",key)
            load()
            p.locator('#alerte').wait_for()
            assert p.evaluate("k=>localStorage.getItem(k)",key)=='illisible'
            print('Conflit entre onglets et protection de la collection OK',flush=True)
        print(page,'Soldes 0/1/9/10, ×10 et Marché OK',flush=True)
        p.context.close()
    browser.close()
    server.shutdown()
