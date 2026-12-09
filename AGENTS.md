# FreeTV: notes for coding assistants

FreeTV is a home screen for **LG webOS** TVs plus a patched Home button helper. Plain web files in `home/`, Python 3
and shell for building; no bundlers, no frameworks.

## If a person asks you to install it for them

Read [`docs/GUIA-IA.md`](docs/GUIA-IA.md) first: it is written for exactly this. In short:

1. Ask for the **TV's IP**, their **city** and **country**, and which streaming services they have **no** account in.
2. **They** do the TV side (Developer Mode app → Dev Mode Status ON → Key Server ON) and type the **passphrase** themselves.
   **Never ask for, store or repeat the passphrase, their LG password or their TMDB key.** If they paste one, don't echo
   it and tell them to treat it as exposed (the passphrase changes by restarting Key Server).
3. Check tools: `git`, `python3` 3.9+, `node` 20+ with `npm`. On Windows everything runs inside **WSL (Ubuntu)**, in the
   Linux home folder, never in `/mnt/c` (CRLF line endings break the scripts).
4. `cp config.example.properties config.properties`, fill it (the TMDB key they paste themselves), never commit it.
5. `bash install.sh <IP>` (it prompts for the passphrase on a terminal you cannot type into: ask them to run it).
   `FREETV_PREPARE_ONLY=1 bash install.sh <IP>` runs everything except the TV part and is safe to run yourself.
6. Check: `ares-novacom ... tail controller.log` (see `docs/PROBLEMAS.md`).

## Rules

- Never commit `config.properties`, keys, `work/`, `out/` or `*.ipk`. `tools/check_secrets.py` (pre-commit hook in `.githooks`)
  blocks commits that would publish a key; run `python3 tools/check_secrets.py --all` before pushing.
- Never root a TV for someone, change firmware or touch picture, sound or network settings. A TV that is already rooted (Homebrew Channel)
  gets the root features (`store-service/root.js`, `rootInfo`/`rootRun`, `tools/root_*.sh`); nothing root-only may run or show on a TV
  without root, and every root change must be reversible from the same place. Everything is reversible:
  hold Home 2 s (emergency exit), `ares-install -r <app id>` (uninstall).
- The home screen is **ES5 + CSS without variables or grid** (old TVs). Only transform and opacity animate. No new
  libraries. Text goes through `tr(pt, en, es)`.
- The helper (Razdva122/clean-your-tv-lg-webos) is **downloaded at a pinned commit** by `install.sh` and patched by
  `tools/patch_helper.py`; if you bump the commit, re-check that the two patches still apply and run the helper's files
  under Node 8 (`node --check`; the TVs run 8.12).
- After a change to `home/`: `python3 tools/build_home.py`, then `for f in out/home/*.js; do node --check $f; done`.

## Layout

