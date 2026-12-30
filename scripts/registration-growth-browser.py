"""Real UI flow with mocked auth and engagement. Never contacts real APIs."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from urllib.parse import urlencode
from playwright.sync_api import sync_playwright
import base64
import json
import os
import uuid

ROOT = Path(__file__).resolve().parents[1] / "dist"
s = ThreadingHTTPServer(("127.0.0.1",0), partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
Thread(target=s.serve_forever,daemon=True).start()
url = f"http://127.0.0.1:{s.server_port}"
account_id = str(uuid.uuid4())
token = "fake."+base64.urlsafe_b64encode(json.dumps({"sub":account_id}).encode()).decode().rstrip("=")+".fake"
Funnel = {"signup_invite_shown", "signup_invite_clicked", "signup_viewed", "signup_submitted", "signup_acknowledged", "login_succeeded"}
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE"),headless=True,args=["--no-sandbox","--mute-audio","--disable-dev-shm-usage","--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader"])
    for choice in ("accepted","rejected","legacy"):
        mobile = choice != "accepted"
        ctx = browser.new_context(locale="es-CL",viewport={"width":390 if mobile else 1280,"height":844 if mobile else 900},is_mobile=mobile,has_touch=mobile,service_workers="block")
        sent = []
        auth_calls = []
        errors = []
        auth_mode = {"two_factor": choice == "accepted", "failed_registration": False}

        def mock(route):
            req = route.request
            path = req.url.split("?")[0]
            if path.endswith("/api/v1/engagement"):
                items = req.post_data_json
                sent.extend((e,req.headers) for e in items)
                route.fulfill(status=200,json={"accepted":len(items)})
            elif path.endswith("/auth/register"):
                auth_calls.append("register")
                route.fulfill(status=400 if auth_mode["failed_registration"] else 200,json={"detail":"generic"})
            elif path.endswith("/auth/login"):
                auth_calls.append("login")
                data = {"requires_totp":True,"challenge_token":"synthetic-challenge","expires_in":300} if auth_mode["two_factor"] else {"access_token":token,"refresh_token":"synthetic-refresh"}
                route.fulfill(status=200,json=data)
            elif path.endswith("/auth/login/verify-totp"):
                auth_calls.append("2fa")
                route.fulfill(status=200,json={"access_token":token,"refresh_token":"synthetic-refresh"})
            elif path.endswith("/auth/me"):
                route.fulfill(status=200,json={"id":account_id,"email":"test@example.invalid","display_name":"Prueba","email_verified":True})
            elif path.endswith("/favorites") or path.endswith("/frequencies") or path.endswith("/alarms"):
                route.fulfill(status=200,json=[])
            elif "/api/" in path:
                route.fulfill(status=404,json={})
            elif not path.startswith(url):
                route.abort()
            else:
                route.continue_()

        ctx.route("**/*",mock)
        initial = "accepted" if choice == "legacy" else choice
        code = f"""
        localStorage.setItem('vyneural-cookie-consent-v2',{json.dumps(initial)});
        localStorage.setItem('vyneural-cookie-consent-v3',{json.dumps(initial)});
        localStorage.setItem('vyneural-cookie-no-reminder-v3','1');
        localStorage.setItem('vyneural-welcome-premium-v1','1');
        localStorage.setItem('ob-quickstart-v1','true');
        sessionStorage.setItem('vyneural-cookie-prompt-visit-v3','1');
        sessionStorage.setItem('vyneural-cookie-prompt-visit-v4','1');
        """
        if choice != "legacy":
            code += f"localStorage.setItem('vyneural-cookie-consent-v4',{json.dumps(choice)});"
        ctx.add_init_script(code)
        page = ctx.new_page()
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(url,wait_until="domcontentloaded")
        hero = page.locator('[data-account-invite="hero"]')
        fav = page.locator('[data-account-invite="favorites"]')
        hero.wait_for(state="visible")
        assert not fav.is_visible()
        assert not page.locator("#auth-modal").is_visible()
        # Guests retain the favorite immediately; the invitation does not open auth.
        star = page.locator(".card:visible .card-star").first
        star.click()
        assert star.get_attribute("aria-pressed") == "true"
        assert json.loads(page.evaluate("localStorage.getItem('ob-favs-v1')"))
        fav.wait_for(state="visible")
        assert not page.locator("#auth-modal").is_visible()
        assert "este dispositivo" in fav.inner_text()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2")
        fav.get_by_role("button",name="No ahora").click()
        assert not fav.is_visible()
        # Explicit signup action opens the registration form, never logs in.
        hero.get_by_role("button",name="Crear cuenta gratis").click()
        page.locator("#auth-modal").wait_for(state="visible")
        assert page.locator("#auth-title").inner_text()=="Crear cuenta"
        assert not page.locator("#auth-marketing-consent").is_checked()
        page.locator("#auth-submit").click() # invalid, no network submission
        assert not auth_calls
        assert not any(e["kind"]=="signup_submitted" for e,_ in sent)
        page.locator("#auth-email").fill("test@example.invalid")
        page.locator("#auth-password").fill("TestPassword123")
        page.locator("#auth-confirm").fill("TestPassword123")
        page.locator("#auth-terms").check()
        page.locator("#auth-age-18").check()
        if choice == "accepted":
            auth_mode["failed_registration"] = True
            page.locator("#auth-submit").click()
            page.locator("#auth-error").wait_for(state="visible")
            auth_mode["failed_registration"] = False
        page.locator("#auth-submit").click()
        page.locator("#auth-view-sent").wait_for(state="visible")
        assert page.evaluate("localStorage.getItem('vyneural_access_token')") is None
        assert "register" in auth_calls
        # Login through the normal tab (2FA included; challenge is not success).
        page.locator("#sent-done").click()
        hero.get_by_role("button",name="Crear cuenta gratis").click()
        page.locator('.auth-tab[data-mode="login"]').click()
        page.locator("#auth-email").fill("test@example.invalid")
        page.locator("#auth-password").fill("TestPassword123")
        page.locator("#auth-submit").click()
        if auth_mode["two_factor"]:
            page.locator("#auth-view-totp").wait_for(state="visible")
            assert not any(e["kind"]=="login_succeeded" for e,_ in sent)
            page.locator("#totp-code").fill("123456")
            page.locator("#totp-submit").click()
        page.locator("#auth-modal").wait_for(state="hidden")
        hero.wait_for(state="hidden")
        assert not fav.is_visible()
        page.wait_for_timeout(1000)
        # Registered listener still plays audio with actual seconds.
        overlay=page.get_by_role("button",name="Ahora no")
        if overlay.count() and overlay.first.is_visible():
            overlay.first.click()
        page.locator("#play-btn").click()
        page.wait_for_timeout(6100)
        page.locator("#play-btn").click()
        page.wait_for_timeout(1000)
        funnel = [(e,h) for e,h in sent if e["kind"] in Funnel]
        if choice == "accepted":
            kinds = [e["kind"] for e,_ in funnel]
            assert kinds.count("signup_invite_clicked")==2,kinds
            assert kinds.count("signup_viewed")==2,kinds
            assert kinds.count("signup_submitted")==2,kinds
            assert kinds.count("signup_acknowledged")==1,kinds
            assert kinds.count("login_succeeded")==1,kinds
            shown_sources=[e["source"] for e,_ in funnel if e["kind"]=="signup_invite_shown"]
            assert len(shown_sources)==len(set(shown_sources)),shown_sources
            for e,h in funnel:
                expected_source = {"signup_hero","signup_favorites","signup_summary"} if e["kind"]=="signup_invite_shown" else {"signup_hero"} if e["kind"]=="signup_invite_clicked" else {"account"}
                assert e["source"] in expected_source and e["seconds"]==0 and e["plan"]==""
                assert e["session"]==e["event_id"]
                assert "example.invalid" not in json.dumps(e)
                assert "TestPassword123" not in json.dumps(e)
                if e["kind"]=="login_succeeded":
                    assert h.get("authorization")=="Bearer "+token
                else:
                    assert not h.get("authorization")
            assert any(e["kind"]=="heartbeat" and e["seconds"]>0 and h.get("authorization")=="Bearer "+token for e,h in sent)
        elif choice == "legacy":
            assert not funnel
            assert any(e["kind"]=="heartbeat" and e["seconds"]>0 for e,_ in sent)
        else:
            assert not sent,sent
            assert page.evaluate("localStorage.getItem('vy-measure-device')") is None
        assert not errors,errors
        print(f"{choice}: non-blocking favorite and signup, valid login, {len(funnel)} funnel events",flush=True)
        ctx.close()
    browser.close()
s.shutdown()
