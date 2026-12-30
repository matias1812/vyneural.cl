"""Isolated browser verification of real summary markup and review module.

The synthetic fixture supplies account state and records requested reviews;
Play Store links are intercepted without leaving the fixture, and all other
network requests outside the loopback server are blocked.
"""
import os
import re
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
markup = re.search(r'<aside id="app-review-card".*?</aside>', (root / "index.html").read_text(encoding="utf-8"), re.S).group(0)
page_html = ('<!doctype html><html lang="es"><head><meta charset="utf-8">'
             '<meta name="viewport" content="width=device-width,initial-scale=1">'
             '<link rel="stylesheet" href="/src/style.css"><link rel="stylesheet" href="/src/ui/app-review.css">'
             '</head><body><div class="modal"><div class="modal-card summary-card">' + markup +
             """</div></div><script type="module">
import { wireAppReview } from '/src/ui/app-review.js';
import { setLanguage } from '/src/core/language.js';
const fixture=window.fixture={native:true,verified:true,person:'user-a',now:1800000000000,posts:[],clicks:[],changes:0,fail:false};
window.pref = new Map();
window.review=wireAppReview({isNative:()=>fixture.native,verifiedAccount:()=>fixture.verified,identity:()=>fixture.person,
  now:()=>fixture.now,storage:{getItem:key=>pref.get(key)||null,setItem:(key,value)=>pref.set(key,value)},
  publish:async payload=>{fixture.posts.push(payload);if(fixture.fail)throw Error('mock unavailable');}});
window.setReviewLanguage=setLanguage;
document.addEventListener('vyneural:comments-updated',()=>fixture.changes++);
document.querySelector('[data-review-play]').addEventListener('click',event=>{event.preventDefault();fixture.clicks.push(event.currentTarget.href);});
</script></body></html>""").encode("utf-8")


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass

    def do_GET(self):
        if self.path == "/fixture":
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(page_html)))
            self.end_headers()
            self.wfile.write(page_html)
        else:
            super().do_GET()


server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(root)))
Thread(target=server.serve_forever, daemon=True).start()
origin=f"http://127.0.0.1:{server.server_port}"
link="https://play.google.com/store/apps/details?id=com.vyneural.bineural"
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE"), headless=True,
                                    args=["--no-sandbox", "--mute-audio"])
        context = browser.new_context(locale="es-CL",viewport={"width":390,"height":844}, is_mobile=True, has_touch=True)
        context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin+"/") else route.abort())
        page=context.new_page()
        errors=[]
        page.on("pageerror",lambda error: errors.append(str(error)))
        page.goto(origin+"/fixture")
        page.wait_for_function("window.review")
        card=page.locator("#app-review-card")
        play=page.locator("[data-review-play]")
        form=page.locator("#app-review-form")
        button=page.locator("[data-review-submit]")
        page.evaluate("fixture.native=true; review.showSummary(119)")
        expect(card).to_be_hidden()
        page.evaluate("fixture.native=true; review.showSummary(120)")
        expect(card).to_be_hidden()
        page.evaluate("review.showSummary(120)")
        expect(card).to_be_visible()
        expect(play).to_have_attribute("href",link)
        expect(play).to_be_visible()
        expect(form).to_be_hidden()
        expect(play).to_have_attribute("target","_self")
        page.locator("[data-review-expand]").click()
        expect(form).to_be_visible()
        for rating in range(1,6):
            page.get_by_role("radio",name=f"{rating} de 5 estrellas").check()
            expect(play).to_be_visible()
            expect(play).to_have_attribute("href",link)
        # Negative review is accepted exactly like positive.
        page.get_by_role("radio",name="1 de 5 estrellas").check()
        page.locator("[data-review-content]").fill("Opinión crítica de prueba")
        button.click()   # HTML validation prevents unconsented publication.
        assert page.evaluate("fixture.posts.length")==0
        page.locator("[data-review-consent]").check()
        page.evaluate("fixture.verified=false; document.dispatchEvent(new Event('vyneural:auth'))")
        expect(button).to_be_disabled()
        expect(play).to_be_visible()
        page.evaluate("fixture.verified=true; document.dispatchEvent(new Event('vyneural:auth')); fixture.fail=true")
        button.click()
        expect(page.locator("[data-review-status]")).to_contain_text("No pudimos confirmar")
        expect(play).to_be_visible()
        assert page.evaluate("fixture.clicks.length")==0
        page.evaluate("fixture.fail=false")
        button.click()
        expect(page.locator("[data-review-status]")).to_contain_text("Ya se publicó")
        assert page.evaluate("fixture.posts[1]")=={"rating":1,"content":"Opinión crítica de prueba"}
        assert page.evaluate("fixture.changes")==1
        expect(play).to_have_attribute("href",link)
        assert page.evaluate("fixture.clicks.length")==0
        page.evaluate("setReviewLanguage('en')")
        expect(play).to_contain_text("Review on Google Play")
        page.screenshot(path=str(root.parent/"vyneural-review-expanded-native-success.png"),animations="disabled")
        play.click()
        assert page.evaluate("fixture.clicks")==[link]
        page.evaluate("review.close(); fixture.now+=31*86400000; review.showSummary(500)")
        expect(card).to_be_hidden()
        # A separate user/device may decline and still receive no browser redirects.
        page.evaluate("pref.clear(); fixture.verified=false; fixture.person=null; review.showSummary(120); review.showSummary(120)")
        expect(card).to_be_visible()
        expect(play).to_be_visible()
        page.locator("[data-review-expand]").click()
        expect(button).to_be_disabled()
        page.screenshot(path=str(root.parent/"vyneural-review-expanded-native-mobile.png"),animations="disabled")
        page.locator("[data-review-dismiss]").click()
        page.evaluate("review.showSummary(500)")
        expect(card).to_be_hidden()
        # Independent desktop browser fixture (no Android bridge).
        desktop=browser.new_context(locale="es-CL",viewport={"width":1280,"height":800})
        desktop.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin+"/") else route.abort())
        web=desktop.new_page()
        web.on("pageerror",lambda error:errors.append(str(error)))
        web.goto(origin+"/fixture")
        web.wait_for_function("window.review")
        web.evaluate("fixture.native=false; review.showSummary(119); review.showSummary(120)")
        expect(web.locator("#app-review-card")).to_be_hidden()
        web.evaluate("review.showSummary(120)")
        expect(web.locator("#app-review-card")).to_be_visible()
        wp=web.locator("[data-review-play]")
        expect(wp).to_have_attribute("href",link)
        expect(wp).to_have_attribute("target","_blank")
        expect(wp).to_have_attribute("rel","noopener noreferrer")
        web.locator("[data-review-expand]").click()
        web.get_by_role("radio",name="2 de 5 estrellas").check()
        web.locator("[data-review-content]").fill("Prueba web sin filtro")
        web.locator("[data-review-consent]").check()
        web.locator("[data-review-submit]").click()
        expect(web.locator("[data-review-status]")).to_contain_text("Ya se publicó")
        expect(wp).to_be_visible()
        assert web.evaluate("fixture.posts")==[{"rating":2,"content":"Prueba web sin filtro"}]
        assert web.evaluate("fixture.clicks.length")==0
        web.screenshot(path=str(root.parent/"vyneural-review-desktop-success.png"),animations="disabled")
        wp.click()
        assert web.evaluate("fixture.clicks")==[link]
        desktop.close()
        assert not errors,errors
        print("BROWSER PASS: web AND native, threshold, neutral all stars and Google Play, public consent, unverified, failure, success, translation, cooldown, mobile viewport")
        browser.close()
finally:
    server.shutdown()