| Path | What |
|---|---|
| `home/` | The app the TV runs: `index.html`, `home.js` (UI, keys), `data.js` (weather, quotes, picks), `tv.js` (TV services), `renewal.js`, `extras.js`, `helper-control.js`, `native-bootstrap.js` |
| `assets/`, `third_party/ws/` | Icons, font, and ws 7.5.10 |
| `tools/make_landscapes.py` | Rebuilds `home/landscapes.js`, the screensaver's photos (Wikimedia Commons, free licences only, author and licence kept and shown). Slow on purpose |
| `tools/kids_channels.py` | The Custom tab's YouTube shortcuts (defaults + `kids_channels=` in config): looks each one up, saves its cover picture to `work/channels/` and refuses a video that is not on the channel it should be (children's content). Pictures are other people's logos: never commit them |
| `tools/build_home.py` | Builds `out/home` from `home/` and `config.properties` |
| `tools/patch_helper.py` | The two helper fixes |
| `install.sh` | The whole install (LG) |
| `store-service/`, `tools/provision_store.js` | The Store on the TV: a Luna service (Node 8) that opens the TV's own Developer Mode SSH (`127.0.0.1:9922`) and runs what `ares-install` runs (curl, sha256sum, luna-send-pub). Its key is put in `state/key.pem` once, only if the person said yes in `install.sh`; `--forget` removes it. **Never print the key; never provision without their yes.** Old BusyBox on the TV: `timeout -t N cmd`. Test the same code from the computer with `node tools/store_selftest.js <IP> [id]` Updates: `updates` (installed versions from `dev/listApps` vs the catalogue, `isNewer` in store.js) and `updateAll` (one after the other; job.batch has the progress; apps with a CAUTION flag other than official-removed are never in the batch); `install` takes `update:true`. Home Settings → *Update apps by itself* (`Prefs.autoUpdate`, off by default, checked once a day by `autoUpdate()` in home.js). The service process exits when idle: a call after a pause takes ~25 s (Node 8 cold start). It also has: `devmode` (LG's Developer Mode session: `CheckDevModeSession.dev` / `ResetDevModeSession.dev` with the token read **inside** the TV's shell command, never printed or logged; extends when < 14 days are left; history in `state/devmode.json`), `prefsSave`/`prefsLoad` (a copy of the page's localStorage in `state/prefs.json`, restored once on a fresh install: a reinstall empties the page's storage but keeps `state/`), `privacy` (reads `/tmp/acr.xml`: LG's ACR state) and `hardenState` (a reinstall makes `key.pem` world-readable: the service puts it back to 640 over its own shell). The same service has `channels` (`youtube.js`): the Custom tab's "+" searches YouTube channels from the TV (no key; the page cannot, no CORS). It runs on Node 8.12: no `https.get(url, options, cb)`, no optional chaining. |
| `store-service/root.js`, `store-service/root/`, `tools/root_*.sh` | **Rooted LG only** (Homebrew Channel). `root.js` asks hbchannel `getConfiguration` (cached a minute; every service method waits for it) and runs the Store's shell commands through hbchannel `spawn` instead of the Developer Mode SSH, so `key.pem` is not needed and `devmode` answers `root: true`. `rootInfo`/`rootRun` in service.js feed *Home Settings → Root* (`rootRows` in home.js, shown only when `rootOn()`). `root/freetv-keys.sh` (init.d `61-freetv-keys`, `rootRun keySet`) reopens apps launched with `reason: "hotKey"` per `/var/lib/webosbrew/freetv-keys.conf`. `root/freetv-home.sh` is copied to `/var/lib/webosbrew/init.d/60-freetv-home` by `homeOn`; it exits when the Developer Mode Home helper is installed. `pgrep -f`/`pkill -f` patterns need `[x]` or they match their own shell. `tools/root_secure.sh` (key, password locked, telnet off), `root_backup.sh`, `root_install.sh` (used by `install.sh` when `~/.ssh/freetv_root_<IP>` works). |
| `tools/community.py` | Installs community apps from the webOS Homebrew catalogue: no-root only, SHA-256 checked, asks first. Cautions live here (`CAUTION`) and in `home/home.js` (`COMM_CAUTION`, flags in `COMM_FLAG`): keep them in step. `serve` lets the TV's
Community screen install through the computer (the TV app itself cannot install without root); it answers only the TV's IP, only catalogue
ids, and every install is confirmed on the TV. The TV side of it (launch params from `ares-launch -p`) is untested on real hardware. **Never install anything on the person's TV without their yes for that app.** Store/LG apps cannot be removed from the computer (`FAILED_REMOVE`); installing an app whose id belongs to a store app (YouTube AdFree) while the original is present half-breaks the original's launcher entry: the person must delete the original on the TV first |
| `home/tizenbrew.js` | Samsung only: TizenBrew's modules (YouTube AdFree = TizenTube, Twitch AdFree = Twizen, the Store's search on npm). Opens a module with an app control to TizenBrew, lists/adds/removes them over TizenBrew's service (`ws://127.0.0.1:8081`, only up once TizenBrew was opened). Always ask before adding a module |
| `tests/run.js` | `node tests/run.js`: the store service's logic with a mocked TV shell (versions, updates, Developer Mode renewal) and a parse check of `home/`. CI (`.github/workflows/ci.yml`) runs it, `tools/check_secrets.py --all` and a keyless build on every push. Run it before pushing |
| `tools/make_symbols.py` | Draws FreeTV's own symbols (search, kids, health, calm, lock, timer, tiles) into `assets/symbols/`, same weight as the Material ones |
| `tizen/` | Samsung: `build.py` (unsigned/signed .wgt), `install.py` (SDB over Wi-Fi). Experimental, untested by us on a Samsung |
| `android/` | Android TV / Google TV: Free My TV's app (`build.sh`, `app/`), whose home is FreeTV's own (`WebHome.java`, a WebView with `home/` built by `build_home.py --android`). Built here, tried in a browser with a mocked `FreeTVHost`; not on a real TV yet. Never commit its `config.properties`, `*.keystore` or `*.apk` |

