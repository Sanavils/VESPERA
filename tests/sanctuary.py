"""Parcours de l’export autonome, sans dépendance au serveur après chargement."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
handler = partial(SimpleHTTPRequestHandler, directory=root / "dist")
key = "vespera.sanctuaire.v1"
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport=dict(width=1366, height=768))
    p.set_default_timeout(12000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('request', lambda r: errors.append(r.url[:100]) if r.url.startswith("http") and r.resource_type != "document" else None)
    p.add_init_script("""
        window.tracks = new Set()
        const play = HTMLMediaElement.prototype.play
        HTMLMediaElement.prototype.play = function() {
            tracks.add(this)
            window.song = this
            return play.call(this)
        }
    """)
    url = f'http://127.0.0.1:{server.server_port}/VESPERA.html'

    def load():
        p.context.set_offline(False)
        p.reload() if p.url.startswith(url) else p.goto(url)
        p.locator('#vespera').wait_for()
        p.context.set_offline(True)

    def click(text):
        p.get_by_text(text, exact=True).click()

    def stored():
        return p.evaluate("key=>JSON.parse(localStorage.getItem(key))", key)

    def old_saves():
        return p.evaluate("""['vespera:combat:1','vespera:expedition:2','vespera:bestiaire:1','vespera.collection.v1'].map(k=>localStorage.getItem(k))""")

    def fit():
        p.evaluate("document.fonts.ready")
        assert p.evaluate("""[...document.querySelectorAll('#vue button')].every(b=>{
           const {x,y,width,height}=b.getBoundingClientRect()
           return x>=0 && y>=0 && x+width<=innerWidth+1 && y+height<=innerHeight+1
           && document.elementFromPoint(x+width/2,y+height/2)?.closest('button')===b
        })"""), p.url
        p.evaluate("Promise.all(Array.from(document.images,img=>img.decode()))")
        p.evaluate("""async()=>{let img=new Image()
           img.src=getComputedStyle(document.getElementById('decor')).backgroundImage.slice(5,-2)
           await img.decode()}""")

    load()
    fit()
    assert p.evaluate("tracks.size===0 && [...document.fonts].some(f=>f.family==='Serment'&&f.status==='loaded')")
    p.keyboard.press('Tab')
    assert p.evaluate("getComputedStyle(document.activeElement).outlineStyle==='solid'")
    click("Crédits")
    p.wait_for_function("window.song && !song.paused && song.currentTime>0")
    for hidden in [True,False]:
        p.evaluate('''v=>{
            Object.defineProperty(document,'hidden',{value:v,configurable:true})
            document.dispatchEvent(new Event('visibilitychange'))
            delete document.hidden
        }''',hidden)
        assert p.evaluate('song.paused')==hidden
    p.keyboard.press('Escape')
    click("Paramètres")
    p.locator('input[type=range]').first.fill('31')
    p.locator('input[type=range]').last.fill('22')
    p.get_by_label('Mouvements réduits').check()
    p.get_by_label('Muet').check()
    assert p.evaluate('song.paused && song.volume===0')
    p.keyboard.press('Escape')
    p.get_by_title('Activer le son').click()
    assert p.evaluate('Math.abs(song.volume-.65*.31)<.00001 && !song.paused')
    assert stored()['fx']==22
    click('Nouvelle partie')
    p.locator('.carte .lieu').first.wait_for()
    assert p.locator('.lieu').count()==7
    for w,h in [(1920,1080),(1366,768)]:
        p.set_viewport_size(dict(width=w,height=h))
        fit()
        for place in ['Grand portail','Forge','Marché','Taverne','Observatoire','Archives']:
            click(place)
            p.locator('.panneau, .vc-board').wait_for()
            fit()
            if place=='Grand portail':
                assert p.get_by_text('Observatoire · Invocation gratuite ›').is_visible()
            p.keyboard.press("Escape")
            p.locator('.carte .lieu').first.wait_for()
    print('Sept lieux, audio et deux résolutions OK', flush=True)
    click('Observatoire')
    click('Lancer l’invocation gratuite ×10')
    click('Confirmer · +5 sceaux')
    p.get_by_text('5 invocations disponibles.',exact=False).wait_for()
    p.keyboard.press('Escape')
    click('Archives')
    click('Copier dans le journal')
    p.keyboard.press('j')
    p.locator('dialog[open] blockquote').wait_for()
    p.keyboard.press('j')
    click('Taverne ›')
    click('Soren')
    click('Choisir Soren')
    click('Marché ›')
    click('Éclat de nuit')
    click('Prendre l’offrande')
    click('Forge ›')
    click('Graver le sceau')
    click('Observatoire ›')
    click('Soleil')
    assert stored()['runes']==[]
    click('Lune')
    load()
    assert p.locator('.choix.ok').inner_text().endswith("Lune")
    assert stored()['reduce'] and stored()['music']==31
    click('Couronne')
    click('Soleil')
    click('Grand portail ›')
    click('Révéler le souvenir')
    assert stored()['complete']
    click('Souvenirs · 1/3')
    p.locator('.memory-art').wait_for()
    click('Bestiaire')
    p.locator('.entries').wait_for()
    p.keyboard.press("Escape")
    p.locator('.panneau, .vc-board').wait_for()
    p.keyboard.press("Escape")
    click('Grand portail')
    click('Duel')
    p.locator('[aria-label="Pause"]').click()
    p.locator('.to-hub').click()
    click('Grand portail')
    click('Lancer l’expédition')
    p.locator('.enter').click()
    p.locator('[aria-label="Pause"]').click()
    p.locator('.to-hub').click()
    click('Grand portail')
    click('Reprendre l’expédition · étape 1')
    p.locator('[aria-label="Pause"]').click()
    p.locator('.to-hub').click()
    p.locator('.carte .lieu').first.wait_for()
    assert p.evaluate('tracks.size===1')
    before=old_saves()
    assert all(before)
    print('Reprise des astres, souvenir, duel et expédition OK',flush=True)
    p.get_by_title("Paramètres").click()
    with p.expect_download() as download:
        click("Exporter")
    exported = download.value.path().read_bytes()
    assert json.loads(exported)==stored()
    p.keyboard.press("Escape")
    p.locator('dialog').wait_for(state="detached")
    p.keyboard.press("Escape")
    click("Rejouer le prologue")
    click("Annuler")
    assert stored()['complete']
    click("Rejouer le prologue")
    click("Recommencer")
    assert stored()['memories']==['cristal'] and not stored()['complete']
    assert old_saves()==before
    p.evaluate("key=>localStorage.setItem(key,'corrompu')",key)
    load()
    p.locator('#alerte').wait_for()
    click('Taverne')
    p.get_by_title('Paramètres').click()

    def upload(data):
        p.locator('input[type=file]').set_input_files(dict(name='test.json',mimeType='application/json',buffer=data))
    upload(b'{}')
    p.get_by_text('Sauvegarde invalide.',exact=False).wait_for()
    upload(b' '*64001)
    p.get_by_text('Fichier trop volumineux',exact=False).wait_for()
    upload(exported)
    click("Annuler")
    assert p.evaluate("key=>localStorage.getItem(key)",key)=='corrompu'
    p.get_by_title("Paramètres").click()
    upload(exported)
    click('Confirmer l’import')
    p.locator('.carte .lieu').first.wait_for()
    assert stored()==json.loads(exported)
    assert old_saves()==before and not errors, errors
    p.keyboard.press('Escape')
    click('Continuer')
    p.locator('.lieu').first.wait_for()
    assert stored()['complete']
    blank = dict(stored(),started=False,read=False,hero="",stone="",sealed=False,runes=[],complete=False,seen=[],memories=[])
    p.get_by_title('Paramètres').click()
    upload(json.dumps(blank).encode())
    click('Confirmer l’import')
    p.locator('.accueil').wait_for()
    assert stored()==blank and old_saves()==before and not errors, errors
    print('Export, import, protection du stockage et sauvegardes indépendantes OK')
    browser.close()
    server.shutdown()
