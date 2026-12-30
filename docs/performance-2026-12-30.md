# Performance audit — 2026-12-30

Scope: home generator web and bundled WebView entry, based on `afe5eef2d89d51e3cc17ae216adb0381a50a8fef`. No production traffic, deployment, real accounts, billing, or tracking changes. This is an optimization candidate, not a claim of 100 Lighthouse performance.

## Method

- Lighthouse 13.6.0, Chrome 159.0.8154.113, cold profiles, mobile default simulated throttle + desktop preset, identical gzip loopback static server and synthetic public fixtures. No third-party requests or real account writes. The Windows PC was also running other development workloads; driver/compositor waiting dominated wall-time. Simulated TBT is not a measure of actual CPU execution alone.
- Initial baseline 3 mobile/3 desktop, then first candidate 3+3; a measured CLS regression in the first candidate was corrected. Final pre-mobile-notice-fix A/B ran three alternating cold pairs per profile, reversing order on pair 2. `scripts/lighthouse-local.py` reproduces the server and reports. Full reports/traces are in the isolated audit output; only excerpts/summary are reported here.
- Run: `npm ci; npm run build; npm install --prefix perf-tools --no-save --ignore-scripts lighthouse@13.6.0; python scripts/lighthouse-local.py --root dist --output perf-results/candidate --runs 3`. Set `CHROME_PATH` to Chrome executable when required. Use identical build configuration and fixed throttle, repeat for baseline. Local scores are not directly comparable to the user's Vercel cloud report.

## Measured A/B (median of three alternate cold runs)

| Metric | Mobile base | Mobile candidate | Desktop base | Desktop candidate |
|---|---:|---:|---:|---:|
| Performance score | 52 | 58 | 50 | 58 |
| FCP (ms) | 1469 | 2171 | 386 | 603 |
| LCP (ms) | 3607 | 2171 | 386 | 693 |
| TBT (ms) | 8144 | 8304 | 1932 | 1925 |
| Speed Index (ms) | 8497 | 9040 | 3220 | 3497 |
| CLS | 0.00001 | 0 | .2461 | .1177 |
| Accessibility / best practices / SEO medians | 100/100/100 | 100/100/100 | 100/100/100 | 100/100/100 |
| Renderer module evaluation thread CPU (ms) | 192 | 170 | 193 | 188 |
| Renderer Layout CPU (ms) | 429 | 415 | 417 | 444 |
| Renderer total RunTask CPU (ms) | 1125 | 1063 | 1188 | 1289 |
| Largest renderer task wall (ms) | 1872 | 1767 | 1830 | 1749 |
| Largest renderer task thread CPU (ms) | 1.03 | .72 | .87 | 1.22 |

Mobile scores: base 52/51/60 vs candidate 61/58/32. Desktop scores: base 49/50/51 vs candidate 59/58/57. Candidate LCP improved mobile, desktop CLS improved; FCP/SI and desktop summed renderer CPU did not improve. This is not a blanket win. A mobile candidate trace had CLS .240: the language notice moved main y=65→86 while locale initialized. The final narrow CSS correction uses 21px of existing top padding at all home sizes, preserving the visible note and letting wrapped notices take additional room; this fix is layout-checked separately, and the table above is the code **before** that final narrow CSS correction. A clean-host measurement of the exact final build is required for any performance claim beyond this evidence.

Initial trace confirmed a 1832ms renderer/compositor wait consumed only 0.494ms renderer CPU; initial v8 evaluateModule consumed 348ms actual thread CPU and candidate 148ms on first sample. GPU task wall times 200–314ms with 13–27ms thread CPU. This explains why some TBT/scores varied strongly even with identical fixtures; not evidence that every GPU wait is outside application control. Initial candidate desktop CLS .947 (empty initial catalogue caused following panels to disappear from viewport; locale notice shifted main) was rejected before correction.

## What changed

- Split long-form public translations from the core, load on public information pages only; retain shared labels found in authored core and all UI source, prevent overwriting core text, keep six locales and fallback/refuse private translation APIs. Initial auth JS 225.59→160.77KB; main 296.94→293.53KB. Public catalogue separate 77.73KB (gzip 27.39KB). Native-only welcome dialog/animations are lazy, still available via the actual native file entry and same idle/premium/price contract.
- Loader tracks readiness instead of enforcing 2.2 seconds; progress transforms rather than 33ms repeated width layout. Actual opacity fade and animated gradient highlight remain; readable content available as soon as initialized. No artificial delay/audit detection. Loader star paint stops when done. Starfield keeps exact colors/stops/motion/star count and FPS with cached gradient textures; no drawing behind opaque loader, no RAF while document hidden, resumes once. The actual binaural/audio/visualizer/respiration physics are not changed.
- IntersectionObserver replaces the geometry loop for scroll reveals. Above-fold content is never hidden by the reveal system; offscreen content retains cascade, with fail-open fallback.
- Static language control/auth placeholder reserve real nav space, one hydrated selector and auth slot; reserve initial catalogue space to prevent below-fold panel jump. Default guest invitation is present in initial public markup as it was always shown for guests; authenticated render hides it and retains equal space, inaccessible to focus/hit/AT. Visual review at 320/390/1440 confirmed no overlap, duplicate control, misleading CTA, or overflow. English notice uses existing top inset rather than pushing desktop/mobile main down. No changes to consent gates, payments, audio, Jam, or premium authority.

## Verification

- Build, 164/164 diagnostics and 82/82 Node tests passed (includes lazy catalogue test and official brand guardrails). Windows Git autocrlf mismatch on SVG was corrected to exact original blob bytes locally for the existing hash assertion; no SVG change in source commit.
- Focused real-browser visual: web 390×844 and 1440×900, native file 390×844; loader removed, starfield nontransparent and animating, no horizontal overflow, actual native deferred welcome price/presentation/dismissal. Initial fixture lacked `serviceRunning:false` and failed on unmodified baseline too; corrected mock to real idle contract then candidate passed. No live traffic.
- 12/12 focused layout cases across 320/390/1440, ES/EN, signed-in/guest, rejected consent, local fixture. The visible notice did not obstruct hero; signed invitation was invisible and kept panel geometry. At 390 all measured initial CLS 0; 1440 ES 0.002/0.0001, EN guest 0/auth .0956; 320 ES ~0, EN .112 prior to final mobile notice correction. No duplicated select/auth slots and no engagement writes. See `scripts/performance-layout-browser.py` and `scripts/performance-visual-browser.py`.
- Full existing localization/consent/browser tests should be rerun on the integrated release alongside other changes; real installed Play Store hardware and production Lighthouse are not verified by this local audit.

Final narrow mobile notice retest: 4/4 pass EN guest/auth at 320 (note-to-hero gap 7px, CLS .081/.073) and 390 (gap 11px, CLS 0/.135). The authenticated 390 sample still had some locale-related layout movement; no overlap, overflow, duplicated controls or visible guest solicitation. Exact final build is the artifact for independent clean-host A/B. The user PC was released to other tasks without another Lighthouse loop.