## Debugging the live screen

`ares-inspect -d <device> com.gathin.tvhome` prints a DevTools URL (`ws://localhost:<port>/devtools/page/<id>`). Over that
WebSocket (Chrome DevTools Protocol) you can `Runtime.evaluate`, `Page.captureScreenshot` and send keys with
`Input.dispatchKeyEvent` (call `Page.bringToFront` and `Emulation.setFocusEmulationEnabled` first, or the page ignores
keys). `Prefs` (settings) and `Data` (weather, quotes, picks) are globals. Put the reset values back after tests: they
live in the person's `localStorage` (`fmtv.prefs`).

## Look and menus (home.js)

Menus are frosted glass (`frostWanted()`, class `frost` on `body`; a sheet must keep a fixed opacity and fade only its `.box`, or the blur disappears during the fade). Settings are sections (`settingCats()`, `settingRows()`), the quick panel and TV health are tile sheets (`openTiles`, `quickTiles`, `healthTiles`), plus search, sleep timer, kids mode with a PIN, calm mode and accent colours. Sleep timer, health and the first start guide are webOS only (`TV.name === 'webos'`); the rest is shared with Samsung. New text goes through `tr(pt, en, es)` and, for German and Russian, `home/strings.js`. Text and screenshots of a change belong in the README (both languages).

## Start screen and LG's screensaver

`home/appinfo.json` is titled FreeTV and its `splashBackground` is `home/splash.png`: after changing the version, run `python3 tools/make_splash.py` (tests/run.js fails otherwise). LG's clock screensaver is sent away by `TV.holdScreen` through the remote control API, which needs the TV's yes once: `TV.pairScreen` asks it a few seconds after FreeTV is on screen, never when the screensaver starts (nobody answers then, and old versions kept that as a no for ever). `registerScreenSaverRequest` subscribes from a Developer Mode app, but in 9 idle minutes on webOS 6.5 LG sent it no request, so it is not used.

## The Home button's stop

Holding Home stops the helper and leaves `state/blocked` in `com.local.nativehome`; LG's automatic launch at power-on used to respect it for ever. `tools/patch_helper.py` (patch 4) makes a marker from before the TV started, or older than ten minutes, count as old. In FreeTV, Home Settings → Home shows the state (`HomeExtras.homeRows`, fed by `helper-control.js`) and `Prefs.homeAuto` (on by default) resumes the helper when FreeTV opens. The helper's log is `state/controller.log` (worker `EXIT 22` is a long Home press).

## 2.0: options, the quick panel, the Store's rows

- New choices are read with `Prefs.opt(name, default)` (`iconSize`, `motion`, `titleMode`, `name`, `topClock`, `topDate`, `clock24`, `saverAfter`, `saverClock`, `quickHidden`); accents live in `ACCENTS` (data.js) with their CSS under `body.acc-<name>`.
- The quick panel's tiles come from `quickDefs()` (each with an `id`; `lg: true` for webOS only); `QUICK_OFF` are hidden until the person turns them on. Its tiles use the class `qtile`: the shelf's are `tile`, keep them apart.
- Store rows: `commIcon()` (catalogue `iconUri`, a letter when it fails) and `commDesc()` (`COMM_DESC` in three languages, else the catalogue's `shortDescription`). Lists with taller rows set `data-pitch` and `data-visible` on `.rows`.
- Shelf icons FreeTV draws itself: `tools/make_tiles.py` → `assets/tiles/`, used through an app's `tile` field.
- Changing the version: `home/appinfo.json`, `tizen/config.xml`, `python3 tools/make_splash.py`, and a section in `CHANGELOG.md`.

## 2.1: info sheets and the rest

- `openInfo(kind, arg)` shows a wide glass sheet: `INFO[kind](arg)` returns `{title, icon, build(box), rows, visible, hint, back}`; rows work
  like Home Settings' (`toggle`, `value` with ‹ ›, `'›'`, `plain`, `run`, `step`, `move` for ◀ ▶). Kinds: weather, markets, addTicker, ticker,
  widgets, profiles, tabs, routines, usage, inputs, repos. A sheet's data callbacks must only redraw when something new arrived (a cached answer
  that redraws loops).
