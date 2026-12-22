# Changelog

FreeTV's version is the one in `home/appinfo.json`; the TV shows it while FreeTV starts (`home/splash.png`) and at the
bottom of *Home Settings*. Every change is also in the git history of `main`.

## 2.22.1 (2026-12-22)

- **Bluey and Ms Rachel play again.** They said "this video is not available": YouTube AdFree refuses some videos, nearly always the newest, which
  FreeTV opened. Now they take turns among videos seen playing on a TV. Your own channels can say which ones too
  (`Name|UC…|VIDEOID,VIDEOID` in `kids_channels`); the others open one about a week old, never a Short or a live stream, which YouTube may still refuse.
  In the published FreeTV these two only opened YouTube: they open a video, and get their picture, too.
- **An update from GitHub keeps your own channels** (`kids_channels`) and their pictures, like the rest of your settings.
- Tested on an LG OLED with YouTube AdFree (Cobalt 2.0.1).

## 2.22.0 (2026-12-22)

FreeTV started from [Free My TV](https://github.com/simbasjungles/free-my-tv) (MIT) and that project kept going. This version brings
what its 2.1 had and FreeTV lacked, on the three platforms, and keeps everything of FreeTV's own. Thanks to its contributors.

### New
- **The picks work without a computer.** *Home Settings → Home → Suggestions*: type a free TMDB key on the TV (checked with TMDB before it is
  kept), send it from the phone (*Companion*, LG), or switch on **shows without a key** (from TVmaze; off until you say so). Before, the
  published FreeTV had no picks at all. While there are none, a card says why and opens the way out.
- **Your city on the TV:** *Home Settings → Widgets → City* (or from the phone). Before, it came from `config.properties` or the time zone.
- **Posters** on the tall cards instead of a cropped photo, and, if you want them, with **IMDb, Metacritic and Rotten Tomatoes ratings**
  (ratingposterdb.com, five free styles or your own key; off at first).
- **Trakt** (with your own Trakt app's Client ID): what you are watching and your watchlist come first, what you have seen stays out. It only reads.
- **Only for children** picks; NOW and CANAL+ among the services; picks open in **Nuvio** or **Litefin** if you choose them (Stremio Claude stays first).
- **Prime Video and Apple TV open on the title** and not on their front page, with a free Watchmode key (*Hold OK → Open…*, or OK without Stremio Claude).
- **OK on the screensaver opens the title it shows** (off at first).
- **Back to FreeTV when an app closes** (LG; the TV asks for permission once) and **the Home button comes back** (Samsung, builds with
  `samsung_home_button`).
- *Back* in a sheet opened from the settings returns to the same row, and a list that goes on below shows an arrow.
- **Inputs:** choose which ones the bottom panel shows, their order, and which one the TV button opens (your set-top box's HDMI).
- **Look:** background blur, a dimmer picture (or only from 22:00 to 7:00), the selection highlighted more. FreeTV can start with the bottom panel open.
- *Maintenance → About this TV*: model, firmware, system, address.
- `config.properties`: `kids_picks`, `watchmode_key`, `rpdb_key`, `trakt_client_id`, `hide_apps`, `shelf_apps`, `theme`, `samsung_home_button`,
  `samsung_hbbtv`, `samsung_hub_shortcut`.
- **Android TV: Free My TV 2.1's app underneath** FreeTV's home, Store and updates: Continue watching from the TV's own apps (Netflix, Prime
  Video…) in FreeTV's *Continue watching*, the remote's Apps and Input keys, more remotes (Philips, Skyworth, Google's), power-on into
  FreeTV, sleep timer, Bluetooth, backups of the settings, 29 languages. Its options open from *Home Settings → Apps*.

### Fixed
- **"My photo" as the background never worked:** the setting was dropped each time it was read.
- TVs with little memory (webOS 1 to 3, Tizen 2, about 1 GB) start in *Smooth* and without the effects their graphics chip chokes on.
- A list of picks that failed to load was asked for again six hours later; now in ten minutes.
- Prices in currencies Binance has no pairs in (MXN, COP, ARS…) are converted instead of shown in dollars; a coin Binance has halted no longer
  shows a frozen price; and there is a second address where a network blocks the first.
- Weather on old Samsungs whose certificates have expired. Spanish titles from TMDB in Spain's Spanish when the TV is in Spain. Bulgaria uses the euro.
- An app whose icon does not load shows our logo before its bare name; a shelf saved with an app twice shows it once.

Tested on a real LG OLED (start, picks, city, service), with the checks (52), the Android build on GitHub and the screens in a browser.
**Not yet on a real Android TV or Samsung.**

## 2.21.7 (2026-12-20)

### New
- **Samsung: Stremio Claude in the Store.** The Store's list starts with Stremio Claude's own Samsung app (faster, torrents
  without TizenBrew, mouse and trackpad): a Samsung app cannot install another and every Samsung takes only packages signed
  for it, so it says how, with a QR to FreeTV's installer (which now signs it for the TV and installs it with FreeTV) and the
  `.tpk` for Apps2Samsung (`openStremioSamsung` in home.js).

## 2.21.6 (2026-12-15)

### Fixed
- **The Store installed nothing on TVs with BusyBox 1.36 or later** (newer webOS). The Store ran `timeout -t SECONDS`, which only
  older BusyBox understands: the new one says `invalid option -- 't'` and the install never started, and the Store said only "sin
  respuesta". The TV's shell now picks the form it understands (`store-service/store.js` TMO, `service.js`, `tools/root_install.sh`),
  and a failed install says what the TV answered.
- **Windows:** `tools/ares_key.js` (the Store's key, Stremio Claude, the self-test, Diagnostics) also looks for LG's TV profiles in
  `%APPDATA%\.webos\tv`, where `@webos-tools/cli` keeps them on Windows. `install.sh` stops with a clear message inside a OneDrive
  folder (OneDrive locks the folders the build makes; `FREETV_ALLOW_ONEDRIVE=1` tries anyway), git never asks "try again? (y/n)",
  Python prints in UTF-8 (the Custom tab's channel titles with emoji), and `build_home.py` tries again for a few seconds when Windows
  holds a folder. Git Bash works (`bash -l install.sh <IP>`). `tests/run.js` runs on Windows too.
- `install.sh` ends with a summary (FreeTV, the Store, Stremio Claude) and exits with code 2 when the Store or Stremio Claude failed,
  instead of "Done".

Found and fixed first on a real TV (webOS with BusyBox 1.36.1, from Windows 11 with Git Bash).

## 2.21.5 (2026-12-15)

### Fixed
- **FreeTV updates even when GitHub says "403".** GitHub's API answers 60 questions an hour per home connection, and the Store's
  other apps spend them too; when they ran out the update check only said `GitHub answered 403`. It now reads the newest version
  from the release page itself (github.com/<repo>/releases/latest, which has no such limit) and installs that release's
  `FreeTV-webos-<version>.ipk`, checked against its `SHA256SUMS` as always.

## 2.21.4 (2026-12-15)

### Fixed
- **2.21.3 reaches LG TVs.** Its release stopped before publishing: `tools/check_secrets.py` took `store-service/cacert.pem` (Mozilla's
  public root certificates, for the Store's downloads on older TVs) for a private key. That one file is let through now; its text is
  still scanned, so a private key put into it would still stop the commit.
- **The Store on a rooted TV whose Homebrew Channel lost its root.** When Homebrew Channel updates itself it has no root until the TV
  restarts; FreeTV then fell back to Developer Mode's SSH, which a rooted TV does not have, and the Store only said
  `connect ECONNREFUSED 127.0.0.1:9922`. It now says what to do: restart the TV for real (unplug it 30 s). Without Homebrew Channel,
  the same error says that Developer Mode is off or ran out.

## 2.21.3 (2026-12-15)

### Fixed
- **The Store on older TVs.** The Store downloads its catalogue, GitHub's releases and the apps with the TV's own `curl`, and older
  TVs carry an old list of trusted certificates: they cannot check GitHub's or Let's Encrypt's certificates, so the Store showed
  apps but never installed one. Every download now goes through `store-service/curl.sh`: when the TV's `curl` fails on a
  certificate, it tries once more with FreeTV's own up-to-date list (`store-service/cacert.pem`, Mozilla's roots, made by
  `tools/make_cacert.js`). A real check of the site is still made; nothing skips it.

## 2.21.2 (2026-12-15)

### Changed
- **The Store and Stremio Claude always come with FreeTV.** The web installer (Windows, Mac, Linux and the Android app) had the Store
  as an option left off by default: the Store then showed the apps but could never install one, and Stremio Claude was never
  installed (FreeTV's own fallback needs the Store too). Now the installers always give the Store its key and install Stremio Claude
  (carried inside them, its SHA-256 checked); `install.sh` does the same, with no question. On Samsung, TizenBrew always goes too.
- On a TV whose Store has no permission yet, FreeTV says to install it again from the web (pharmajava.github.io/FREETVAPPWEB, the
  settings are kept) instead of `bash install.sh`.

## 2.21.1 (2026-12-09)

### Added (LG with root)
- **The remote's app buttons.** *Root → Button Netflix / Prime Video / Disney+ / Rakuten TV* (`rootRun keySet {from, to}`, kept in
  `/var/lib/webosbrew/freetv-keys.conf`): `store-service/root/freetv-keys.sh` (init.d `61-freetv-keys`) watches `getAppLifeEvents` and,
  when an app is launched with `reason: "hotKey"` (its button), opens the chosen app and closes it. Launched from the app list
  (`reason: "launcher"`) nothing changes. LG's own mapping (`mapping_info`, read by the compositor's `appLaunch.js` only at start and
  rewritten from LG's server at power-on) is left alone.

### Fixed
- The Root section's first row is shorter, so it no longer runs into its value.

## 2.21.0 (2026-12-09)

### Added (LG with root)
- **Root through Homebrew Channel.** `store-service/root.js` asks `org.webosbrew.hbchannel.service/getConfiguration` (cached a minute) and runs
  the store's shell commands through its `spawn` (output as it comes) instead of the Developer Mode SSH session; every service method waits
  for that answer. With root the store needs no `key.pem`, `devmode` answers `root: true` (nothing to renew) and `status` reports `root`.
- `rootInfo` (telnet, SSH, factory password, blocked hosts, init.d scripts, Life's Good Without Spying, the LG clean-up, backups) and
  `rootRun` (`homeOn`/`homeOff`, `telnetOff`/`sshOff`, `debloatOn`/`debloatOff`, `close`, `backup`), each reversible.
- *Home Settings → Root* (only on a rooted TV): Home and power-on into FreeTV, the TV's security, LG updates, privacy with root, TV backup,
  startup scripts. Developer Mode shows "never expires"; "Free now" closes apps as root and drops the page cache; the LG privacy dialog adds
  what root blocks.
- `store-service/root/freetv-home.sh`: the startup watcher (init.d `60-freetv-home`) that opens FreeTV when LG's home comes to the front and
  at power-on; it steps aside when the Developer Mode Home helper is installed, when the helper's stop marker is fresh, or on a second Home
  within 3 s.
- `tools/root_secure.sh` (key-only root console, factory password locked, telnet off), `tools/root_backup.sh` (list, make, pull, restore),
  `tools/root_install.sh` (package and install as root); `install.sh` uses it when it finds the root key (`FREETV_ROOT=0` to skip).

### Fixed
- `pgrep -f`/`pkill -f` patterns use `[x]` so they never match the shell that runs them.
## 2.20.1 (2026-12-06)

### Fixed (LG)
- **Stremio Claude did not show up or update in the Store on older TVs.** The Store reads the project's releases from api.github.com,
  whose certificate (Sectigo ECC, the same as github.com's) an older TV's curl may not trust: Stremio Claude was then left out of the
  Store and its updates. When api.github.com cannot be read, the Store now takes it from the project's own GitHub Pages feed
  (`pharmajava.github.io/webos/apps.json`, Let's Encrypt): only Stremio Claude's id, only a package on that same site, only with its
  SHA-256, and the download is checked against it like any other. Not tried on a TV that has the problem yet.

## 2.20.0 (2026-11-26)

### Added (LG)
- **Stremio Claude comes with FreeTV.** `install.sh` runs `tools/install_stremio.js` after FreeTV: the store's own installer (store-service/store.js)
  over the computer's Developer Mode session, the newest release of PharmaJava/webos downloaded by the TV and checked against its SHA-256; already
  installed, it is left as it is. `FREETV_STREMIO=0` leaves it out. When that could not run, a fresh FreeTV (no saved settings, none restored)
  installs it once through the TV's store service, 45 s after it starts and only when that service can install (`stremioAuto` keeps it to once).
  A FreeTV that was already installed never installs it.

### Measured
- On the LG OLED B1 (webOS 6): the home's JavaScript heap 9.5 MB (limit 497 MB), 250 elements, nine pictures (none over 720p), page loaded in
  0.9 s, 214 KB in localStorage (142 KB the Store's catalogue copy); the screen guard 15 MB of RAM while another app is in front.

## 2.19.0 (2026-11-26)

### Added (LG)
- **The most starred webOS apps on GitHub in the Store.** `tools/webos_catalog.py` (run each day by `.github/workflows/webos-catalog.yml`) searches
  GitHub (topics webos, webos-app, webos-homebrew, lg-webos, webostv, and "webos ipk"), 15 stars or more, no forks or archived projects, the most
  starred first, forty at most. For each project, its newest release with an .ipk is downloaded once: the package's control file and appinfo.json
  give the id, version, name and icon (committed in `webos/catalog-icons/`), and its SHA-256 is pinned in `webos/catalog.json` (the webOS
  Homebrew format). Left out: ids webOS Homebrew already lists, our own apps and other home screens (Free My TV and its copies), projects that say
  they need root (but not "no root needed"), ids that say root, packages that install system files, and packages over 150 MB. A project that cannot
  be checked keeps its previous entry. The TV (store service and screen) reads that file as one more source: every app in it is a GitHub one, so it
  needs the person's "unofficial" yes, and the download is checked against the pinned hash as always. Each card shows the project's stars.

### Changed (LG)
- **The Store's sources are asked at the same time**, three at most at once over the one Developer Mode SSH session (the catalogue, the extra
  repositories and the GitHub projects), instead of one after another (each up to 60 s), and the whole list is kept five minutes: the Store, its
  updates and every install no longer ask each source again.

## 2.18.0 (2026-11-24)

### Added
- **Live sports** (`INFO.sports`, the quick panel's *Live sports* tile, hidden until chosen in *Home Settings → Quick panel*, and a row in *My widgets*):
  the matches of the competitions the person follows, from ESPN's public scoreboards (`site.api.espn.com/apis/site/v2/sports/<sport>/<league>/scoreboard`,
  no key, any origin allowed). Thirteen competitions; the ones followed start from the TV's country (Spain: LaLiga and the Champions League). Two cards:
  the competitions with a match being played first, five matches each (playing, then coming, then over), the score and the minute in red while it is played.
  **Goal notices on the home** (off by default): a toast on FreeTV's home when a score goes up (for basketball, a run of six points or more). It asks only
  while the sheet is open or the notices are on, every minute while a match is played (or about to start), every 15 minutes otherwise, and never while
  another app is in front. A football symbol (`tools/make_symbols.py`).

### Fixed
- **The store service always answers**: `status`, `remove` and `devmode` had no answer when their check failed, so the screen waited for each call's
  timeout (70 s for `status`, which the Store and the TV's health ask first). A promise nobody catches and a throw in a callback are now written to the
  service's log and it goes on.
- **One failing job no longer stops the others** on the home's 30-second tick (clock, night, weather and picks, routines, reminders, kids' time limit,
  quotes): each runs on its own, and the error still reaches *Diagnostics*.

## 2.17.3 (2026-11-20)

### Added (LG)
- **IPTVnator TV in the Store** (github.com/4gray/iptvnator, MIT): an IPTV player for your own m3u playlists, with favourites and a TV guide. It brings
  no channels. Its releases publish no SHA256SUMS, so the Store takes the SHA-256 GitHub computed for that very file (the asset's digest) and checks the
  download against it, as with any other app.

## 2.17.2 (2026-11-17)

### Changed (LG)
- **Stremio Claude updates by itself.** Once a day, while FreeTV's home is on screen (never over a film), FreeTV installs Stremio Claude's new
  version when there is one, even with *Update apps by itself* off, and says so. Its update no longer asks for the third-party warning again (it
  was accepted at its install), so it also goes with *Update all*. Automatic app updates now wait for the home to be on screen too.

## 2.17.1 (2026-11-17)

### Fixed (LG)
- **The Store installs and updates Stremio Claude on more TVs**: when the TV cannot download a package from github.com (an older TV may not trust
  that site's certificate, Sectigo ECC), the Store takes the same file from the project's own GitHub Pages site (Stremio Claude publishes every
  release at pharmajava.github.io/webos, Let's Encrypt). The SHA-256 check is the same, so only the very file the release publishes is installed.
- **LG TVs see FreeTV's updates again**: the Android TV release no longer takes the repository's *Latest* place, which LG's *FreeTV updates* reads.

## 2.17.0 (2026-11-17)

### Added (Samsung)
- **Torrents in Stremio Claude on Samsung, with nothing else at home.** A Samsung web app cannot open torrent connections, but TizenBrew's service runs Node
  on the TV: `tizenbrew-torrent/` is a TizenBrew module ("Stremio Claude Torrents") with a small streaming engine (torrent-stream) that speaks the part of
  Stremio's streaming server the page needs (`POST /<infoHash>/create`, `GET /<infoHash>/<fileIdx>` with Range, `GET /status`) on `127.0.0.1:11470`.
  The Stremio page asks first (nothing is added to TizenBrew without a yes), adds the module and starts its service through TizenBrew's own service
  (`ws://127.0.0.1:8081`), and plays the torrent through it. One torrent at a time (the TV has little room): the data of the last one is removed when another
  is chosen, when the service starts and after 20 idle minutes; it refuses a file that does not fit in the free space. A Stremio Server typed in Settings still
  wins when there is one. Needs TizenBrew installed and opened since the TV was switched on, and a TizenBrew whose Node is 10 or newer.
- Checked on Node 10, 12, 14 and 22 with a local seeder (whole file, ranges, a second torrent replacing the first, no peers) and the page against a pretended
  TizenBrew. **Not tried on a real Samsung**: which Node each model gives TizenBrew, how much room the TV has and whether real swarms answer are open.
- The Stremio page keeps its place in the sources list when you come back to it.

## 2.16.0 (2026-11-16)

### Added (Samsung)
- **Stremio Claude on Samsung TVs.** Samsung only runs web apps, so the native app cannot go there: this is its web version, inside FreeTV's own package
  (`home/stremio/`, only in the Samsung build: LG and Android TV do not get these files and nothing in their code changed). It shows up as an app named
  Stremio Claude (with the native app's id, so the shelf and "Open in Stremio Claude" treat it as the same app) and Samsung's default shelf offers it.
  - **Your account, your addons**: the QR code sign-in (link.stremio.com), or no account (Cinemeta's catalogues). Home, Movies, Series, Search and Library
    from the addons' catalogues; the title page with seasons and episodes; the sources every addon offers; **Continue watching** and the library are kept in
    the account, as on LG.
  - **Playing**: direct links in the TV's own player, with subtitles from the addons (SRT converted, the person's language picked by itself, Windows-1252
    files read right), ±10 s / ±30 s, the next episode when one ends.
  - **Torrents** need a Stremio server on the network (Settings: its address): a Samsung web app cannot open torrent connections itself.
  - A film or series picked on FreeTV's home opens on its own page (`stremio/index.html#open=movie/tt…`).
  - Not tried on a real Samsung TV yet: it was run in a browser against pretend accounts, addons, subtitles and video (`tests/stremio-web.e2e.js`).

## 2.15.5 (2026-11-15)

### Fixed (LG)
- **The Store still showed the original Stremio Origin** (seen again on the TV after 2.15.4). The real cause: FreeTV read PharmaJava/webos's *latest*
  release, and the latest one is now the Android TV APK (`android-tv-v1.0.6`), with no webOS package; our project was then dropped and the catalogue's
  original stayed. `githubPackage` now takes the newest release that has an `.ipk` (pre-releases and drafts skipped), and the page's "What's new" reads
  the same release. Stremio Claude's id is never offered from another source any more (`OWN_IDS`, in the service and the page): if our project does not
  answer, the app is just not listed that time, never the original. Its page shows our code, https://github.com/PharmaJava/webos.

## 2.15.4 (2026-11-15)

### Fixed (LG)
- **The Store showed the original Stremio Origin (v1.0.0, stremio-origin's code) instead of Stremio Claude.** The webOS Homebrew catalogue still lists the
  original under the same app id (`tv.stremioorigin.app`), and the first entry to arrive won. Our own GitHub projects (`GITHUB_DEFAULT`: PharmaJava/webos)
  now take the place of a catalogue entry with the same id, in the store service (`catalogue`, so updates compare against our version too) and in the page
  (`loadGithub`). A repository the person added never replaces a catalogue entry. Seen on a real TV.
- **A long app page in the Store ran off the bottom of the screen** (a notice plus the release notes hid the buttons). The page keeps to the screen
  (`#community .box.detail`) and moves so the button with the focus is always in view (`commDetailScroll`); ▲ on the first button shows the top again.

## 2.15.3 (2026-11-15)

### Android TV only (LG and Samsung unchanged)
- **Installed apps show up at once.** `WebHome` listens to Android's package broadcasts (added, removed, replaced, changed) and the page reads the list
  again (`freetvhost` event in home.js): an app installed from the Store, Google Play or by hand is in All Apps (and can go on the shelf) without restarting
  FreeTV; the Store's sheet updates too. Pressing Home with FreeTV in front goes back to the start, as on LG.
- **Google Play Store is always there.** On Google TV it is not in the launcher's list: FreeTV adds it (with its icon) and opens it through a Play link
  when the TV has no launcher entry for it. It is on the default Android TV shelf, and Free My TV's home mode never turns it off (it is protected).

## 2.15.2 (2026-11-15)

### Android TV only (LG and Samsung unchanged)
- **A Store on Android TV.** The Store icon is on the shelf (`freetv.store`; LG keeps its webOS Store, Samsung its TizenBrew modules) and opens a sheet
  (`INFO.astore`) with the apps of `android/catalog.json`: Stremio Claude, SmartTube, Jellyfin, Moonlight, Nova Video Player and LocalSend to begin with.
  Each row says whether the app is there, up to date or has a newer version; OK installs, updates, opens or uninstalls it (Android asks every time).
- **Every APK's SHA-256 is pinned.** `tools/android_catalog.py` makes the catalogue from `android/catalog-sources.json`: each app's newest GitHub release,
  the APK read with aapt2 (a different package under that name is refused) and its SHA-256 written down; `.github/workflows/android-catalog.yml` does it
  every day and commits the catalogue when something changed (no FreeTV release: the TVs fetch it from GitHub at most every six hours, and the app
  carries the one of its build). The TV only installs a github.com download of the app's own project whose SHA-256 is the pinned one.

## 2.15.1 (2026-11-15)

### Android TV only (LG and Samsung unchanged)
- **The installer on the computer or phone can set it all up** (FREETVAPPWEB, over ADB): `SettingsActivity` takes `freetv.config64` (the page's settings:
  city, TMDB key, services…, a JSON object of at most 16 KB, kept in `Prefs.freetvConfig`) and `freetv.setup` (turns FreeTV into the TV's home as the menu
  does). `WebHome` serves `config.js` with those settings laid over the built-in ones, as the LG installer writes them into its package.
- The APK carries FreeTV's version (2.15.1 → versionCode 21501), so each release installs over the one before.

## 2.15.0 (2026-11-15)

### New
- **FreeTV on Android TV and Google TV (Sony Bravia…).** `android/` (Free My TV's app, which already takes over the TV's Home through the TV's own ADB)
  now shows FreeTV's own home: `home/` built by `tools/build_home.py --android` into `assets/freetv` and run in a WebView (`WebHome.java`). The page's TV is
  `window.FreeTVHost` (`tv.js`, `TV.name === 'android'`): the apps the launcher lists (their banners served at `https://freetv.local/icon/<package>`), Live TV
  and the HDMI inputs, opening them, the TV's settings, the time zone. Back, OK and the colour keys reach the page as LG's codes (461, 13, 403-406), so
  `home.js` handles them as on LG. A channel video opens in SmartTube or YouTube by its address. Free My TV's own screen stays as the classic look
  (`Prefs.freetvHome`). What needs LG's service (the webOS Store, Continue watching with Stremio, Jellyfin and Plex, memory, Developer Mode) is not there.
- **Stremio Claude on the shelf by default, and installed from GitHub on Android TV.** On Android TV only (LG and Samsung keep their shelves) it is second on a new shelf
  and comes onto a saved one once; when it is missing, its icon offers to install it: FreeTV takes the newest `android-tv-v*` release of `PharmaJava/webos`, only github.com
  downloads of that project, checks the APK against the release's `SHA256SUMS` (none, or a mismatch: refused) and hands it to Android's installer, which
  asks the person. Once installed it takes its installer icon's place. Picks and Continue watching open it as on LG
  (2.14): FreeTV launches it with the title in the intent (`freetv.open.type`/`freetv.open.id`) and its TMDB key (`freetv.tmdb.key`), and the app writes
  the same `open.json` / `tmdb.key` its store service leaves on webOS.
- `android/build.sh` builds it all (FreeTV's `config.properties` when there is one, else the generic home), and the app is called FreeTV.
## 2.14.1 (2026-11-13)

### Changed
- **Explore, Films and Series always open in Stremio Claude** when it is on the TV: the *OK on a pick opens* setting is gone (a choice saved earlier kept sending a pick to Netflix).
  Holding OK on a pick still offers the service that has it.

## 2.14.0 (2026-11-13)

### New
- **Picks open on their own page in Stremio Claude** (on by default when it is installed; *Home Settings → Home → OK on a pick opens*). FreeTV asks TMDB for the title's IMDb id
  (`Data.imdbOf`), the store service leaves Stremio Claude a note (`stremioOpen`: `data/open.json`, movie or series and an IMDb id only, fresh for two minutes) and the app,
  from 1.0.4, opens that page whether it was closed or open. **Continue watching's Stremio titles** open their page the same way. Without an IMDb id: the app and the title to look up.
- **FreeTV gives its TMDB key to Stremio Claude on the same TV** (`stremioKey`, only when the app has none): the public Stremio Claude carries no key, and without one its titles
  and plots stay in English.

## 2.13.0 (2026-11-13)

### Changed
- **The Store's Stremio is now Stremio Claude, from `PharmaJava/webos`** (our fork of Stremio Origin; same app id, so it installs over Stremio Origin and keeps its account,
  addons and settings). It comes through the GitHub source (`GITHUB_DEFAULT`, named by `GITHUB_TITLES`), with the «unofficial» confirmation, root, https and SHA-256 checks; the
  app's own updater also reads that repository's releases, so a TV it is installed on follows them. stremio-origin's feed is no longer read. Stremio Claude 1.0.1 fixes, found on a
  real TV: a libtorrent bug (`peer_connection::reject_piece` erasing with a stale end) that closed the app every few minutes during a torrent; the subtitle sync taking two unsure
  answers from one release as two opinions (+45 s on a film); the TV's screensaver over a film and a pointer that never really hid (upstream PRs #15 and #14); Back hiding the
  controls instead of leaving the video.

## 2.12.0 (2026-11-13)

### Fixed
- **LG's screensaver came up over Stremio Origin's videos, and the app then closed.** Seen in the app's own log on a real TV (webOS 6.5.3, Stremio Origin 1.0.0): every two or three minutes of
  playback the app lost the screen (`[life] to the back`) and then crashed (signal 6 / 11), so it had to be opened again. The app does not keep the TV's screensaver away (its issue #44, fixed in
  its next release, not out yet). FreeTV's page cannot help while another app is in front (the TV freezes it: no timers, no sockets), so a process of its own does: `store-service/screenguard.js`,
  started by the service's `guardStart` when FreeTV opens Stremio Origin. It asks the TV's power state every 2.5 s and answers the screensaver's announcement with `turnOnScreen`, **only while the
  app's log says a video moved in the last 75 seconds** (paused or in the menus, LG's screensaver comes as usual: the panel's care). It ends when the app has been gone three minutes or after eight
  hours, uses the key the TV already gave FreeTV for the screen (passed in its environment, written nowhere), never prompts, and has no libraries (a small WebSocket client).
  *Home Settings → Maintenance → Stremio Origin: no LG screensaver during a video* turns it off.

## 2.11.2 (2026-11-10)

### New
- **YouTube Cobalt AdFree in the Store, beside the AdFree** (`RF1705/youtube-webos-cobalt-adfree`, v2.0.1, built on Cobalt, the engine of LG's own YouTube): the person chooses. Both have the real
  app id `youtube.leanback.v4`, so only one can be installed: the new one is listed as `youtube.leanback.v4.cobalt` (`realId` keeps the real one, which is what the TV installs and what Uninstall
  removes), and the page shows as installed the listing whose version is the installed one. A third-party app by one person: the Store's notice says so, and keeps the root, https and SHA-256
  checks and the «official removed» confirmation. `tools/community.py` (the computer-side installer) does not offer it.

## 2.11.1 (2026-11-10)

### Documented
- **YouTube AdFree stops after about a minute on some accounts** (seen on a real TV, webOS 6.5.3, AdFree 0.5.3, a non-kids profile; the kids one plays on). The player's
  `videoplayback` (SABR) answers carry `STREAM_PROTECTION_STATUS = 2` (attestation pending): YouTube sends the first 60 s and then nothing (`buffered [0,60]`, `currentTime`
  stuck at 61 s). It is YouTube's server side, known upstream (`webosbrew/youtube-webos` #457, #475; the fix is their Cobalt port, not released). FreeTV cannot repair it; the Store's
  YouTube AdFree notice now says so.

## 2.11.0 (2026-11-10)

### New
- **Picks can open Stremio Origin.** *Home Settings → Home → OK on a pick opens* (the service that has it, as before / Stremio Origin; shown when the app is on the TV)
  and *hold OK → Open in Stremio Origin*. The app reads no launch parameters or links (checked in its source), so it cannot be opened on one title:
  FreeTV opens it after showing the title and its year to look up in its search. The year comes with TMDB's lists.

## 2.10.1 (2026-11-10)

### Fixed
- **Stremio Continue watching showed one title when two had been started.** Titles watched without adding them to the library are `temp` (and `removed`) in Stremio's
  data, and the filter threw them away; Stremio's own rule keeps them (`!removed || temp`). Checked against a real library: 3 items, 2 started, 1 of them temp.

## 2.10.0 (2026-11-10)

### New
- **Jellyfin and Plex in Continue watching** (LG), `store-service/mediaservers.js`. Jellyfin: the person's own server (`Users/AuthenticateByName` once, then the
  `Items/Resume` list); Plex: the plex.tv PIN login (a four-letter code typed at plex.tv/link, no password involved), the account's first Plex Media Server
  (a local http address when it has one) and its `hubs/continueWatching` (`library/onDeck` on older servers). Only tokens are kept (`state/jellyfin.json`,
  `state/plex.json`, mode 640). Each started title shows its poster, episode, a progress bar and the minutes left; OK opens the app that plays it. Plex
  posters carry the server token in their address, kept only in the TV page's own cache.

## 2.9.1 (2026-11-10)

- **A progress bar and the minutes left** on each Stremio title in Continue watching (`left`: duration minus where it stopped).

## 2.9.0 (2026-11-10)

**Continue watching knows what you watched in Stremio.** Nothing from 2.8 was removed.

### New
- **Stremio in Continue watching** (LG): sign in once (*Home Settings → Maintenance → Stremio in Continue watching*: email and password typed with the
  TV's keyboard, a notice first). The store service asks Stremio's own API (`api.strem.io`) for the person's library (`store-service/stremio.js`) and
  Continue watching shows each title that was started and not finished, newest first, with its poster, the episode or how far a film is, and when,
  mixed with what was opened from FreeTV. OK opens Stremio Origin (it has no address for one title). It asks again when the tab is shown and when
  FreeTV comes back to the front, at most every 45 seconds. Only the **session key** is kept (`state/stremio.json`, mode 640); the password goes to
  Stremio once, and is not stored, logged or kept by the page. *Sign out* in the same row forgets the key; an expired session says so.
  Why not read Stremio Origin's own data: the 2.8.2-2.8.3 test showed the TV keeps none that the Developer Mode shell can see.
- Diagnostics says whether Stremio is on (no key, no email).

## 2.8.3 (2026-11-10)

### Fixed
- The Stremio Origin data test listed the app's own install files (its package, not data) and cut the paths. It lists folders that are not the install
  folder and anything named like web storage, with the whole path, and says whether the service may read them.

## 2.8.2 (2026-11-10)

### New
- **Test: where Stremio Origin keeps its data** (*Maintenance → Diagnostics*): the store service lists, read only (names and permissions, never contents),
  where `tv.stremioorigin.app` keeps its files on the TV and whether the service's shell may read them (`appDataProbe`), and adds it to the saved report. It
  answers whether *Continue watching* could show what was played inside a web app without the person's account.

## 2.8.1 (2026-11-10)

### Fixed
- **The RAM chip had a white band** behind it. It is transparent now, like the quotes under it, and turns into the white button only while it has the
  focus.

## 2.8.0 (2026-11-10)

**It opens at once.** Nothing from 2.7 was removed.

### Faster
- **The home is drawn at once when FreeTV starts.** It used to wait for the TV to answer with its list of apps and inputs (seconds on webOS 6,
  where the list comes through the remote API): until then there was only the title on an empty screen. The list of the last time is kept
  (`fmtv.appsCache`) and drawn straight away; the TV is still asked, and the home is drawn again only if the answer differs.
- **No white screen first.** `index.html` sets the background of the last start (night, pure black) before the styles load (`fmtv.boot`), and the
  text shows at once in the TV's own font while Inter (880 KB) loads (`font-display: swap`).
- **Coming back to FreeTV is lighter.** Every return (Home button, closing an app) rebuilt the shelf and the drawer; now only when the apps or
  inputs changed (`loadApps` tells its caller).

### RAM chip
- The RAM line is a **chip with the look of a button** (bigger, with *Free ›*). **▼ from the round buttons** reaches it (▶ past them still does),
  ▲ goes back, and from the last card ▲ goes to it. **OK or a click opens Memory**, where *Free memory now* is the first row.
- **Fixed: the pointer could not click it.** The hidden names of the round buttons (`.round .tip`) lay over it and took the clicks.

### Releases
- **Every version reaches the TVs by itself.** `.github/workflows/release.yml`: when `main` has a version with no release yet, GitHub builds
  the package (`tools/make_release.sh`) and publishes the release the TVs' *FreeTV updates* look for. Nothing to run on a computer.

### Fixed
- An error 220 ms after the picks went away while a card had the focus (`cardBackdrop` of nothing).

## 2.7.0 (2026-11-08)

### New
- **Apps from a GitHub link.** `Store.githubPackage` turns the latest release of `owner/repo` into a catalogue entry: the `.ipk` (id and version from its name),
  its SHA-256 from a `SHA256SUMS`/`.sha256` asset of the same release (none: refused), https://github.com download addresses only, `rootRequired` false,
  the «unofficial» confirmation always. Service methods `githubApps`, `githubAdd` (resolves before keeping), `githubRemove`; the person's links live in
  `state/github-repos.json`. The *Extra repositories* sheet takes a GitHub link or an `apps.json` address.
- **VodMax** (`silirim/VodMax`) comes with FreeTV as the first one (`GITHUB_DEFAULT`).

## 2.6.3 (2026-11-07)

### Fixed
- **The Store works when the main catalogue cannot be read.** On a network that answers `repo.webosbrew.org` with its own certificate (seen on a real
  TV: a self-signed one) nothing could be installed, not even from the other sources. The page and the service now keep going with the other sources
  (Stremio Origin, RezkaTV, repositories added by hand), checked the same way (https, no root, SHA-256). Certificates are still verified: nothing is
  bypassed. With none reachable the error is the same as before.

## 2.6.2 (2026-11-07)

### New
- **Stremio Origin in the Store**, as a third-party app (the same «unofficial» confirmation as RezkaTV): an unofficial native client for the person's own
  Stremio account and addons, from `stremio-origin.github.io/webos` (read only for `tv.stremioorigin.app`). Checked before adding it: `rootRequired`
  false, https, and its SHA-256 equals the one of the GitHub release. It is a week-old 1.0.0 by one person, unreviewed, tested only on webOS 4.4 (this TV
  is 6.5), and it plays torrents: the Store says so and FreeTV only checks the hash. The official Stremio of LG's store is the safe choice.

## 2.6.1 (2026-11-07)

### Fixed
- **Apps installed after FreeTV did not show up** (Stremio from LG's store could not go on the shelf): with the installer's list present, FreeTV never
  asked the TV for the real one. *Home Settings → Home → Refresh the list of apps* does (it needs the TV's permission to read the apps, asked once).

## 2.6.0 (2026-11-04)

### New
- **Companion:** a QR code (`home/qr.js`, a small maker of our own) leads the phone to a page served by `store-service/companion.js`, started
  by the service's `companionStart` through the TV's SSH and ended by `/bye` when the sheet closes (or after ten idle minutes). The page reads what
  was typed from 127.0.0.1 every two seconds. Three fields (name, note, news address), the token in the address, no libraries.

## 2.5.0 (2026-11-04)

### New
- **Diagnostics** (*Maintenance*): version, webOS, engine, memory, Developer Mode, store, updates, options and the last page errors, with no
  keys, names, city or PINs. Read on the TV, or saved there (`diagSave`, `state/diagnostics.txt`, with the service's own facts) and read on the
  computer with `node tools/diagnostics.js <IP>`. `.github/ISSUE_TEMPLATE/bug.md` asks for it.
- **My list:** hold OK on a pick (*put on / take off my list*, open its app); a sheet from *Maintenance* and the quick panel (off by default).
  Kept in the settings (`watchlist`, up to 60), so copies and updates carry it.

## 2.4.1 (2026-11-04)

Three reports from a GitHub user (LG OLED, Magic Remote MR25GA, v2.1.0):

### Fixed
- **The Magic Remote's pointer did nothing on the app shelf.** The closed drawer is a full-screen layer that is only moved down and made
  clear, and it lay over the shelf taking the pointer (`document.elementFromPoint` over any shelf app answered `#drawer`). It ignores the
  pointer while it is closed (`pointer-events: none`).
- **The pointer ran away down lists and along the cards.** A list that scrolls to keep the focused row in view moves the next row under a
  parked pointer, which sent mouseover, which moved the focus, which scrolled again. Only a pointer that really moved (3 px) focuses
  things now, and not faster than one change every 100 ms (a last stop is still taken). **New:** *Home Settings → Remote → Pointer
  sensitivity* (Slow 260 ms / Normal 100 ms / Fast 0).
- **The screensaver was semi-transparent with the Dark theme or the Pure black OLED style** (the night dimming was its opacity, and the Dark
  theme is always night). Already fixed in 2.2.0: it is solid and the dimming is a layer inside it. Checked again with Dark + OLED.

## 2.4.0 (2026-11-03)

**Where the RAM goes, and more to close.** Nothing from 2.3 was removed.

### New
- **Memory sheet:** memory kept for graphics (`CmaTotal`), the biggest processes of the TV in plain words (read-only: LG's web app engine, home,
  graphics, keyboard, AirPlay, HomeKit…; the store service's `sysinfo {procs}` now returns `top`, every process over 6 MB, named from
  `/proc/<pid>/comm`), **Free everything** (also the apps set to Keep, with a question), the **MB freed** after each close (free memory two
  seconds later), and *Also close LG's own apps* (`LG_CLOSABLE`: voice, browser, discovery, photos/video, music; off by default).
- **Settings → Maintenance:** *Memory: see it and free it*, *Free memory now*, *Free it by itself with the screensaver*, LG's apps.

### Measured on an LG OLED (webOS 6.5, 1.8 GB), nothing open
~196 MB kept for graphics and video, ~700 MB LG's own processes (web engine 207, graphics 65, home 50–73, keyboard 33, AirPlay 21,
HomeKit 14…), FreeTV itself ~35 MB, and any web app left in the background (a YouTube AdFree held ~240 MB). The Developer Mode shell
cannot close anything (`close`/`running` denied) and cannot change LG's settings; closing LG's services needs root.

## 2.3.1 (2026-11-03)

Found by updating a real TV from 2.2.0 to 2.3.0 (the update installed, but...):

### Fixed
- **A TV updated from GitHub lost its apps and suggestions.** The package of a release has no list of the TV's apps (the computer's installer
  makes it). Updating now first asks the TV (once) for permission to read its apps through the remote API, backs the key up with the
  settings, and only then installs; without the permission it does not update.
- The service forgot what the check had found when it exited between the check and the install ("Look for updates first"): the install
  asks the repository again.
- The script after the install waited ten minutes for the installer's call to end before opening FreeTV and cleaning up: it now waits for
  "installed" and lets go.
- The update dialog showed the release notes cut in half: only their first line now.

## 2.3.0 (2026-11-03)

**Close what you do not use.** Nothing from 2.2 was removed.

### New
- **Memory sheet** (the RAM line is now selectable; also a quick panel tile and a colour-key action): memory in use with a bar, the swap,
  the apps that can be closed with the MB each holds (the store service's `sysinfo {procs}` reads them from /proc for apps that name
  themselves in their command line), **Free memory now**, per-app close, *Keep/Close* per app (`ramKeep`, YouTube AdFree kept by default) and
  *free it with the screensaver* (`ramAuto`).
- Closing goes through LG's remote-control API (`ssap://system.launcher/close`, permission CLOSE, its own key `fmtv.ssapCloseKey`, asked once on the
  TV): the Developer Mode shell is denied `close` and `running`, so there is no other way. It is never used quietly without that key.

## 2.2.0 (2026-11-03)

**Lighter, and it updates itself.** Nothing from 2.1 was removed.

### New
- **FreeTV updates itself from its GitHub releases** (LG): *Home Settings → Maintenance → FreeTV updates* (tell me / automatic / never) and
  *FreeTV on GitHub*. `store-service/update.js` reads the latest release of the repository in `state/update-repo.txt` (default
  PharmaJava/FreeTV); `Store.selfUpdate` downloads `FreeTV-webos-<version>.ipk`, checks it against the release's `SHA256SUMS` and installs it
  with `/dev/install`, apart from the service (the package replaces it), then opens FreeTV. The settings, TMDB key and city survive: a build
  with them keeps a copy in `fmtv.cfg`, which is backed up with the rest, and a build without them takes it back (`home/data.js`).
  `tools/make_release.sh [--publish]` builds the package for everybody (`build_home.py --generic`) and makes the release.
- **RAM line** (*Widgets → RAM in use*): the TV's memory in use (the store service's `sysinfo`, read from /proc) and FreeTV's JS heap.
- **Smoothness** (*Look*): Automatic (times the first moves; under 32 fps it turns the smooth mode on), Smooth, Balanced, Pretty.
- **Store:** the catalogue is kept on the TV and refreshed behind it, three tries with a longer wait, the reason of a failure and *Try again*.

### Fixed
- **The screensaver mixed with the home:** the night dimming was the layer's opacity and it faded in over 1.2 s. It is solid and instant now
  (`#saver .dimmer` darkens inside it).
- Heavier than it needed to be: shadows were animated (repainted every frame), the round buttons, drawer and toast blurred all the time, the
  backdrop decoded a picture for every card the focus crossed, the power watcher asked LG every 0.7 s even with someone using the TV, and
  everything kept ticking while another app was in front. The store service no longer loads its SSH library to answer `sysinfo`.

## 2.1.0 (2026-10-28)

**Everything your way.** Nothing from 2.0 was removed.

### New
- **Remote shortcuts:** 1-9 open the shelf's apps, 0 All Apps; the four colour buttons do what the person chooses (*Home Settings → Remote*).
  Samsung asks Tizen for those keys.
- **Weather sheet:** 12 hours with rain chance, six days, feels-like, humidity, wind, UV index, air quality (Open-Meteo air quality API),
  rain in the next hour (minutely forecast).
- **Markets sheet:** the person's own quotes (Yahoo Finance symbols, Binance coins), 24-hour sparklines, a chart per quote (1d/5d/1mo/1y),
  price alerts, and any quote on the top row.
- **My widgets:** calendar with public holidays (Nager.Date), countdowns, notes and timed reminders, football (TheSportsDB), currencies,
  news from an RSS feed (read by the TV's store service: the screen cannot, no CORS; new `feed` method).
- **Store:** search, filters, order, "New" since the last visit, my list, size and free space, release notes from GitHub, Uninstall from the
  app's page, extra repositories; TV health counts new apps.
- **Look:** ready-made styles, dark by schedule, text size, glass strength, corners, app names under the icons, smaller cards, own background
  picture, landscapes by region.
- **Tabs** shown, hidden, reordered and renamed; **profiles** (Family, Kids, Guest) with their own shelf, tabs and look and an optional PIN.
- **Shortcuts:** named HDMI inputs on the shelf, any app onto the shelf or the quick panel, a YouTube channel onto the shelf, recent apps in
  the drawer.
- **Screensaver:** picture of the day (Wikimedia), astronomy (NASA APOD), an Immich shared album, a big moving clock, the weather on it,
  dimmer at night, the screen off after a while (LG).
- **Routines**, a **daily time limit** in kids mode, **time of use** per app, and **copies of the settings** on the TV and on the computer
  (`tools/settings_backup.js`).
- **Quick panel:** weather, markets, my widgets, profile, time of use, routines, and the person's apps.

## 2.0.0 (2026-10-28)

**Make it yours.** Nothing from 1.x was removed.

### New
- **Store with icons and descriptions.** Every community app shows its icon from the webOS Homebrew catalogue and one line
  about it, in your language for the apps people look for most (YouTube AdFree, Twitch AdFree, Jellyfin, Kodi, Moonlight,
  Plex, RetroArch, Homebrew Channel…). Its page shows the icon too.
- **Look:** seven accent colours (mint, blue, violet, rose, orange, amber, sky); a plain background besides the focused cover
  and landscapes; a **title** that can be a greeting for the time of day, with **your name** (typed with the TV's keyboard);
  **compact icons**; **reduced animations**.
- **Widgets:** the top clock on or off, 24 h / 12 h / automatic, and the date beside it.
- **Home:** when the screensaver starts (1, 2, 5, 10, 15, 30 minutes or never) and whether it shows its clock.
- **Quick panel you choose:** new tiles (theme, screensaver now, accent colour, All Apps, Store, TV Settings, Reload FreeTV)
  next to search, calm mode, sleep timer, kids mode, TV health and settings. *Home Settings → Quick panel* switches each one
  on or off; up to 12, in four columns.
- **Proper icons for Live TV and the Store** on the shelf (`tools/make_tiles.py`).
- **Version 2.0.0** on the start screen and in *Home Settings*.

### Fixed
- **LG's clock screensaver no longer covers ours.** FreeTV now answers LG's first notice ("Request Screen Saver") before the
  clock shows, watches whenever it is on screen (if LG's would start first, ours comes up instead), reconnects in 3 s, and a
  moment hidden no longer ends ours. On the TV: in 10 idle minutes LG tried 4 times and its clock never appeared.
- The quick panel's styles (class `tile`) also applied to the shelf: Live TV's and the Store's symbols sat in a corner and the
  focused app grew 4% instead of 20%. The panel's tiles are now `qtile`.

## 1.9.x (October 2026)

- **Home button and start-up stay on.** Holding Home stops them only until the TV is turned on again, and opening FreeTV turns
  them back on (*Home Settings → Home*, on by default). Before, an accidental long press left them off for good.
- **Start screen:** the TV shows FreeTV's logo, name and version while it starts, no longer "Free My TV".
- **LG's clock screensaver:** the permission that sends it away is asked while someone is looking (a prompt nobody answered
  no longer counts as a "no" for ever).
- **A clock** at the top right of the home screen.
- **Frosted glass** menus, **settings by section**, **quick panel**, **TV health**, **sleep timer**, **search**,
  **kids mode** with a PIN, **calm mode**, **accent colours**, **landscape background**, **first start guide**, notice of a new
  FreeTV version; tests (`tests/run.js`) and CI.
- **Store updates:** installed apps with their version, *Update*, *Update all*, optional daily automatic update.
- **Developer Mode** time left and automatic renewal from the TV itself; **LG privacy (ACR)** check; **settings survive a
  reinstall**; choose the **start tab**; hide LG's clutter from All Apps.
- **Custom tab:** add YouTube channels from the TV; hold OK menus; Continue watching.
- **Samsung:** community apps through TizenBrew; YouTube AdFree and Twitch AdFree on the shelf.
- **Screensaver** over LG's own, with landscapes and picks.
