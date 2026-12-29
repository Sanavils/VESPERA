"""Contrôle du livrable hors ligne avec Chromium et Playwright Python."""
from pathlib import Path
from shutil import which
import json

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = "http://localhost/VESPERA.html"
matches = json.loads((root / "tests/matches.json").read_text())
errors = []


def local(route):
    if route.request.url == url:
        route.fulfill(path=root / "dist/VESPERA.html", content_type="text/html; charset=utf-8")
    else:
        errors.append(route.request.url)
        route.abort()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"))
    page = browser.new_page()
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/*", local)
    page.goto(url, wait_until="networkidle")
    for width, height in [(1920, 1080), (2560, 1440), (3840, 2160), (1366, 768)]:
        page.set_viewport_size(dict(width=width, height=height))
        page.wait_for_timeout(450)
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