- `runAction(name)` is what the colour keys and routines run; `shortcutKey(k)` handles 0-9 and 403-406.
- Tabs: `VIS` maps the top row's places to the real tabs (0 Custom, 1 Continue watching, 2-4 picks); always go through it.
- Profiles copy `PROFILE_KEYS` of the prefs in and out (`switchProfile`).
- The Store keeps the whole catalogue in `commAll`; `commRebuild()` makes `commList` (search, filter and order rows, "Update all", the apps).
- Names that depend on the language are computed when shown (`rangeName`, `inputKind`), never in a top-level `var`: `tr()` runs before the
  language is set.
- Network sources: Open-Meteo (forecast and air), Yahoo Finance and Binance, Nager.Date, TheSportsDB (test key 123), Wikimedia featured feed,
  NASA APOD (DEMO_KEY), GitHub releases, an Immich shared link, RSS through the store service's `feed`.
- German and Russian are not kept up to date for the 2.0/2.1 texts (the person asked for Spanish, English and Portuguese only).

## 2.2: updates, lighter home

- **Releases and self-update.** `tools/make_release.sh [--publish]` builds `release/FreeTV-webos-<version>.ipk` and `SHA256SUMS` with
  `build_home.py --generic` (no key, no city) and makes the GitHub release `v<version>`; the TVs' service (`update.js`) only accepts assets
  of that repository. Never publish a package built from your own `config.properties`. To test an update on a TV: publish the release, then
  put an older version on the TV (`bash install.sh`) and use *Maintenance → FreeTV on GitHub*.
