"""Real UI smoke test for premium catalog; all API requests are fixtures."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright
import base64
import json
import os
import uuid

root = Path(__file__).resolve().parents[1] / "dist"
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(root)))
Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}/"
account = str(uuid.uuid4())
token = "fixture." + base64.urlsafe_b64encode(json.dumps({"sub": account}).encode()).decode().rstrip("=") + ".fixture"
presets = [("especial-111", 111, 4), ("especial-174", 174, 3), ("especial-285", 285, 10), ("especial-432", 432, 2)]

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE"),
        headless=True, args=["--no-sandbox", "--mute-audio", "--disable-dev-shm-usage",
            "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"])

    def open_page(kind, path=""):
        ctx = browser.new_context(locale="es-CL",viewport={"width": 1280,"height": 900}, service_workers="block",
            reduced_motion="reduce")
        saved = []
        errors = []
        def route_request(route):
            req = route.request
            parsed = urlparse(req.url)
            if parsed.path == "/api/v1/payments/status":
                route.fulfill(status=200, json={"is_premium": kind == "premium"})
            elif parsed.path == "/api/v1/auth/me":
                route.fulfill(status=200, json={"id": account, "email": "fixture@example.invalid",
                    "display_name": "Fixture", "email_verified": True})
            elif parsed.path == "/api/v1/payments/plans":
                route.fulfill(status=200, json={"plans": {"monthly": {"amount": 9990}}})
            elif parsed.path == "/api/v1/frequencies":
                if req.method == "POST":
                    body = req.post_data_json
                    saved.append(body)
                    route.fulfill(status=201, json={"id": str(uuid.uuid4()), **body})
                else:
                    route.fulfill(status=200, json=[])
            elif parsed.path.endswith(("/favorites", "/alarms", "/itineraries")):
                route.fulfill(status=200, json=[])
            elif parsed.path == "/health":
                route.fulfill(status=200, json={"status": "ok"})
            elif "/api/" in parsed.path:
                route.fulfill(status=404, json={})
            elif req.url.startswith(url):
                route.continue_()
            else:
                route.abort()
        ctx.route("**/*", route_request)
        init = """
          localStorage.setItem('ob-quickstart-v1', 'true');
          localStorage.setItem('vyneural-welcome-premium-v1', '1');
          localStorage.setItem('vyneural-cookie-no-reminder-v3', '1');
          for (const v of [2,3,4,5]) localStorage.setItem('vyneural-cookie-consent-v'+v, 'rejected');
          sessionStorage.setItem('vyneural-cookie-prompt-visit-v5', '1');
        """
        if kind != "guest":
            init += f"localStorage.setItem('vyneural_access_token',{json.dumps(token)});"
        ctx.add_init_script(init)
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url + path, wait_until="domcontentloaded")
        page.wait_for_function("Boolean(window.__vyneural && window.__vyneuralAuth)")
        page.locator("#play-btn").wait_for()
        return ctx, page, saved, errors

    def check_config(page, base, beat):
        page.wait_for_function(
            "([base,beat])=>{const s=window.__vyneural.state();return s.base===base&&s.beat===beat;}",
            arg=[base,beat])
        assert f"Izquierda: {base} Hz" in page.locator("#status-freqs").inner_text()

    def show_specials(page):
        page.locator('[data-goal="especiales"].band-chip').click()
        for id_,base,beat in presets:
            card = page.locator(f'.state-group[data-goal="especiales"] .card[data-id="{id_}"]')
            assert card.is_visible(), id_
            assert card.locator(".card-icon svg").count() == 1
            assert card.locator(".card-freqs").inner_text() == f"{base} Hz · {base+beat} Hz"

    # Browsing the category does not retune or activate a premium profile.
    # Clicking a Premium card opens login for a guest and the genuine
    # Premium offer for a logged-in but ineligible synthetic user.
    for kind in ("guest","free"):
        ctx,page,saved,errors = open_page(kind)
        initial = page.evaluate("window.__vyneural.state().state")
        show_specials(page)
        assert page.evaluate("window.__vyneural.state().state") == initial
        for id_,_,_ in presets:
            page.locator(f'.card[data-id="{id_}"]').click()
            if kind == "guest":
                page.locator("#auth-modal").wait_for(state="visible")
                page.locator("#auth-close").click()
            else:
                page.locator("#premium-required-modal").wait_for(state="visible")
                page.locator(".premium-offer-close").click()
            assert page.evaluate("window.__vyneural.state().state") == initial
        assert not saved and not errors, errors
        print(f"{kind}: four Premium card gates, no state change.", flush=True)
        ctx.close()

    # Eligible user: each card is an actual selectable new audio configuration.
    ctx,page,saved,errors = open_page("premium")
    show_specials(page)
    for id_,base,beat in presets:
        page.locator(f'.card[data-id="{id_}"]').click()
        check_config(page,base,beat)
        assert page.evaluate("window.__vyneural.state().state") == id_
    # Families still re-tune as before; exact effective values are in status.
    if not page.locator("#settings-body").is_visible():
        page.locator("#settings-toggle").click()
    page.locator('#carrier-options [data-carrier="solfeggio"]').click()
    check_config(page,528,2)
    page.locator('#carrier-options [data-carrier="estandar"]').click()
    check_config(page,432,2)

    print("premium: all card selections and carrier changes verified.", flush=True)
    # Persist through actual UI controls, not only the serializer.
    page.locator("#session-share-btn").click()
    share = page.locator('dialog[aria-label="Compartir sesión"]')
    share.wait_for(state="visible")
    wa = share.locator(".session-dialog-whatsapp").get_attribute("href")
    message = parse_qs(urlparse(wa).query)["text"][0]
    session_url = message.split("https://www.vyneural.cl/")[-1]
    snap = json.loads(parse_qs(urlparse(session_url).query)["session"][0])
    assert (snap["state"],snap["base"],snap["beat"]) == ("especial-432",432,2)
    assert "autostart" not in parse_qs(urlparse(session_url).query)
    share.locator("[data-close]").click()
    page.locator("#session-save-btn").click()
    dialog = page.locator('dialog[aria-label="Guardar sesión"]')
    dialog.wait_for(state="visible")
    dialog.locator('input[name="session-name"]').fill("Fixture Especial 432")
    dialog.locator('button[type="submit"]').click()
    dialog.wait_for(state="hidden")
    assert len(saved) == 1
    assert saved[0]["carrier_frequency"] == 432 and saved[0]["beat_frequency"] == 2
    assert saved[0]["config"]["session"]["state"] == "especial-432"

    print("premium: shared fixed config and cloud-save fixture payload verified.", flush=True)
    # Real WebAudio start/pause; no physical Android hardware asserted.
    page.locator("#play-btn").click()
    page.wait_for_function("window.__vyneural.state().playing && window.__audioProbe().stats?.ctxState==='running'")
    page.locator("#play-btn").click()
    page.wait_for_function("!window.__vyneural.state().playing")
    assert not errors,errors
    print("premium: four exact profiles, retuning, save payload, share, WebAudio play/pause.", flush=True)
    ctx.close()

    # The established design permits a fixed shared session to be reproduced
    # as a guest without giving permission to choose/edit the paid profile.
    ctx,page,saved,errors = open_page("guest", session_url)
    check_config(page,432,2)
    assert not page.evaluate("window.__vyneural.state().playing")
    assert page.evaluate("window.__vyneural.state().state") != "especial-432"
    assert not errors,errors
    print("guest recipient: exact shared fixed config, no autoplay or paid preset selection.", flush=True)
    ctx.close()
    browser.close()
server.shutdown()
