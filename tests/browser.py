"""Contrôle du livrable hors ligne avec Chromium et Playwright Python."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from threading import Thread
from pathlib import Path
from shutil import which
import json

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
handler = partial(SimpleHTTPRequestHandler, directory=root / "dist")
matches = json.loads((root / "tests/matches.json").read_text())
errors = []


def local(route):
    if route.request.url == url:
        route.continue_()
    else:
        errors.append(route.request.url)
        route.abort()


# Le serveur de test ne fournit que le fichier autonome, sans transfert Base64 via Playwright.
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    url = f"http://127.0.0.1:{server.server_port}/VESPERA.html"
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which("chromium"))
    page = browser.new_page()
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/*", local)
    page.add_init_script("""
        window.samples = new Set()
        const start = AudioBufferSourceNode.prototype.start
        AudioBufferSourceNode.prototype.start = function(...args) {
            samples.add(this.buffer)
            return start.apply(this, args)
        }
        const play = HTMLMediaElement.prototype.play
        HTMLMediaElement.prototype.play = function(...args) {
            window.track = this
            return play.apply(this, args)
        }
    """)
    page.goto(url + "#duel", wait_until="networkidle")
    page.locator(".card").first.wait_for()
    page.wait_for_function("document.fonts.status==='loaded'")
    page.context.set_offline(True)
    for _ in range(2):
        page.keyboard.press("1")
        page.locator(".chosen").wait_for()
        page.keyboard.press("Enter")
        page.wait_for_selector("main.busy", state="attached")
        page.wait_for_selector("main:not(.busy)", state="attached")
    page.wait_for_function("window.track?.currentTime > 0 && !track.paused && samples.size === 3")
    print("Musique et trois bruitages hors connexion OK", flush=True)
    page.context.set_offline(False)
    page.evaluate("localStorage.clear()")
    page.reload(wait_until="networkidle")
    for width, height in [(1920, 1080), (2560, 1440), (3840, 2160), (1366, 768)]:
        page.set_viewport_size(dict(width=width, height=height))
        page.wait_for_timeout(450)
        page.wait_for_function("""() => Math.abs(document.querySelector('main').getBoundingClientRect().width - Math.min(innerWidth, innerHeight*16/9)) < 1""")
        assert page.locator(".card").count() == 6
        assert page.evaluate("Array.from(document.images).every(i=>i.naturalWidth>0)")
        for item in page.locator(".unit,.card,.end,.ultimate,.tools,.brand,.timeline").all():
            box = item.bounding_box()
            assert box["x"] >= -1 and box["x"] + box["width"] <= width + 1, box
            assert box["y"] >= -1 and box["y"] + box["height"] <= height + 1, box
        print(width, "OK", flush=True)

    page.locator(".card").nth(3).hover()
    page.locator(".estimate").wait_for()
    page.locator(".card").nth(3).click(button="right")
    assert "Critique" in page.locator("dialog").inner_text()
    page.keyboard.press("Escape")
    page.keyboard.press("1")
    page.locator(".chosen").wait_for()
    page.keyboard.press("Escape")
    assert page.locator(".chosen").count() == 0
    page.locator(".card").nth(3).drag_to(page.locator(".roi"))
    page.wait_for_selector("main:not(.busy)", state="attached")
    assert page.locator(".card").count() == 5
    page.reload(wait_until="networkidle")
    assert page.locator(".card").count() == 5
    page.keyboard.press("1")
    page.keyboard.press("Enter")
    page.wait_for_selector("main:not(.busy)", state="attached")
    assert page.locator(".card").count() == 4
    page.locator('[aria-label="Pause"]').click()
    page.get_by_role("slider", name="Musique").fill("28")
    page.get_by_role("checkbox", name="Muet").check()
    page.reload(wait_until="networkidle")
    page.locator('[aria-label="Pause"]').click()
    assert page.get_by_role("slider", name="Musique").input_value() == "28"
    assert page.get_by_role("checkbox", name="Muet").is_checked()
    page.locator(".settings button").last.click()
    page.get_by_role("checkbox", name="Mouvements réduits").check()
    page.get_by_text("Rejouer · même graine").click()
    for game in matches:
        for step in game["steps"]:
            if step:
                card = step["cardId"]
                page.locator(".ultimate" if card.endswith("U1") else f'[data-card="{card}"]').click()
                page.locator(".valid." + step["target"]).click()
            else:
                page.locator(".end").click()
            page.wait_for_selector("main:not(.busy)", state="attached")
        assert page.locator("h1").inner_text() == game["result"]
        print(game["result"], "OK", flush=True)
        page.get_by_text("Rejouer · même graine").click()
    page.locator('[aria-label="Pause"]').click()
    page.get_by_text("Nouvelle graine").click()
    assert page.locator(".card").count() == 6
    assert not errors, errors
    browser.close()
    server.shutdown()