- **A package without settings must find them on the TV:** `fmtv.cfg` (written by `home/data.js` when a build has a key or a city; in
  `SAVED_KEYS` and the service's `PREF_KEYS`). Add a new build-time setting to `KEYS` there.
- **Smoothness:** `body.lite` (smooth) and `body.blurhome` (pretty) are decided in `applyLook` from `perfNow()`; a persistent element must
  not use `backdrop-filter` outside `body.blurhome`, and no transition may animate `box-shadow`.
- **The service must stay light:** `service.js` loads `store.js`/`youtube.js` (and so ssh2) only when a method needs them: `sysinfo` is
  called every 15 s while FreeTV is on screen.
- The dev shell cannot close other apps (`luna-send` is denied to it): the RAM line shows the cause, it cannot free it.

## 2.3: closing apps

- `TV.closeApps(ids, quiet, done)` (tv.js) opens a session on ws://127.0.0.1:3000 with the permission CLOSE (own key `fmtv.ssapCloseKey`, refusal
  `fmtv.ssapCloseRefused`) and sends `system.launcher/close` for each id; an app that was not running answers with an error and that is fine.
  Quiet calls (the screensaver's) never prompt. `closable()` (home.js) leaves out FreeTV (`PROTECTED`), `com.webos.app.*`, inputs and channels.
- The RAM line is the top row's stop `TABS + 3` (only on webOS, `memShown()`).
- Not verified on a TV when written (the TV was in use): the prompt's wording and what `close` answers for an app that is not running.

## 2.4: reading the TV's memory
- `sysinfo {procs:true}` returns `apps` (MB per app that names itself), `top` (processes over 6 MB with `n` from `/proc/<pid>/comm`, `kind`
  renderer/helper from the command line) and `cma`. `sysWhat()` (home.js) names the usual ones; add a name there when a new one shows up.
- Web apps cannot be attributed to a process (their renderers do not name the app): the sheet says "a web app", and the MB freed is measured.
- Escapes: code written into files from Python must keep `\d`/`\S` as one backslash (a doubled one silently matches nothing: process names read `?`).

## 2.5: Diagnostics and My list

- `diagReport()` (home.js) is the only place that decides what the report says: keep secrets and personal values out of it (a test checks the
  obvious ones). `diagSave` in the service writes `state/diagnostics.txt`; `tools/diagnostics.js` reads it over the Developer Mode key.
- `watchlist` (Prefs, `{key: kind:id, title, app, service, at}`) is filled from `openPickMenu`; picks open the app, never the title.

## 2.6: Companion

- A process of its own (`store-service/companion.js`, plain Node, no libraries), not the store service: that one exits when idle. The service
  only starts it (`companionStart`, over the TV's SSH, `nohup`) and says the TV's IP, port (8089-8092) and the token. The sheet polls
  `http://127.0.0.1:<port>/inbox` while it is open and calls `/bye` when it closes. Tested: a listener on 0.0.0.0:8089 of the TV is reachable
  from the LAN (no firewall in the way); a phone on another subnet or a guest Wi-Fi with client isolation will not reach it.
- New fields: add them to `FIELDS` in companion.js, to the page there, and to `compApply` in home.js (every value is checked on both sides).

## 2.7: apps from GitHub

- `store.js` `githubPackage` is the only place that decides what a GitHub release becomes: keep its three rules (an .ipk named id_version_arch, a published SHA-256
  for that exact file, github.com download addresses). `GITHUB_DEFAULT` lists the projects FreeTV brings; the person's are in `state/github-repos.json`.
  The API is read by the TV's curl (60 requests an hour without a token, so results are cached ten minutes).

## 2.8: the first paint, the RAM chip, releases

- `loadApps(done)` calls `done(changed)`: redraw the shelf and the drawer only when it is true. The last list is in `fmtv.appsCache`
  (`appsFromCache()` draws from it at the start, before the TV answers). Anything that changes what an app looks like must be in
  `appsSignature`.
- `index.html`'s first script reads `fmtv.boot` (written by `checkNight`) and sets `boot-night` / `boot-oled` on `<html>`: keep it before
  the stylesheets and free of anything that can throw.
- The RAM chip is `#sysmem`, the top row's stop `TABS + 3`: ▼ from a round button, ▲ back; its own `onclick` opens Memory. Hidden things
  near it must not take the pointer (`pointer-events: none`, as `.round .tip`).
- Releases: `.github/workflows/release.yml` publishes `v<version>` when `main` has a version with no release (it runs the tests first).
  Changing the version is all it takes; `tools/make_release.sh --publish` still works by hand.

## 2.10: Jellyfin and Plex in Continue watching

- `mediaservers.js` has one `request` (http or https, JSON, 20 s) that tests replace with `setRequest`. `watchMeta(it)` in home.js writes the line under every started title
  (Stremio, Jellyfin, Plex), and `mediaItems()`/`mediaApp(src)` merge them in `recentItems()`. Netflix, Prime and other closed services have no API for this: not built.

## 2.12: the screen guard

- A web app in the background is frozen on webOS 6 (checked: no timers, XHR or sockets while `document.hidden`), so anything that must happen while another app is in front needs a process of its own,
  started by the store service over the TV's SSH (`companion.js`, `screenguard.js`). The Developer Mode shell is denied `tvpower` on the Luna bus: the guard uses the remote control API (SSAP) with the
  page's power key. It knows a video is playing from Stremio Origin's own log (`data/applog.log`, a `[video] ev {"currentTime"` line every 30 s); if a later version of the app changes that, the guard
  just stops acting.

## 2.15: Android TV

- `tv.js` has a third TV, `android`: `window.FreeTVHost` (`android/app/src/io/freemytv/WebHome.java`, `@JavascriptInterface` methods returning JSON strings).
  Keep the bridge small; anything new goes on both sides. Keys the WebView would not pass (Back, OK, colours) come in through `FreeTVHostKey(type, code)` with
  LG's codes, so `home.js` needs no Android branches for keys.
- App icons are served by the WebView itself at `https://freetv.local/icon/<package>` (`shouldInterceptRequest`).
- `freetv.get:<package>` is an app FreeTV can install from GitHub (`WebHome.GITHUB`: package → project). The rules live in `WebHome.install`: an `android-tv-v*`
  release, github.com downloads of that project only, the APK's SHA-256 in the release's `SHA256SUMS`, Android's installer asks. `pickShelf` swaps it for the
  real app once installed.
- Releases: `.github/workflows/android.yml` builds the APK on every push; it publishes `android-tv-v<version>` from `main` only when the repository has the
  `FREETV_ANDROID_KEYSTORE` secret (base64 of the keystore `build.sh` signs with): Android only updates an app signed with the same key.
- The Android TV Store (2.15.2): `android/catalog-sources.json` (what is offered: package, GitHub project, asset regex, three descriptions) →
  `tools/android_catalog.py` → `android/catalog.json` (each APK read with aapt2, its SHA-256 pinned), daily in `.github/workflows/android-catalog.yml`.
  `WebHome` installs only an entry that passes `entryProblem` and whose download matches the pinned SHA-256; `home.js` shows it as `INFO.astore`. Never
  edit catalog.json by hand, never pin a hash you did not compute from the file.

## 2.16: Stremio Claude on Samsung (web version)

- Samsung TVs run web apps only, so the native Stremio Claude (C, SDL) cannot go there. `home/stremio/` (`index.html`, `app.js`, `app.css`, plain ES5, no
  libraries) is a web version that lives in the **Samsung package only**: `build_home.files(tizen=True)` adds it as `stremio/*`; LG and Android TV builds must never
  contain it (a test checks). Do not let Samsung code leak into `home.js` branches for LG or Android: Samsung is `TV.name === 'tizen'`.
- `tv.js` lists it on Samsung with the native app's id (`tv.stremioorigin.app`) so `findApp(STREMIO_APP)`, the shelf and "Open in Stremio Claude" work unchanged;
  `launch` and `openStremio` (`samsungStremio`) go to `stremio/index.html[#open=movie/tt…]`; Back on its first screen returns to `../index.html`.
- It speaks Stremio's protocol directly: `link.stremio.com/api/create|read` (QR sign-in), `api.strem.io/api/` (`getUser`, `addonCollectionGet`, `datastoreGet|Put` for
  `libraryItem`, times in **milliseconds**), the addons' `/catalog|meta|stream|subtitles/…json`. `<access origin="*">` in `tizen/config.xml` is what lets a Samsung web app
  call them. Torrents go through `withEngine`: a Stremio server typed in Settings, else the engine on the TV (below), asked for with the person's yes (`sc.engine`).
- Checked only in a browser (`tests/stremio-web.e2e.js`: Playwright + ffmpeg; build with `python3 tizen/build.py --no-channels --preview` first). Not tried on a real Samsung TV:
  the TV's own `<video>` decides which codecs play (Samsung's AVPlay would play more, but needs another privilege in `config.xml`; not added).
- The engine (2.17): `tizenbrew-torrent/` is a TizenBrew *service module* (`packageType: app`, `serviceFile: service.js`). TizenBrew downloads `package.json` and `service.js` from
  jsDelivr by the module's name and runs the file in a vm with its own `require` (core modules only), so `service.js` is `src/service.js` + torrent-stream bundled by `build.js`
  (esbuild; one line of parse-torrent-file is patched there, the build stops if it moved). After changing `src/`: `npm install && npm run build`, commit `service.js`, and change
  `MODULE` in `home/stremio/app.js` to the FreeTV tag that has the change (`gh/PharmaJava/FreeTV@v<version>/tizenbrew-torrent`: a tag is immutable on jsDelivr). The page talks to
  TizenBrew's service on `ws://127.0.0.1:8081` (events `ModuleAction` 10 `add`, `GetModules` 4, `StartService` 6) and to the engine on `127.0.0.1:11470`. Never use
  `autolaunchService`: it replaces the person's whole list of auto-started services. `tizenbrew-torrent/test/engine.e2e.js` runs the bundle like TizenBrew does against a local seeder.
