# FreeTV

**A clean, ad-free home screen for your TV, and a Home button that always takes you to it.**

**LG (webOS): tested** · Samsung (Tizen 2017+): experimental · Android TV and Google TV (Sony Bravia…): experimental · [what there is for each TV](docs/OTRAS-TELES.md)

[Versión en español ↓](#freetv-en-español) · [Guide to do it with any AI](docs/GUIA-IA.md) · [Troubleshooting](docs/PROBLEMAS.md)
(the guides are in Spanish for now; any AI can translate them for you)

![FreeTV on an LG OLED](docs/screenshot.png)

<table><tr><td width="33%"><img src="docs/screens/ajustes.jpg" alt="Home Settings: language, theme, start tab…"><br><sub>Home Settings: language, theme, start tab…</sub></td><td width="33%"><img src="docs/screens/tienda-instaladas.jpg" alt="The Store lists what you have installed, with its version"><br><sub>The Store lists what you have installed, with its version</sub></td><td width="33%"><img src="docs/screens/tienda-actualizaciones.jpg" alt="Apps with a new version are marked; Update all"><br><sub>Apps with a new version are marked; Update all</sub></td></tr><tr><td width="33%"><img src="docs/screens/modo-desarrollador.jpg" alt="Developer Mode: time left and automatic renewal"><br><sub>Developer Mode: time left and automatic renewal</sub></td><td width="33%"><img src="docs/screens/privacidad-lg.jpg" alt="LG privacy: is the TV listening? (ACR)"><br><sub>LG privacy: is the TV listening? (ACR)</sub></td><td width="33%"><img src="docs/screens/menu-mantener-ok.jpg" alt="Hold OK on a channel: open, move, remove"><br><sub>Hold OK on a channel: open, move, remove</sub></td></tr></table>

### FreeTV 2.22: film and series picks with nothing but the TV

- **The picks and your city are set up on the TV** (or from your phone): type a free TMDB key in *Home Settings → Home → Suggestions*, or switch on
  shows without any key. No computer, no file to edit.
- **Posters, with IMDb and Rotten Tomatoes ratings if you want them**, picks only for children, your Trakt list first, and OK on the screensaver
  opens the title it shows.
- Choose which inputs show and in what order, dim the picture at night, a thick frame that is easy to follow from the sofa, and on LG, closing an
  app can take you back to FreeTV.
- **Android TV:** Continue watching from Netflix, Prime Video and the TV's other apps, more remotes, power-on into FreeTV and backups.
- It brings to FreeTV what [Free My TV](https://github.com/simbasjungles/free-my-tv) 2.1, the project it started from, had added. [All the changes](CHANGELOG.md).

### FreeTV 2.21.4: the Store updates again

- FreeTV updates itself even when GitHub has answered too many questions from your home that hour (2.21.5).
- The Store installs and updates on older LG TVs (their old certificate list; this fix, 2.21.3, now really reaches the TVs), and on a
  rooted TV whose Homebrew Channel lost its root after updating itself it says to restart the TV (unplugged 30 s) instead of an error.

### FreeTV 2.21.1: the remote's app buttons, your way (root)

- On a rooted LG, *Home Settings → Root* can make the Netflix, Prime Video, Disney+ or Rakuten TV button open Stremio Claude, FreeTV or
  YouTube. The apps still open as always from the app list.

### FreeTV 2.21: with root, more of it

- **On an LG rooted with Homebrew Channel** (rootmy.tv), FreeTV notices it by itself and uses root instead of Developer Mode: the Store
  installs, Developer Mode never expires and there is nothing to renew, and a new *Root* section in Home Settings shows the TV's security
  (telnet, SSH, its factory password), whether LG's updates are blocked, the privacy blocking (Life's Good Without Spying, the LG clean-up
  script) and backups of the TV. "Free now" in Memory closes apps without the TV asking. Nothing changes on a TV without root.
- From the computer: `tools/root_secure.sh` shuts the rooted TV's open doors (root console only with a key), `tools/root_backup.sh` copies
  its backups and puts one back, and `install.sh` installs as root (no Developer Mode, no passphrase) when it finds that key.
  [With root](#with-root-homebrew-channel).

### FreeTV 2.20: Stremio Claude comes with FreeTV

- **Installing FreeTV on an LG now installs Stremio Claude too** (our fixed Stremio, github.com/PharmaJava/webos): `install.sh` puts its
  newest release on the TV right after FreeTV, checked against its SHA-256. If that step could not run, a
  fresh FreeTV installs it once by itself through the TV's own store. A FreeTV that was already on the TV never installs it again (whoever
  removed it keeps it removed). On Samsung it was already inside FreeTV; on Android TV its icon is on the shelf and installs it.
- Measured on an LG OLED B1: FreeTV's home uses 9.5 MB of JavaScript memory, 250 page elements and nine small pictures, and is ready in
  0.9 s; its screen guard takes 15 MB while another app is in front.

### FreeTV 2.19: the most starred webOS apps in the Store, and a faster Store

- **More apps in the Store, by themselves:** each day FreeTV looks up the most starred webOS apps on GitHub (Nuvio, CouchSubs,
  Crunchyroll, Torsher, OMP, APL TV, Magic4PC, Luma Player…), downloads each one once, reads its real name, version and icon from
  the package and pins its SHA-256 (`tools/webos_catalog.py`, `webos/catalog.json`). New apps and new versions reach the Store with
  no FreeTV update. Left out: what webOS Homebrew already lists, anything that needs root, and other home screens. They are
  third-party apps: the TV asks for your "unofficial" yes before installing one, and each card shows its GitHub stars.
- **A faster Store:** the TV asks all its sources at the same time (three at most) instead of one after another, and keeps the list
  five minutes, so opening the Store, checking updates and installing no longer wait for every source again.

### FreeTV 2.18: live sports, and steadier

- **Live sports** (quick panel → *Live sports*, or *My widgets*): today's matches of the competitions you follow (LaLiga, Champions League, Premier
  League, Serie A, Bundesliga, Ligue 1, Liga Portugal, Brasileirão, MLS, NBA, NFL…), with the score and minute as they are played. Turn on
  **Goal notices on the home** and a goal shows up on FreeTV's home while you are on it (never over an app or a film). From ESPN's public scores: no key,
  nothing to sign up for. It only asks while the sheet is open or the notices are on.
- **Steadier:** the store service always answers, even when a check fails (before, the Store or the updates could wait over a minute for nothing), and
  an error in one of the home's background jobs no longer stops the clock, the routines or the kids' time limit.

### FreeTV 2.17.3: IPTVnator in the Store

- **IPTVnator TV**, an IPTV player for your own m3u playlists (favourites, TV guide; it brings no channels), installs from the Store.

### FreeTV 2.17.2: Stremio Claude updates by itself

- Once a day, while FreeTV's home is on screen (never over a film), FreeTV installs Stremio Claude's new version on its own. Nothing to press.

### FreeTV 2.17.1: Stremio Claude updates on more LG TVs

- When the TV cannot download an app from github.com (older TVs may not trust its certificate), the Store takes the same file from the project's
  GitHub Pages site, checked with the same SHA-256. Stremio Claude publishes there.
- LG TVs see FreeTV's updates again: the Android TV release no longer takes the *Latest* place on GitHub.

### FreeTV 2.15.2: a Store on Android TV

- On Android TV (Sony Bravia…) the **Store** is on the shelf: Stremio Claude, SmartTube (YouTube without ads), Jellyfin, Moonlight, Nova Video Player and LocalSend,
  installed, updated or removed with OK. Every app comes from its own GitHub page and FreeTV only installs the exact file whose SHA-256 is pinned in its catalogue,
  which GitHub checks and updates every day.

### FreeTV 2.15: Android TV and Google TV (Sony Bravia…), with Stremio Claude

- The same FreeTV home on **Android TV and Google TV**, inside the app in `android/`, which becomes the TV's home screen ([guide](docs/ANDROID-TV.md)). Apps,
  inputs, the remote's Back and colour keys, the picks, the weather, widgets and the rest work as on LG; what needs LG's service (the webOS Store,
  Continue watching with Stremio/Jellyfin/Plex, memory) does not exist there.
- **Stremio Claude is on the shelf by default.** On Android TV, if it is not installed, its icon installs it from its GitHub release (SHA-256 checked;
  Android asks you to confirm), and picks open it. Not tried on a real Bravia yet.
### FreeTV 2.14: picks open in Stremio Claude

- OK on a film or series of the home's picks opens **its own page in Stremio Claude** (and Continue watching's Stremio titles too). FreeTV also gives Stremio Claude its TMDB key, on the same TV,
  so its titles and plots come in your language.

### FreeTV 2.13: Stremio Claude, our fixed Stremio, in the Store

- The Store's Stremio is now **Stremio Claude** ([PharmaJava/webos](https://github.com/PharmaJava/webos)), our fork of Stremio Origin: it no longer closes in the middle of a film
  (a torrent engine bug), its subtitles stay in time, the TV's screensaver does not cover a film, the pointer hides, and Back leaves the video at once. It installs over Stremio Origin
  keeping your account and addons, and updates from that repository.

### FreeTV 2.12: no LG screensaver in the middle of a Stremio Origin video

- With Stremio Origin 1.0.0, LG's screensaver came up in the middle of a video and the app then closed. FreeTV now starts a tiny guard when it opens Stremio Origin: it sends LG's screensaver away
  **only while a video is playing** (paused or in the menus it comes as usual, for the panel's sake) and ends by itself when the app is closed. *Home Settings → Maintenance* turns it off. It needs
  the screen permission FreeTV already asks for once.

### FreeTV 2.11: picks can open Stremio Origin

- *Home Settings → Home → OK on a pick opens*: the service that has it (as before) or **Stremio Origin**. Stremio Origin cannot be opened on one title yet (it reads
  no launch address), so FreeTV shows the title and year first, then opens it, and you look it up in its search. Holding OK on a pick also offers it.

### FreeTV 2.10: Jellyfin and Plex in Continue watching

- **Continue watching with progress for Jellyfin and Plex** (LG). *Home Settings → Maintenance → Jellyfin / Plex in Continue watching*:
  - **Jellyfin:** your own server's address, user and password, typed once with the TV's keyboard. The password goes to your server and is not kept; only an access token is.
  - **Plex:** no password at all: the TV shows a four-letter code, and you type it at plex.tv/link on your phone or computer.
  - Each title you started shows its poster, the episode, a **progress bar and the minutes left**, mixed with what you opened from FreeTV and Stremio. OK opens
    the app that plays it (Jellyfin or Plex); neither app lets another app open one title, so it opens where you can resume.
  - *Sign out* in the same row forgets the token.

### FreeTV 2.8: it opens at once

- **Faster start.** The home is drawn straight away with the apps of the last time, instead of waiting some seconds on an almost empty
  screen for the TV to list them; it is corrected if anything changed. At night the first thing painted is dark, not a white screen.
- **Smoother returns.** Coming back to FreeTV (the Home button, closing an app) no longer rebuilds the shelf and the drawer every time.
- **The RAM chip is a button.** Bigger, right under the round buttons: press **▼** from any of them (or point and click) and **OK** opens
  *Memory*, with *Free memory now* first. The Magic Remote's pointer could not click it before (a hidden label covered it): fixed.
- **Updates from the TV.** Each new version is published by GitHub itself, so *Home Settings → Maintenance → FreeTV updates* finds it
  without anybody running anything on a computer.

### FreeTV 2.7: apps from a GitHub link, and VodMax

- **Add any app to the Store by pasting its GitHub link** (*Store → Extra repositories → Add*: `github.com/user/project`, or `user/project`). FreeTV reads the
  project's latest release on the TV, and offers it only if the release has an `.ipk` named `<id>_<version>_<arch>.ipk` **and** publishes its SHA-256 for that
  file (the package is checked against it after downloading). It asks for the same «unofficial» confirmation as the other third-party apps, needs no root, and
  updates follow the project's releases. You can remove a link from the same list.
- **VodMax** (`silirim/VodMax`, a self-hosted media centre with an LG client; it needs your own VodMax server) comes in the Store this way.

### FreeTV 2.6.3: the Store when the main catalogue does not answer

- If a network breaks the connection to the webOS Homebrew catalogue (a filter or router answering with its own certificate), the Store used to fail for
  everything. It now keeps offering the apps from the other sources (Stremio Origin, repositories you added), with the same checks. Nothing is bypassed.

### FreeTV 2.6.2: Stremio Origin in the Store

- The Store offers **Stremio Origin**, an unofficial native Stremio client by a third party, with the same «unofficial» confirmation as RezkaTV (root and
  hash checked; it is new, unreviewed and tested only on webOS 4.4). The official Stremio from LG's store remains the safer choice.

### FreeTV 2.6.1: apps installed later

- An app installed after FreeTV (Stremio from LG's store, say) was missing from All Apps and could not be put on the shelf: FreeTV only had the
  list its installer made. **Home Settings → Home → Refresh the list of apps** asks the TV for the real one (it asks you once to allow it).

### FreeTV 2.6: Companion

- **Companion** (*Home Settings → Maintenance*, or the quick panel): a QR code on the TV. Scan it with your phone (same Wi-Fi) and type your
  **name**, a **note or reminder** or a **news (RSS) address** on the phone's keyboard; it arrives on the TV at once. It costs nothing while
  you do not use it: the tiny server on the TV exists only while the sheet is open (and ends by itself after ten idle minutes). Only those
  three fields, only with the code in the address, and only on your own network.

### FreeTV 2.5: Diagnostics and My list

- **Diagnostics** (*Home Settings → Maintenance*): one page of facts about the TV and FreeTV (version, webOS, memory, Developer Mode, store,
  updates, recent errors) with **no keys, names or city**. Read it on the TV, or *Save the report on the TV* and run
  `node tools/diagnostics.js <IP>` on the computer; paste it into a GitHub issue (there is a template now).
- **My list:** hold OK on a pick to put it on your list (or take it off); *Quick panel* and *Maintenance* open the list, and OK on a title
  opens the streaming app that has it on this TV (an app cannot be told to open one title inside another).

### FreeTV 2.4.1: the Magic Remote's pointer

- The pointer now works on the **app shelf** (a transparent layer was taking it), no longer **runs away** down lists and along the cards, and
  has a setting: *Home Settings → Remote → Pointer sensitivity* (Slow, Normal, Fast).

### FreeTV 2.4: where the RAM goes, and more to close

- **Memory, in full.** The sheet now also says **where the memory goes**: a bar, the part the TV keeps for graphics and video (fixed, ~196 MB on
  a 2 GB OLED), the swap, and, read-only, the biggest things **LG itself keeps** in plain words (the web app engine, LG's home, graphics,
  the on-screen keyboard, AirPlay, HomeKit…). With nothing open, that is most of the ~1 GB you see in use: it needs root to close, which
  FreeTV never uses (AirPlay and HomeKit can be turned off in the TV's own settings). What you *can* close: every app, including the web
  apps that stay in the background (YouTube can hold 200 MB or more).
- **Free everything** (also the apps you marked *Keep*, after a question), **Free memory now**, and after each close FreeTV tells you the
  **MB it freed**. *Also close LG's own apps* (voice, browser…) is an option that is off by default.
- **From Settings too:** *Home Settings → Maintenance* has *Memory: see it and free it*, *Free memory now*, *Free it by itself with the
  screensaver* and the LG apps option.

### FreeTV 2.3: close what you do not use

- **Memory sheet.** The RAM line under the top buttons is now a stop of the top row: press ▶ past the three round buttons and **OK**
  (or the quick panel's *Memory* tile, or a colour button). It shows the TV's memory in use with a bar, the swap, and **the apps that are
  open**, with the MB each holds when it can tell (Netflix, Amazon…). **Free memory now** closes every app you have not marked *Keep*
  (YouTube AdFree is kept by default); **OK** on an app closes just that one; **◀ ▶** switches an app between *Keep* and *Close*;
  **Free it by itself with the screensaver** does it when the screensaver comes up. FreeTV never closes itself or LG's own apps.
  It uses LG's remote-control API: **the TV asks once** ("allow FreeTV to close apps?"), and the answer is kept.

### FreeTV 2.2: lighter, and it updates itself

- **Lighter and smoother.** The home no longer repaints big shadows on every frame, the permanent blurs (round buttons, drawer, toast) are
  only used in *Pretty*, and the background follows the focus after a short pause. *Home Settings → Look → Smoothness*: **Automatic** (the
  default: it times the first moves and, if they run under 32 frames a second, turns the smooth mode on by itself and says so), **Smooth**
  (no glass, flat shadows), **Balanced** (blur only on the panels) or **Pretty** (everything).
- **RAM line.** Under the top buttons: the TV's memory in use (`RAM 1416 / 1837 MB`, amber over 80 %, red over 90 %) and FreeTV's own
  (`FreeTV 41 MB`). *Home Settings → Widgets → RAM in use* switches it off. (Netflix, Amazon and other apps keep memory while they sit in the
  background: that is where most of a 2 GB TV's RAM goes.)
- **The screensaver is solid.** It comes up opaque and instantly, in and out; only its photos fade, inside it. The night dimming no longer
  makes it see-through.
- **FreeTV updates itself from your repository** (LG). *Home Settings → Maintenance → FreeTV updates*: **Tell me** (default: it says so and
  waits for your yes), **Automatic** (installs by itself, but only while FreeTV is on screen with a screensaver up, never over another app) or
  **Never**. *FreeTV on GitHub* shows the state and installs on OK. The TV's own store service downloads the release's package, checks its
  **SHA-256** against the release's `SHA256SUMS` and installs it over FreeTV; FreeTV opens again by itself. Your settings, **TMDB key and city
  stay** (the package of a release carries none: they live on the TV). Which repository a TV follows: `state/update-repo.txt` in the store
  service's folder (`owner/name`, default `PharmaJava/FreeTV`), so a fork's TVs can follow the fork.
  To publish a version: change it in `home/appinfo.json` (and `tizen/config.xml`, `tools/make_splash.py`, `CHANGELOG.md`) and push to `main`: GitHub builds the package and makes the release (`.github/workflows/release.yml`). By hand: `bash tools/make_release.sh --publish`.
- **The Store** keeps the catalogue on the TV (it opens at once and works offline, saying how old the copy is), waits longer and tries three
  times, and when it cannot connect it says **why** and offers **Try again**.

### FreeTV 2.1: everything your way

The weather in full, markets with charts and price alerts, a page of widgets, the remote's buttons as shortcuts, a Store you can
search and filter, profiles, your own tabs, routines and much more. Nothing from before was removed.

<table><tr><td width="33%"><img src="docs/screens/tiempo.jpg" alt="The weather: hours, six days, UV, air, rain in the next hour"><br><sub>The weather: hours, six days, UV, air, rain in the next hour</sub></td><td width="33%"><img src="docs/screens/mercados.jpg" alt="Markets: your quotes with their last 24 hours; OK opens the chart"><br><sub>Markets: your quotes with their last 24 hours; OK opens the chart</sub></td><td width="33%"><img src="docs/screens/mis-widgets.jpg" alt="My widgets: calendar with holidays, countdowns, notes, football, currencies, news"><br><sub>My widgets: calendar with holidays, countdowns, notes, football, currencies, news</sub></td></tr><tr><td width="33%"><img src="docs/screens/tienda-filtros.jpg" alt="The Store: search, filters, order, new apps, my list"><br><sub>The Store: search, filters, order, new apps, my list</sub></td><td width="33%"><img src="docs/screens/perfiles.jpg" alt="Profiles: Family, Kids, Guest, each with its own look and an optional PIN"><br><sub>Profiles: Family, Kids, Guest, each with its own look and an optional PIN</sub></td><td width="33%"><img src="docs/screens/pestanas.jpg" alt="Tabs: show, hide, reorder and rename"><br><sub>Tabs: show, hide, reorder and rename</sub></td></tr></table>

- **The remote:** with FreeTV on screen, **1-9** open the shelf's apps and **0** All Apps; the **red, green, yellow and blue** buttons do what
  you choose (quick panel, search, weather, markets, my widgets, screensaver, Store, switch profile, TV Settings…). *Home Settings → Remote*.
- **Weather in full** (yellow button, the quick panel or *Widgets → Full forecast*): the next 12 hours with the chance of rain, six days with
  their range, feels-like, humidity, wind, UV index, **air quality** and **rain in the next hour** (Open-Meteo, no key).
- **Markets:** add your own quotes (stocks, indexes, funds, gold, currencies, coins: AAPL, SAN.MC, ^IBEX, EURUSD=X, ADA…), each with its
  **24-hour line**; OK opens a **chart** (1 day, 5 days, 1 month, 1 year) and **price alerts** ("tell me if it goes above / falls below").
  Any of them can go on the top row too. Information only, not investment advice.
- **My widgets:** a **calendar** with your country's public holidays, **countdowns** (Christmas, holidays, birthdays), **notes and reminders**
  at a time of day, your **football team's** next and last match (TheSportsDB), **currencies**, and **news** headlines from an RSS feed you
  choose (Google News, El País, RTVE, BBC… or any address; on LG the TV's own store service reads it).
- **Store:** **search**, **filters** (featured, new, games, media, tools, no root, installed, my list), **order**, a **New** mark on apps that
  arrived since your last visit, **my list** to keep apps for later, the app's **size and whether it fits**, **what changed** in its last version,
  **Uninstall** from its page, and **extra repositories** you add yourself (*Home Settings → Apps*). *TV health* tells you when there are new apps.
- **Look:** ready-made styles (**pure black OLED**, clear glass, warm night, minimal), **dark by schedule** (from-until), **text size**, **glass
  strength**, **corners**, **app names** under the shelf's icons, **smaller cards** (more per row), **your own background picture**, and the
  region of the landscapes (Andalucía, Spain, Lithuania).
- **Tabs:** show, hide, reorder and rename them (*Home Settings → Home → Tabs*, or hold OK on a tab).
- **Profiles:** **Family, Kids and Guest**, each with its own shelf, tabs and look, and a PIN if you want one.
- **Shortcuts:** name your **HDMI inputs** (PlayStation, Xbox, Switch, Chromecast…) and put them **on the shelf**; hold OK on any app to put it
  on the shelf or **in the quick panel**; a YouTube channel can go on the shelf; the last apps you opened show in the drawer.
- **Screensaver:** **picture of the day** (Wikimedia), **astronomy** (NASA), **your photos** (an Immich shared album) or a **big clock** that moves
  a little every minute; the weather on it; dimmer at night; and the **screen off** after 10, 30 or 60 minutes (OLED; the sound stays).
- **Routines:** at a time of day, every day: calm mode on or off, the sleep timer, a theme, the screensaver, a profile.
- **Kids:** a **daily time limit** in kids mode (a grown-up carries on with the PIN).
- **Time of use** per app, today and this week, counted only on the TV.
- **Copies of your settings:** save and restore them on the TV, or take them to the computer or another TV with
  `node tools/settings_backup.js <IP> export > my-settings.json` (and `import`).
- **The quick panel** has new tiles: weather, markets, my widgets, profile, time of use, routines, and the apps you put there.

### FreeTV 2.0: make it yours

Many more settings, new widgets, a Store that tells you what each app is, a quick panel you fill yourself, and proper icons for Live TV and the Store. The TV shows **FreeTV v2.0.0** while it starts. Nothing from before was removed. All changes: [CHANGELOG.md](CHANGELOG.md).

<table><tr><td width="50%"><img src="docs/screens/tienda-comunidad.jpg" alt="The Store: each app with its icon and one line about it"><br><sub>The Store: each app with its icon and one line about it</sub></td><td width="50%"><img src="docs/screens/saludo.jpg" alt="A greeting with your name, the date by the clock, compact icons"><br><sub>A greeting with your name, the date by the clock, compact icons</sub></td></tr><tr><td width="50%"><img src="docs/screens/aspecto.jpg" alt="Look: 7 accent colours, background, title, your name, icon size, animations"><br><sub>Look: 7 accent colours, background, title, your name, icon size, animations</sub></td><td width="50%"><img src="docs/screens/widgets.jpg" alt="Widgets: clock on or off, 24 h or 12 h, the date beside it"><br><sub>Widgets: clock on or off, 24 h or 12 h, the date beside it</sub></td></tr></table>

### New: frosted glass and menus by section

Menus are now frosted glass over your home screen, with settings in sections and a **quick panel** (open it from the drawer).

<p align="center"><img src="docs/gifs/panel-rapido.gif" width="32%" alt="Quick panel: search, calm mode, sleep timer, kids mode, TV health, settings"> <img src="docs/gifs/ajustes.gif" width="32%" alt="Settings in sections, with the accent colour changing live"> <img src="docs/gifs/salud.gif" width="32%" alt="TV health: Developer Mode, updates, free space, privacy, store and FreeTV version"></p>

<table><tr><td width="50%"><img src="docs/screens/panel-rapido.jpg" alt="Quick panel: search, calm mode, sleep timer, kids mode, TV health, settings"><br><sub>Quick panel: search, calm mode, sleep timer, kids mode, TV health, settings</sub></td><td width="50%"><img src="docs/screens/salud-tele.jpg" alt="TV health at a glance (green is fine, amber deserves a look)"><br><sub>TV health at a glance (green is fine, amber deserves a look)</sub></td></tr><tr><td width="50%"><img src="docs/screens/ajustes-secciones.jpg" alt="Home Settings, in sections"><br><sub>Home Settings, in sections</sub></td><td width="50%"><img src="docs/screens/aspecto.jpg" alt="Look: theme, frosted glass, accent colour, background, calm mode"><br><sub>Look: theme, frosted glass, accent colour, background, calm mode</sub></td></tr></table>

LG's home screen is full of ads. FreeTV sets it aside (it does not delete it) and puts its own: your apps as real square
icons, recommendations only from the services you have an account in, your city's weather and the market quotes you care
about. No rooting: it installs like any app through LG's **Developer Mode**, and **everything can be undone**.

## What it does

- **Home tabs:** **Custom** (the first), **Continue watching**, Explore, Movies and Shows.
  - **Custom:** shortcuts with a cover picture to children's YouTube channels (Bluey, Sofia the First, Minnie's Bow-Toons and Ms Rachel,
    always in English), opened in **YouTube AdFree** (install it from the Store) **in its TV screen**, not the website. *Bluey* and
    *Ms Rachel* take turns among videos seen playing on a TV, since YouTube AdFree refuses some ("this video is not available"); other channels
    open one about a week old (no live streams, Shorts or premieres), or the ones you choose: `Name|UC…|VIDEOID,VIDEOID`.
    **Add a channel from the TV, no computer:** press **+**, type the name (or @name) with the TV's keyboard and press Enter; the TV
    looks it up on YouTube and you pick the channel with the remote. **Hold OK** (or the Magic Remote's wheel, with the pointer on
    screen) on a channel to *Open*, *Move left/right* or *Remove*
    it (a short OK opens it). They can also be added from the computer: in `config.properties`, `kids_channels=Cocomelon|@Cocomelon`,
    then `bash install.sh <IP>`.
  - **Continue watching:** what you opened last from FreeTV (apps and channels), with the time. **Hold OK** to *Remove* one. The TV
    does not tell an app what another app played, so it cannot show the exact point of a series.
- **Real app icons.** The icons your TV provides, square and edge to edge, no frames. **Live TV** is one more icon on the
  shelf (by default where Apple TV would be).
- **Arrange your apps.** On the shelf, hold **OK** on an icon: it lifts; move it with ◀ ▶ and drop it with **OK**. The
  order is saved. The shelf holds 12; everything else is under *All Apps*.
- **Suggestions only from your accounts.** Trending films and series from TMDB, only from the services you switch on in
  *Home Settings → Suggestions* (no Disney+ or Apple TV picks if you have no account there). There you also choose whether
  to include animation and anime, and how many suggestions to show (6, 9, 12 or 18).
- **Real exploring.** The suggestions row slides right with ▶, and **every card says what it is and where to watch it**
  ("Series · Netflix", "Movie · Prime Video"). The first, wider one adds genre and length.
- **Markets in dollars:** Bitcoin, Ethereum, Solana and **XRP (Ripple)** (Binance), and iShares **S&P 500** and **NASDAQ 100**
  (CSPX and CNDX, in dollars). Each one can be switched off. Information only, not investment advice.
- **A clock** at the top right, left of the round buttons (14:34), always on time to the minute. *Home Settings → Widgets*: on or off,
  24 h, 12 h or automatic, and the date beside it. *Home Settings → Home*: when the screensaver starts (1 to 30 minutes, or never) and
  whether it shows its clock.
- **Proper icons for Live TV and the Store** on the shelf, drawn by `tools/make_tiles.py` like the rest of the apps' icons.
- **Weather** for your city, with sunrise and sunset; the screen goes dark at night.
- **An app store, on the TV itself.** Every app in the list has **its icon and one line about it** (in your language for the ones
  people look for most), so you can tell whether you want it before opening it. The **Store** icon on the shelf (and *Home Settings → Community apps*) opens the
  [webOS Homebrew](https://repo.webosbrew.org) catalogue: ad-free YouTube, Kodi, Jellyfin, Moonlight, native Plex, RetroArch…
  Press OK on an app for its page and, if it **needs no root**, an **Install on this TV** button: the TV downloads the package,
  checks its SHA-256 hash and installs it, no computer (if you turn that on while installing FreeTV). Anything that needs root
  is **not installed**. See [Community apps](#community-apps-ad-free-youtube-kodi-jellyfin).
- **App updates.** The TV knows which version of each installed app you have, and the catalogue says the latest. The Store lists your
  installed apps first, each with **✓ its version · up to date** (or the new version), and shows the free space on the TV. An app
  with a newer version is marked ("update 1.2.3"), its page says *Update available (v1.2 → v1.3)* and an **Update** button installs it
  over the old one with the same checks (no root, https, SHA-256 hash); the app and its settings are kept. **Update all (N)** at the
  top of the list brings them all up to date, one after the other. Apps that ask for a confirmation because of their warning (Open
  Service Menu, Auto Dev Token Refresh, Homebrew Channel) are left out of "Update all": update them one by one, confirming.
  **Automatic (optional):** *Home Settings → Update apps by itself*, **off by default**. If you turn it on (that is your permission),
  once a day the TV looks and updates the apps you already installed. It only works if you said yes to "install apps from the TV
  itself" when installing FreeTV.
- **Its own screensaver.** After two idle minutes, full-screen photos with the clock: landscapes of Seville, Andalusia, Spain
  and Lithuania (Wikimedia Commons, free licences only, author and licence on screen), the picks' photos, or both. Chosen in
  *Home Settings → Screensaver*. No root needed. **It stays above LG's own screensaver** (the clock one): as soon as LG announces
  its screensaver, FreeTV says no before the clock shows and puts its own up (also when LG's would have started first). For that the TV asks **once** for permission
  (power state and screen), a few seconds after FreeTV opens: **accept it**, or LG's clock will cover FreeTV's photos. A prompt nobody
  answered is asked again ten minutes later; a "no" is asked again after three days.
- **FreeTV on the start screen.** While FreeTV starts (when you turn the TV on, for example), the TV shows FreeTV's name, logo and
  version (`home/splash.png`, drawn by `tools/make_splash.py`), no longer "Free My TV".
- **A real Home button.** Press **Home** in any app and you come back to FreeTV, not LG's home. Leaving an app with
  **Back** brings you here too: the helper waits a bit over a second for LG to settle, then opens FreeTV once, with no
  back and forth. When the TV turns on, the helper opens FreeTV (on some TVs LG's home shows for a couple of
  seconds first).
- **Developer Mode stays on by itself.** LG's Developer Mode session lasts 1000 hours (~41 days). *Home Settings → Developer Mode: time
  left* shows what is left (and has **Renew now**), and *Renew Developer Mode by itself* (on by default) asks LG for 1000 more hours
  when less than 14 days are left, the same request as the **EXTEND** button of LG's Developer Mode app. **Confirmed on a real TV:**
  879 h left → 999 h 59 min after the request. It runs from the TV itself (through the store's Developer Mode shell: needs the store
  permission asked at the end of `install.sh`); your session token never leaves the TV and is never logged. A TV that stays off for the
  whole 41 days cannot renew. The old *Developer Mode renewal* (beta) panel from the helper is still there.
- **Your settings survive a reinstall.** Reinstalling FreeTV used to empty its settings (language, shelf, channels, hidden apps…). A
  copy is kept in the store service's folder (which a reinstall keeps) and comes back by itself on the first start after a reinstall.
- **Start tab.** *Home Settings → Start tab* (or hold OK on a tab) picks the tab FreeTV opens on, or "the last used".
- **Hide LG's clutter.** *Hold OK on an app in All Apps → Hide from here* (sports alerts, art gallery, home panel and LG Channels start
  hidden; *Hidden apps* in Home Settings brings them back). They stay installed: LG's system apps cannot be removed without root.
- **LG privacy check.** *Home Settings → LG privacy* reads the TV's own state and tells you if LG's ACR (it listens to what you watch and
  sends fingerprints to an advertiser) is on, with the menu path to turn it off. **FreeTV does not remove LG's trackers (it cannot
  without root)**; see [docs/PRIVACIDAD.md](docs/PRIVACIDAD.md) for what we measured and what to turn off.
- **Frosted glass, minimal.** Every menu, dialog and panel is frosted glass over your home screen (blur and saturation, the way a
  phone does it), with one accent colour for focus. *Home Settings → Look*: theme, frosted glass (automatic uses it only where the TV's
  browser can do it; older TVs get a plain dark panel), **accent colour** (mint, blue, violet, rose, orange, amber, sky), **background** (the
  focused cover, landscapes or plain), **title** ("For You", or a greeting for the time of day with **your name**), **icon size** (normal or
  compact), **animations** (normal or reduced) and **calm mode** (hides the market quotes and the clock).
- **Settings in sections.** Home, Look, Widgets, Apps, Quick panel, Privacy and kids, Maintenance, each with its icon, instead of one long
  list. The version (FreeTV v2.0.0) is at the bottom.
- **Quick panel.** From the drawer: **search** (apps, your channels, the Store and YouTube, with the TV's keyboard), **calm mode**,
  **sleep timer** (off, 15, 30, 60, 90 minutes; it warns you 30 seconds before and any key cancels it), **kids mode**, **TV health**,
  **theme**, **screensaver now** and settings; and, if you want them, **accent colour**, **All Apps**, the **Store**, **TV Settings** and
  **Reload FreeTV**. *Home Settings → Quick panel* switches each tile on or off (up to 12, in four columns).
- **Kids mode.** One switch and FreeTV shows only the kids' channels, hides the settings and the drawer and ignores the long presses.
  You pick a 4-digit PIN with the remote; the PIN gets you out. Back and Home cannot.
- **TV health.** One card: Developer Mode days left, updates waiting, free space, whether LG's ACR is listening, whether the store
  works, and whether there is a newer FreeTV. Green is fine; amber deserves a look; OK opens the section.
- **First start guide (LG).** A fresh install asks which tab to open on and explains the privacy note, once.
- **A notice when FreeTV has a new version** (from its GitHub releases). It does not install by itself.
- **Emergency exit:** hold **Home** for 2 seconds and you are back on LG's home; FreeTV stops intercepting the button. **Only for a while:**
  the Home button and FreeTV at start-up come back by themselves the next time you turn the TV on, or as soon as you open FreeTV
  (*Home Settings → Home → Turn it back on when FreeTV opens*, on by default). *Home button and start-up in FreeTV* there says whether it
  is on, and OK turns it back on. (Before, an accidental long press left them off for good.)

## What you need

- An **LG TV with webOS** (tested on an LG OLED).
- A **free LG developer account** (webostv.developer.lge.com) made **with email and password** (if you sign in with Apple
  or Google the TV cannot log in: use "forgot password" to set one).
- A **computer** on the same Wi-Fi as the TV, with **Linux, macOS or Windows with WSL**, and `git`, `python3` (3.9+) and
  `node` (20+) with `npm`. Git Bash on Windows also works: run `bash -l install.sh <IP>` (the `-l` finds `python3`), from a
  folder **outside OneDrive** (OneDrive locks the folders the build makes; `install.sh` stops if it is inside one).
- Optional: a **free TMDB key** (themoviedb.org → Settings → API) for the picks (and the picks' photos in the screensaver). You can also type it on the TV later.
  It is yours and secret. The landscape screensaver and the store do not need it.

## Install, step by step

**1. On the TV (you do it).** LG Content Store → install **Developer Mode** → open it, sign in → **Dev Mode Status ON**
(the TV restarts) → open it again → **Key Server ON**. It shows the TV's **IP** and a **passphrase**. *The passphrase
changes every time you restart the Key Server and is private: never paste it in a chat.*

**2. On the computer.** Windows only: `wsl --install -d Ubuntu`, reboot, open *Ubuntu* and work there, in your home folder
(not in `/mnt/c`). Then:

```bash
sudo apt update && sudo apt install -y git python3 python3-venv python3-pip curl xz-utils   # macOS: brew install git python node
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
```

Reopen the terminal and `nvm install 22` (skip this if `node --version` already says 20 or more).

**3. Get FreeTV and set your data.**

```bash
git clone https://github.com/PharmaJava/FreeTV.git
cd FreeTV
cp config.example.properties config.properties
nano config.properties
```

Set your city (`city`, `latitude`, `longitude`) and `tmdb_region` (your country). Paste your TMDB key yourself in
`tmdb_key=` if you have one. In `hide_services=` list the services where you have **no** account (e.g. `disney`). This file
stays on your computer (it is in `.gitignore`).

**4. Install.**

```bash
bash install.sh 192.168.1.140
```

(with **your** TV's IP). It builds the home screen, downloads the Home button helper, patches it and installs it. It asks
for the **passphrase** (you type it) and the TV shows a **pairing prompt** you accept with the remote.

Then it turns on the **Store** and installs **Stremio Claude**, always, with no question: the TV keeps this TV's Developer Mode key
in a folder only the store service reads, so the Store can install and update apps by itself (without it, it could never install
one). You can take the key back any time: `node tools/provision_store.js <IP> --forget`.

## Using it, updating, uninstalling

| You want to… | Do this |
|---|---|
| Go to FreeTV | **Home** button (or turn the TV on) |
| Open a channel for the children | **Custom** tab (the first) → **OK** on its cover |
| Add a YouTube channel | **Custom** → **+** → type the name with the TV keyboard → Enter → pick the channel |
| Move or remove a channel | **Custom** → **hold OK** on it |
| Remove something from Continue watching | **Continue watching** → **hold OK** on it → *Remove* |
| Uninstall an app | *All Apps* → **hold OK** on it → *Uninstall* → confirm (a short OK opens it). Only apps installed through Developer Mode (the Store's); LG's own must be deleted on LG's home |
| Move an icon on the shelf | Hold **OK** on it, ◀ ▶ to move, **OK** to drop |
| Choose the shelf apps | *Home Settings → Shelf* |
| Choose which services to suggest from, animation, how many | *Home Settings → Suggestions* |
| Install a community app | **Store** icon on the shelf → pick the app → **OK** → *Install on this TV* → confirm |
| Update apps | **Store** → **Update all (N)** (at the top), or an app marked "update" → *Update on this TV* |
| Update apps by themselves | *Home Settings → Update apps by itself* (off by default) |
| Change the screensaver | *Home Settings → Screensaver* (landscapes, picks or both) |
| Go back to LG's home | Hold **Home** for 2 seconds |
| Turn the Home button back on | *Home Settings → Turn the Home button back on* |

**Developer Mode expires after about 40 days**: press **EXTEND** in the *Developer Mode* app now and then, or run
`bash install.sh <IP>` again. To change settings, edit `config.properties` and run `bash install.sh <IP>` again. To update
FreeTV: `git pull`, then the same.

Uninstall (from the `FreeTV` folder):

```bash
cd work/helper
export PATH="$PWD/build/tools/node_modules/.bin:$PATH"
ares-install -d clean-your-tv-192-168-1-140 -r com.gathin.tvhome
ares-install -d clean-your-tv-192-168-1-140 -r com.local.nativehome
```

## What it installs, and what it doesn't

Three things in the Developer Mode apps area: the **FreeTV** screen with its services (renewal and the **store**), and **Home
Helper**, which listens for the Home button. Only if you say yes to the question at the end: this TV's **Developer Mode key**, in
the store service's folder; it allows what your computer does (install and remove Developer Mode apps), nothing more, and
`--forget` takes it away. It does **not** root the TV, change firmware, touch picture, sound or network, or delete anything of
LG's. Your TV talks to TMDB, Open-Meteo, Binance, Yahoo Finance, Wikimedia Commons (screensaver) and, if you use the store,
`repo.webosbrew.org` and each package's address; only if you switch them on, TVmaze, ratingposterdb.com, Watchmode and Trakt; nothing goes to any FreeTV server (there is none).

## No coding assistant? Use any AI

[docs/GUIA-IA.md](docs/GUIA-IA.md) has a text to paste into ChatGPT, Gemini, Claude, Copilot… that guides you step by
step. You press the remote and type your passphrase; the AI never needs it.

## Your TMDB key and GitHub

Your `config.properties` (with your TMDB key) is **never** uploaded: it is in `.gitignore`. The repository also has a check that
**blocks a commit** that would publish a key or a private file. If you plan to change FreeTV and push, turn it on once:
`git config core.hooksPath .githooks`. Check the whole history any time with `python3 tools/check_secrets.py --all`.

## Community apps (ad-free YouTube, Kodi, Jellyfin…)

The **Store** icon on the shelf (or *Home Settings → Community apps*) shows the webOS Homebrew catalogue and installs **the apps
that don't need root** (36 of 56): ad-free YouTube, Kodi, Jellyfin, Moonlight, native Plex, RetroArch, IPTV… Three ways to
install, all with the SHA-256 hash checked and your confirmation:

1. **From the TV itself, no computer** (if you said yes to the question at the end of `install.sh`): the **Install on this TV** button.
2. **Through the computer:** keep `python3 tools/community.py serve <IP>` running and use the same button on the TV.
3. **From the terminal:** `python3 tools/community.py install <id> <IP>`.

Anything that needs root is **not installed**: FreeTV does not root TVs. Some apps carry a warning you must accept on purpose
(ad-free YouTube requires deleting the official YouTube first, which can only be done on the TV). There is also one **unofficial**
extra (RezkaTV, by a third party) behind its own confirmation. The catalogue and the apps are made by other people: read before
installing. Details in [docs/COMUNIDAD.md](docs/COMUNIDAD.md) (Spanish).

## With root (Homebrew Channel)

FreeTV never roots a TV. If yours already is (rootmy.tv, Homebrew Channel), FreeTV asks Homebrew Channel at start and, when it answers
`root: true`, does through it what it otherwise does through Developer Mode. Everything else stays as on any LG.

- **First, shut the doors.** A freshly rooted TV has a root telnet with no password and an SSH whose root password is `alpine`: anyone
  on your network can take it. `bash tools/root_secure.sh <TV IP>` makes a key on your computer (`~/.ssh/freetv_root_<IP>`), puts it on the
  TV, checks it works and only then locks the factory password and turns telnet off. *Home Settings → Root → The TV's security* shows it.
- **Installing and updating:** with that key, `bash install.sh <TV IP>` installs as root (`tools/root_install.sh`): no Developer Mode, no
  passphrase, no helper. `FREETV_ROOT=0` installs the usual way.
- **Home button:** installed the usual way, the Home helper keeps doing it (with root its Developer Mode never expires). Installed as root,
  *Root → Home button → FreeTV* adds a small startup script (`/var/lib/webosbrew/init.d/60-freetv-home`) that opens
  FreeTV when LG's home comes up and at power-on. Home twice in a row leaves LG's home; the same row turns it off.
- **Privacy:** *Root → Privacy with root* lists the LG domains blocked, what Life's Good Without Spying has on, and the LG clean-up script
  (`50-debloat`) if you have one, with a button to turn it off or on from the next power-on.
- **Remote buttons:** *Root → Button Netflix / Prime Video / Disney+ / Rakuten TV* makes that button open Stremio Claude, FreeTV or
  YouTube instead (a startup script, `61-freetv-keys`, sees the app opened by its button and opens yours). Opened from the app list,
  those apps open as always; *As always* gives the button back.
- **Memory:** "Free now" closes apps as root (no question on screen) and drops the kernel's cache.
- **Backups:** *Root → TV backup* keeps the newest three on the TV (`/media/developer/freetv-backups`): the TV's preferences, the startup
  scripts, FreeTV's data (never its key), LG's settings database and the list of apps. `bash tools/root_backup.sh <TV IP> pull` copies them to
  `backups/` on your computer; `restore <file>` puts back the preferences, scripts and FreeTV's data (not LG's database) and restarts the TV.
- **LG updates** would take root away: keep *Block system updates* on in Homebrew Channel (the *Root* section tells you if it is off).

## Other TVs

| TV | What there is | Status |
|---|---|---|
| **LG (webOS)** | Full FreeTV (this guide) | **Tested** on an LG OLED |
| **Samsung (2017+)** | The same screen, packaged in `tizen/`, with **Stremio Claude's web version** (your account and addons, direct links, and torrents through a TizenBrew module or a Stremio server on your network), YouTube AdFree, Twitch AdFree and community apps through TizenBrew: [guide](docs/SAMSUNG.md) (in Spanish) | **Experimental**: not tested by us on a Samsung |
| **Android TV / Google TV** | Free My TV's Android app in `android/`: [guide](docs/ANDROID-TV.md) | Included unchanged; not built or tested here; no FreeTV extras |
| Samsung up to 2016, Fire TV, Roku… | Nothing | [Alternative: a Google TV streamer on HDMI](docs/OTRAS-TELES.md) |

Got one of these? Tell us how it went in an [Issue](https://github.com/PharmaJava/FreeTV/issues).

**Which look and menus reach which TV.** Frosted glass, sections, quick panel, search, kids mode, calm mode and accent colours live in the shared `home/` code, so the Samsung package gets them too (it builds and packs; we have not run it on a
Samsung). The sleep timer, TV health, the first start guide and everything that talks to LG's TV (Developer Mode, the Store, the privacy check, saved settings)
are LG only. The Android TV app is Free My TV's native one and has none of this yet: it needs the Android SDK to build, which we do not
have here, and we will not edit it blind.

## Tested, and limits

Tested on **one LG OLED** (webOS with Node 8.12 and Chrome 79; Samsung and Android TV: see the table above): Home button, return after **Back**, reordering, quotes,
picks and the **store** (the TV's service opens its session, installs a package with its hash checked and refuses the dangerous
cases: root, wrong hash, an id outside the catalogue, an unconfirmed warning…). The `serve` variant (through the computer) was
tested with simulated tools, not on a TV. Kodi did not fit for lack of free space on the TV. Cold boot depends on your TV and firmware. Other LG models may differ. **Samsung is experimental (not tried by us on a TV) and other brands are not supported here.** The Developer Mode renewal from the TV (see above) was confirmed on one TV; the helper's own beta panel is not.

## Credits

Built from [Free My TV](https://freemytv.io) (the home screen) and
[Razdva122/clean-your-tv-lg-webos](https://github.com/Razdva122/clean-your-tv-lg-webos) (Home button helper and renewal),
both MIT. See [NOTICE.md](NOTICE.md). This product uses the TMDB API but is not endorsed or certified by TMDB. FreeTV is not
affiliated with LG.

---

# FreeTV en español

**Una pantalla de inicio limpia, sin anuncios, para tu tele, y un botón Home que te lleva siempre a ella.**

**LG (webOS): probado** · Samsung (Tizen 2017+): experimental · Android TV y Google TV: app de Free My TV incluida · [qué hay para cada tele](docs/OTRAS-TELES.md)

[English version ↑](#freetv) · [Guía para hacerlo con cualquier IA](docs/GUIA-IA.md) · [Problemas y soluciones](docs/PROBLEMAS.md)

![FreeTV en una LG OLED](docs/screenshot.png)

<table><tr><td width="33%"><img src="docs/screens/ajustes.jpg" alt="Ajustes de inicio: idioma, tema, pestaña de inicio…"><br><sub>Ajustes de inicio: idioma, tema, pestaña de inicio…</sub></td><td width="33%"><img src="docs/screens/tienda-instaladas.jpg" alt="La Tienda enseña lo que tienes instalado, con su versión"><br><sub>La Tienda enseña lo que tienes instalado, con su versión</sub></td><td width="33%"><img src="docs/screens/tienda-actualizaciones.jpg" alt="Las apps con versión nueva salen marcadas; Actualizar todo"><br><sub>Las apps con versión nueva salen marcadas; Actualizar todo</sub></td></tr><tr><td width="33%"><img src="docs/screens/modo-desarrollador.jpg" alt="Modo Desarrollador: tiempo restante y renovación automática"><br><sub>Modo Desarrollador: tiempo restante y renovación automática</sub></td><td width="33%"><img src="docs/screens/privacidad-lg.jpg" alt="Privacidad de LG: ¿la tele escucha? (ACR)"><br><sub>Privacidad de LG: ¿la tele escucha? (ACR)</sub></td><td width="33%"><img src="docs/screens/menu-mantener-ok.jpg" alt="Mantén OK sobre un canal: abrir, mover, quitar"><br><sub>Mantén OK sobre un canal: abrir, mover, quitar</sub></td></tr></table>

### FreeTV 2.22: sugerencias de cine y series solo con la tele

- **Las sugerencias y tu ciudad se ponen en la propia tele** (o desde el móvil): escribe una clave gratuita de TMDB en *Ajustes de inicio → Inicio →
  Sugerencias*, o activa las series sin ninguna clave. Sin ordenador ni ficheros que editar.
- **Carteles, con las notas de IMDb y Rotten Tomatoes si las quieres**, sugerencias solo para niños, tu lista de Trakt primero, y OK en el
  salvapantallas abre el título que se ve.
- Elige qué entradas salen y en qué orden, atenúa la pantalla de noche, un marco grueso fácil de seguir desde el sofá y, en LG, al cerrar una app
  puedes volver a FreeTV.
- **Android TV:** Continuar viendo de Netflix, Prime Video y las demás apps de la tele, más mandos, encendido directo en FreeTV y copias de seguridad.
- Trae a FreeTV lo que había añadido [Free My TV](https://github.com/simbasjungles/free-my-tv) 2.1, el proyecto del que nació. [Todos los cambios](CHANGELOG.md).

### FreeTV 2.21.4: la Tienda vuelve a actualizar

- FreeTV se actualiza aunque GitHub ya haya contestado demasiadas preguntas desde tu casa esa hora (2.21.5).
- La Tienda instala y actualiza en las LG más antiguas (su lista de certificados vieja; este arreglo, el 2.21.3, ahora sí llega a las
  teles), y en una tele con root cuyo Homebrew Channel perdió el root al actualizarse dice que reinicies la tele (desenchufada 30 s) en
  vez de dar un error.

### FreeTV 2.21.1: los botones de apps del mando, a tu gusto (root)

- En una LG rooteada, *Ajustes de inicio → Root* puede hacer que el botón de Netflix, Prime Video, Disney+ o Rakuten TV abra Stremio
  Claude, FreeTV o YouTube. Desde la lista de apps se siguen abriendo como siempre.

### FreeTV 2.21: con root, más

- **En una LG rooteada con Homebrew Channel** (rootmy.tv), FreeTV lo nota solo y usa root en vez del Modo Desarrollador: la Tienda instala,
  el Modo Desarrollador no caduca y no hay nada que renovar, y una sección nueva *Root* en Ajustes de inicio enseña la seguridad de la tele
  (telnet, SSH, su contraseña de fábrica), si las actualizaciones de LG están bloqueadas, el bloqueo de privacidad (Life's Good Without
  Spying, el script de limpieza de LG) y las copias de seguridad de la tele. «Liberar ahora» en Memoria cierra apps sin que la tele pregunte.
  En una tele sin root no cambia nada.
- Desde el ordenador: `tools/root_secure.sh` cierra las puertas abiertas de la tele rooteada (consola root solo con clave),
  `tools/root_backup.sh` copia sus copias de seguridad y repone una, e `install.sh` instala como root (sin Modo Desarrollador ni frase de
  paso) cuando encuentra esa clave. [Con root](#con-root-homebrew-channel).

### FreeTV 2.20: Stremio Claude viene con FreeTV

- **Instalar FreeTV en una LG ahora instala también Stremio Claude** (nuestro Stremio corregido, github.com/PharmaJava/webos): `install.sh`
  pone su última versión en la tele justo después de FreeTV, comprobada con su SHA-256. Si ese paso no
  pudo hacerse, un FreeTV recién instalado lo instala él solo una vez, con la tienda de la propia tele. Un FreeTV que ya estaba en la tele
  nunca lo vuelve a instalar (quien lo quitó lo tiene quitado). En Samsung ya venía dentro de FreeTV; en Android TV su icono está en la
  estantería y lo instala.
- Medido en una LG OLED B1: el inicio de FreeTV usa 9,5 MB de memoria de JavaScript, 250 elementos y nueve imágenes pequeñas, y está listo en
  0,9 s; su vigilante de pantalla ocupa 15 MB mientras hay otra app delante.

### FreeTV 2.19: las apps de webOS con más estrellas en la Tienda, y una Tienda más rápida

- **Más apps en la Tienda, solas:** cada día FreeTV busca en GitHub las apps de webOS con más estrellas (Nuvio, CouchSubs,
  Crunchyroll, Torsher, OMP, APL TV, Magic4PC, Luma Player…), descarga cada una una vez, lee su nombre, versión e icono reales del
  paquete y fija su SHA-256 (`tools/webos_catalog.py`, `webos/catalog.json`). Las apps nuevas y las versiones nuevas llegan a la
  Tienda sin actualizar FreeTV. Se dejan fuera las que ya están en webOS Homebrew, las que necesitan root y otras pantallas de
  inicio. Son apps de terceros: la tele te pide el «sí» de app no oficial antes de instalar, y cada tarjeta muestra sus estrellas.
- **Una Tienda más rápida:** la tele pregunta a todas sus fuentes a la vez (tres como mucho) en lugar de una tras otra, y guarda la
  lista cinco minutos: abrir la Tienda, buscar actualizaciones e instalar ya no esperan otra vez a cada fuente.

### FreeTV 2.18: deportes en directo, y más estable

- **Deportes en directo** (panel rápido → *Deportes en directo*, o *Mis widgets*): los partidos de hoy de las competiciones que sigues (LaLiga, Champions
  League, Premier League, Serie A, Bundesliga, Ligue 1, Liga Portugal, Brasileirão, MLS, NBA, NFL…), con el marcador y el minuto mientras se juegan.
  Activa **Avisar de los goles en el inicio** y cada gol sale en el inicio de FreeTV mientras estás en él (nunca encima de una app o de una película).
  Con los marcadores públicos de ESPN: sin clave ni registro. Solo pregunta mientras la hoja está abierta o los avisos están activados.
- **Más estable:** el servicio de la tienda siempre contesta, aunque falle una comprobación (antes la Tienda o las actualizaciones podían esperar más de un
  minuto para nada), y un error en una de las tareas de fondo del inicio ya no para el reloj, las rutinas ni el límite de tiempo de los niños.

### FreeTV 2.17.3: IPTVnator en la Tienda

- **IPTVnator TV**, un reproductor IPTV para tus propias listas m3u (favoritos, guía de TV; no trae canales), se instala desde la Tienda.

### FreeTV 2.17.2: Stremio Claude se actualiza solo

- Una vez al día, mientras se ve el inicio de FreeTV (nunca en mitad de una película), FreeTV instala la versión nueva de Stremio Claude él solo. No hay que pulsar nada.

### FreeTV 2.17.1: Stremio Claude se actualiza en más teles LG

- Si la tele no puede descargar una app de github.com (las teles antiguas pueden no fiarse de su certificado), la Tienda coge el mismo archivo de la
  web de GitHub Pages del proyecto, comprobado con el mismo SHA-256. Stremio Claude lo publica ahí.
- Las teles LG vuelven a ver las actualizaciones de FreeTV: la versión de Android TV ya no ocupa el puesto de *Latest* en GitHub.

### FreeTV 2.15.2: una Tienda en Android TV

- En Android TV (Sony Bravia…) la **Tienda** está en el estante: Stremio Claude, SmartTube (YouTube sin anuncios), Jellyfin, Moonlight, Nova Video Player y LocalSend,
  que se instalan, actualizan o quitan con OK. Cada app viene de su propia página de GitHub y FreeTV solo instala el archivo exacto cuya huella SHA-256 está fijada en
  su catálogo, que GitHub revisa y actualiza cada día.

### FreeTV 2.15: Android TV y Google TV (Sony Bravia…), con Stremio Claude

- La misma pantalla de FreeTV en **Android TV y Google TV**, dentro de la app de `android/`, que se pone como inicio de la tele ([guía](docs/ANDROID-TV.md)).
  Apps, entradas, Atrás y los botones de colores, sugerencias, el tiempo, widgets y lo demás funcionan como en LG; lo que necesita el servicio de LG (la
  Tienda de webOS, Continuar viendo con Stremio/Jellyfin/Plex, la memoria) no existe allí.
- **Stremio Claude está en el estante por defecto.** En Android TV, si no está instalado, su icono lo instala desde su versión de GitHub (comprobando el
  SHA-256; Android te pide confirmarlo), y las sugerencias lo abren. Aún sin probar en una Bravia de verdad.
### FreeTV 2.14: las sugerencias se abren en Stremio Claude

- OK en una película o serie de las sugerencias del inicio abre **su ficha en Stremio Claude** (y también los títulos de Stremio en Continuar viendo). FreeTV además le pasa a Stremio Claude su clave
  de TMDB, en la misma tele, para que títulos y sinopsis salgan en tu idioma.

### FreeTV 2.13: Stremio Claude, nuestro Stremio corregido, en la Tienda

- El Stremio de la Tienda es ahora **Stremio Claude** ([PharmaJava/webos](https://github.com/PharmaJava/webos)), nuestra versión de Stremio Origin: ya no se cierra en mitad de una
  película (un fallo del motor de torrents), los subtítulos no se desfasan, el salvapantallas de la tele no tapa la película, el puntero se esconde y Atrás sale del vídeo a la primera.
  Se instala encima de Stremio Origin conservando tu cuenta y tus addons, y se actualiza desde ese repositorio.

### FreeTV 2.12: Stremio Origin sin salvapantallas de LG en mitad del vídeo

- Con Stremio Origin 1.0.0, el salvapantallas de LG salía en mitad de un vídeo y después la app se cerraba. FreeTV arranca ahora un vigilante mínimo al abrir Stremio Origin: despide el salvapantallas
  de LG **solo mientras hay un vídeo en marcha** (en pausa o en los menús sale como siempre, para cuidar el panel) y se apaga solo cuando cierras la app. Se desactiva en *Ajustes de inicio →
  Mantenimiento*. Necesita el permiso de pantalla que FreeTV ya pide una vez.

### FreeTV 2.11: las sugerencias pueden abrir Stremio Origin

- *Ajustes de inicio → Inicio → OK en una sugerencia abre*: el servicio donde está (como antes) o **Stremio Origin**. Stremio Origin aún no se abre en un título concreto
  (no lee ninguna dirección de lanzamiento), así que FreeTV muestra primero el título y el año, luego la abre, y lo buscas en su buscador. Mantener OK en una sugerencia también lo ofrece.

### FreeTV 2.10: Jellyfin y Plex en Continuar viendo

- **Continuar viendo con progreso para Jellyfin y Plex** (LG). *Ajustes de inicio → Mantenimiento → Jellyfin / Plex en Continuar viendo*:
  - **Jellyfin:** la dirección de tu propio servidor, usuario y contraseña, escritos una vez con el teclado de la tele. La contraseña va a tu servidor y no se guarda; solo queda una clave de acceso.
  - **Plex:** sin contraseña: la tele muestra un código de cuatro letras y lo escribes en plex.tv/link desde el móvil o el ordenador.
  - Cada título empezado sale con su póster, el episodio, una **barra de progreso y los minutos que quedan**, mezclado con lo que abriste desde FreeTV y Stremio. OK abre la
    app que lo reproduce (Jellyfin o Plex); ninguna deja que otra app abra un título concreto, así que se abre donde puedes seguir.
  - *Cerrar sesión* en la misma fila olvida la clave.

### FreeTV 2.8: abre al momento

- **Arranque más rápido.** El inicio se dibuja enseguida con las apps de la última vez, en vez de esperar unos segundos en una pantalla
  casi vacía a que la tele las liste; se corrige si algo cambió. De noche lo primero que se pinta es oscuro, no una pantalla en blanco.
- **Volver es más suave.** Al volver a FreeTV (botón Home, cerrar una app) ya no se reconstruyen el estante y el cajón cada vez.
- **La RAM es un botón.** Más grande, justo debajo de los botones redondos: pulsa **▼** desde cualquiera de ellos (o apunta y haz clic) y
  **OK** abre *Memoria*, con *Liberar memoria ahora* lo primero. El puntero del Magic Remote no podía pulsarla (la tapaba una etiqueta
  oculta): arreglado.
- **Se actualiza desde la tele.** Cada versión nueva la publica el propio GitHub, así que *Ajustes de inicio → Mantenimiento →
  Actualizaciones de FreeTV* la encuentra sin que nadie ejecute nada en un ordenador.

### FreeTV 2.7: apps desde un enlace de GitHub, y VodMax

- **Añade cualquier app a la Tienda pegando su enlace de GitHub** (*Tienda → Repositorios extra → Añadir*: `github.com/usuario/proyecto`, o `usuario/proyecto`).
  FreeTV lee en la tele la última versión del proyecto y la ofrece solo si trae un `.ipk` llamado `<id>_<versión>_<arq>.ipk` **y** publica su SHA-256 para
  ese archivo (el paquete se comprueba contra él tras descargarlo). Pide la misma confirmación «no oficial» que las demás apps de terceros, no pide root, y
  las actualizaciones siguen las versiones del proyecto. Puedes quitar un enlace desde la misma lista.
- **VodMax** (`silirim/VodMax`, un centro multimedia autoalojado con cliente para LG; necesita tu propio servidor VodMax) entra en la Tienda así.

### FreeTV 2.6.3: la Tienda cuando el catálogo principal no responde

- Si una red corta la conexión con el catálogo de webOS Homebrew (un filtro o router que responde con su propio certificado), la Tienda fallaba para
  todo. Ahora sigue ofreciendo las apps de las otras fuentes (Stremio Origin, repositorios que hayas añadido), con las mismas comprobaciones. No se salta nada.

### FreeTV 2.6.2: Stremio Origin en la Tienda

- La Tienda ofrece **Stremio Origin**, un cliente nativo de Stremio no oficial de un tercero, con la misma confirmación «no oficial» que RezkaTV (se
  comprueba que no pida root y su hash; es nuevo, sin revisar y probado solo en webOS 4.4). El Stremio oficial de la tienda de LG sigue siendo lo más seguro.

### FreeTV 2.6.1: apps instaladas después

- Una app instalada después de FreeTV (Stremio de la tienda de LG, por ejemplo) no salía en Todas las apps y no se podía poner en el estante: FreeTV
  solo tenía la lista que hizo su instalador. **Ajustes de inicio → Inicio → Actualizar la lista de apps** le pide a la tele la lista real (te pide
  permiso una vez).

### FreeTV 2.6: Companion

- **Companion** (*Ajustes de inicio → Mantenimiento*, o el panel rápido): un código QR en la tele. Escanéalo con el móvil (mismo Wi-Fi) y escribe
  tu **nombre**, una **nota o recordatorio** o una **dirección de noticias (RSS)** con el teclado del móvil; llega a la tele al instante. No
  gasta nada mientras no lo uses: el servidor diminuto de la tele existe solo mientras la hoja está abierta (y se apaga solo tras diez minutos
  sin uso). Solo esos tres campos, solo con el código en la dirección, y solo en tu red.

### FreeTV 2.5: Diagnóstico y Mi lista

- **Diagnóstico** (*Ajustes de inicio → Mantenimiento*): una página con datos de la tele y de FreeTV (versión, webOS, memoria, Modo
  Desarrollador, tienda, actualizaciones, errores recientes) **sin claves, nombres ni ciudad**. Se lee en la tele, o *Guardar el informe en
  la tele* y `node tools/diagnostics.js <IP>` en el ordenador; pégalo en una issue de GitHub (ya hay plantilla).
- **Mi lista:** mantén OK en una sugerencia para ponerla en tu lista (o quitarla); el *Panel rápido* y *Mantenimiento* abren la lista, y OK en
  un título abre la app de streaming que lo tiene en esta tele (no se puede ordenar a otra app que abra un título concreto).

### FreeTV 2.4.1: el puntero del Magic Remote

- El puntero ya funciona en la **barra de apps** (una capa transparente se lo quedaba), ya no se **desboca** por las listas y las tarjetas, y
  tiene ajuste: *Ajustes de inicio → Mando → Sensibilidad del puntero* (Lenta, Normal, Rápida).

### FreeTV 2.4: a dónde va la RAM, y más que cerrar

- **Memoria, completa.** La hoja ahora también dice **a dónde va la memoria**: una barra, la parte que la tele reserva para gráficos y vídeo (fija,
  ~196 MB en un OLED de 2 GB), el intercambio y, en solo lectura, lo más grande que **mantiene la propia LG** en palabras claras (el motor de
  apps web, el inicio de LG, los gráficos, el teclado en pantalla, AirPlay, HomeKit…). Con nada abierto, eso es casi todo el ~1 GB que ves
  en uso: cerrarlo exige root, que FreeTV nunca usa (AirPlay y HomeKit se pueden apagar en los ajustes de la propia tele). Lo que sí puedes
  cerrar: todas las apps, incluidas las apps web que se quedan en segundo plano (YouTube puede tener 200 MB o más).
- **Liberar todo** (también las que marcaste *Mantener*, tras una pregunta), **Liberar memoria ahora**, y tras cada cierre FreeTV te dice los
  **MB que liberó**. *Cerrar también apps de LG* (voz, navegador…) es una opción apagada por defecto.
- **También desde Ajustes:** *Ajustes de inicio → Mantenimiento* tiene *Memoria RAM: ver y liberar*, *Liberar memoria ahora*, *Liberar solo con el
  salvapantallas* y la opción de las apps de LG.

### FreeTV 2.3: cierra lo que no uses

- **Hoja de Memoria.** La línea de RAM bajo los botones de arriba ahora es una parada de la fila de arriba: pulsa ▶ más allá de los tres botones
  redondos y **OK** (o la casilla *Memoria* del panel rápido, o un botón de color). Enseña la memoria de la tele en uso con una barra, el
  intercambio y **las apps que están abiertas**, con los MB que ocupa cada una cuando se sabe (Netflix, Amazon…). **Liberar memoria ahora**
  cierra todas las apps que no hayas marcado *Mantener* (YouTube AdFree se mantiene por defecto); **OK** sobre una app cierra solo esa; **◀ ▶**
  cambia una app entre *Mantener* y *Cerrar*; **Liberar solo con el salvapantallas** lo hace cuando sale el salvapantallas. FreeTV nunca se
  cierra a sí mismo ni cierra las apps de LG. Usa la API de mando a distancia de LG: **la tele pregunta una vez** («¿permitir que FreeTV cierre
  apps?») y la respuesta se guarda.

### FreeTV 2.2: más ligero, y se actualiza solo

- **Más ligero y fluido.** La pantalla de inicio ya no repinta sombras grandes en cada fotograma, los difuminados permanentes (botones redondos,
  cajón, avisos) solo se usan en *Bonita*, y el fondo sigue al foco tras una pequeña pausa. *Ajustes de inicio → Aspecto → Fluidez*:
  **Automática** (por defecto: mide los primeros movimientos y, si van por debajo de 32 fotogramas por segundo, activa sola el modo fluido y
  lo dice), **Máxima** (sin cristal, sombras planas), **Equilibrada** (difuminado solo en los paneles) o **Bonita** (todo).
- **Línea de RAM.** Bajo los botones de arriba: la memoria de la tele en uso (`RAM 1416 / 1837 MB`, ámbar a partir del 80 %, roja a partir del
  90 %) y la de FreeTV (`FreeTV 41 MB`). *Ajustes de inicio → Widgets → RAM usada* la apaga. (Netflix, Amazon y otras apps se quedan con
  memoria mientras están en segundo plano: ahí se va casi toda la RAM de una tele de 2 GB.)
- **El salvapantallas es sólido.** Sale opaco y al instante, al entrar y al salir; solo sus fotos se funden, dentro de él. El oscurecimiento
  nocturno ya no lo vuelve transparente.
- **FreeTV se actualiza solo desde tu repositorio** (LG). *Ajustes de inicio → Mantenimiento → Actualizaciones de FreeTV*: **Avisar** (por
  defecto: lo dice y espera tu sí), **Automáticas** (se instala sola, pero solo con FreeTV en pantalla y un salvapantallas puesto, nunca encima
  de otra app) o **Nunca**. *FreeTV en GitHub* enseña el estado e instala con OK. El servicio de la tienda de la propia tele descarga el
  paquete de la release, comprueba su **SHA-256** con el `SHA256SUMS` de la release y lo instala encima de FreeTV; FreeTV se reabre solo. Tus
  ajustes, **tu clave de TMDB y tu ciudad se quedan** (el paquete de una release no lleva ninguno: viven en la tele). Qué repositorio sigue
  cada tele: `state/update-repo.txt` en la carpeta del servicio de la tienda (`dueño/nombre`, por defecto `PharmaJava/FreeTV`), así las teles de
  un fork pueden seguir al fork. Para publicar una versión: `bash tools/make_release.sh --publish` (construye el paquete para todos y crea la
  release en GitHub).
- **La Tienda** guarda el catálogo en la tele (abre al instante y funciona sin conexión, diciendo qué antigüedad tiene la copia), espera más y
  lo intenta tres veces, y cuando no puede conectar dice **por qué** y ofrece **Intentar de nuevo**.

### FreeTV 2.1: todo a tu manera

El tiempo completo, mercados con gráficas y alertas de precio, una página de widgets, los botones del mando como atajos, una Tienda con
búsqueda y filtros, perfiles, tus propias pestañas, rutinas y mucho más. No se ha quitado nada de lo de antes.

<table><tr><td width="33%"><img src="docs/screens/tiempo.jpg" alt="El tiempo: por horas, seis días, UV, aire, lluvia en la próxima hora"><br><sub>El tiempo: por horas, seis días, UV, aire, lluvia en la próxima hora</sub></td><td width="33%"><img src="docs/screens/mercados.jpg" alt="Mercados: tus valores con sus últimas 24 horas; OK abre la gráfica"><br><sub>Mercados: tus valores con sus últimas 24 horas; OK abre la gráfica</sub></td><td width="33%"><img src="docs/screens/mis-widgets.jpg" alt="Mis widgets: calendario con festivos, cuentas atrás, notas, fútbol, divisas, noticias"><br><sub>Mis widgets: calendario con festivos, cuentas atrás, notas, fútbol, divisas, noticias</sub></td></tr><tr><td width="33%"><img src="docs/screens/tienda-filtros.jpg" alt="La Tienda: búsqueda, filtros, orden, apps nuevas, mi lista"><br><sub>La Tienda: búsqueda, filtros, orden, apps nuevas, mi lista</sub></td><td width="33%"><img src="docs/screens/perfiles.jpg" alt="Perfiles: Familia, Niños, Invitado, cada uno con su aspecto y PIN opcional"><br><sub>Perfiles: Familia, Niños, Invitado, cada uno con su aspecto y PIN opcional</sub></td><td width="33%"><img src="docs/screens/pestanas.jpg" alt="Pestañas: mostrar, ocultar, ordenar y renombrar"><br><sub>Pestañas: mostrar, ocultar, ordenar y renombrar</sub></td></tr></table>

- **El mando:** con FreeTV en pantalla, del **1 al 9** abren las apps del estante y el **0** Todas las apps; los botones **rojo, verde, amarillo y
  azul** hacen lo que elijas (panel rápido, buscar, el tiempo, mercados, mis widgets, salvapantallas, Tienda, cambiar de perfil, Ajustes del TV…).
  *Ajustes de inicio → Mando*.
- **El tiempo completo** (botón amarillo, el panel rápido o *Widgets → Previsión completa*): las próximas 12 horas con probabilidad de lluvia,
  seis días con su máxima y mínima, sensación térmica, humedad, viento, índice UV, **calidad del aire** y **lluvia en la próxima hora**
  (Open-Meteo, sin clave).
- **Mercados:** añade tus propios valores (acciones, índices, fondos, oro, divisas, criptos: AAPL, SAN.MC, ^IBEX, EURUSD=X, ADA…), cada uno con
  su **línea de 24 horas**; OK abre una **gráfica** (1 día, 5 días, 1 mes, 1 año) y **alertas de precio** («avísame si sube de / baja de»). Cualquiera
  puede ir también en la fila de arriba. Solo información, no es consejo de inversión.
- **Mis widgets:** un **calendario** con los festivos de tu país, **cuentas atrás** (Navidad, vacaciones, cumpleaños), **notas y recordatorios** a una
  hora, el próximo y el último partido de **tu equipo de fútbol** (TheSportsDB), **divisas** y titulares de **noticias** de un RSS que elijas
  (Google News, El País, RTVE, BBC… o cualquier dirección; en LG lo lee el propio servicio de la tienda de la tele).
- **Tienda:** **búsqueda**, **filtros** (destacadas, nuevas, juegos, multimedia, utilidades, sin root, instaladas, mi lista), **orden**, una marca
  **Nueva** en las apps que llegaron desde tu última visita, **mi lista** para guardar apps para luego, el **tamaño y si cabe**, **qué cambió** en su
  última versión, **Desinstalar** desde su ficha y **repositorios extra** que añades tú (*Ajustes de inicio → Apps*). *Salud de la tele* avisa de
  apps nuevas.
- **Aspecto:** estilos listos (**OLED negro puro**, cristal claro, nocturno cálido, minimalista), **oscuro por horario** (desde-hasta), **tamaño del
  texto**, **intensidad del cristal**, **esquinas**, **nombres de las apps** bajo los iconos, **tarjetas más pequeñas** (más por fila), **tu propia
  foto de fondo** y la región de los paisajes (Andalucía, España, Lituania).
- **Pestañas:** muéstralas, ocúltalas, ordénalas y renómbralas (*Ajustes de inicio → Inicio → Pestañas*, o mantén OK sobre una pestaña).
- **Perfiles:** **Familia, Niños e Invitado**, cada uno con su estante, sus pestañas y su aspecto, y un PIN si quieres.
- **Accesos directos:** pon nombre a tus **entradas HDMI** (PlayStation, Xbox, Switch, Chromecast…) y ponlas **en el estante**; mantén OK sobre
  cualquier app para ponerla en el estante o **en el panel rápido**; un canal de YouTube también puede ir al estante; en el cajón salen las
  últimas apps que abriste.
- **Salvapantallas:** **foto del día** (Wikimedia), **astronomía** (NASA), **tus fotos** (un álbum compartido de Immich) o un **reloj grande** que se
  mueve un poco cada minuto; con el tiempo; más tenue de noche; y la **pantalla apagada** tras 10, 30 o 60 minutos (OLED; el sonido sigue).
- **Rutinas:** a una hora, todos los días: modo calma sí o no, el apagado programado, un tema, el salvapantallas, un perfil.
- **Niños:** un **límite de tiempo diario** en modo niños (un adulto sigue con el PIN).
- **Tiempo de uso** por app, hoy y esta semana, contado solo en la tele.
- **Copias de tus ajustes:** guárdalas y restáuralas en la tele, o llévalas al ordenador o a otra tele con
  `node tools/settings_backup.js <IP> export > mis-ajustes.json` (e `import`).
- **El panel rápido** tiene casillas nuevas: el tiempo, mercados, mis widgets, perfil, tiempo de uso, rutinas y las apps que pongas ahí.

### FreeTV 2.0: a tu gusto

Muchos más ajustes, widgets nuevos, una Tienda que te dice qué es cada app, un panel rápido que llenas tú, e iconos de verdad para TV en directo y la Tienda. La tele enseña **FreeTV v2.0.0** mientras arranca. No se ha quitado nada de lo de antes. Todos los cambios: [CHANGELOG.md](CHANGELOG.md).

<table><tr><td width="50%"><img src="docs/screens/tienda-comunidad.jpg" alt="La Tienda: cada app con su icono y una línea sobre ella"><br><sub>La Tienda: cada app con su icono y una línea sobre ella</sub></td><td width="50%"><img src="docs/screens/saludo.jpg" alt="Un saludo con tu nombre, la fecha junto al reloj, iconos compactos"><br><sub>Un saludo con tu nombre, la fecha junto al reloj, iconos compactos</sub></td></tr><tr><td width="50%"><img src="docs/screens/aspecto.jpg" alt="Aspecto: 7 colores de acento, fondo, título, tu nombre, tamaño de iconos, animaciones"><br><sub>Aspecto: 7 colores de acento, fondo, título, tu nombre, tamaño de iconos, animaciones</sub></td><td width="50%"><img src="docs/screens/widgets.jpg" alt="Widgets: reloj sí o no, 24 h o 12 h, la fecha al lado"><br><sub>Widgets: reloj sí o no, 24 h o 12 h, la fecha al lado</sub></td></tr></table>

### Nuevo: cristal esmerilado y menús por secciones

Los menús ahora son cristal esmerilado sobre tu pantalla de inicio, con los ajustes por secciones y un **panel rápido** (se abre desde el cajón).

<p align="center"><img src="docs/gifs/panel-rapido.gif" width="32%" alt="Panel rápido: buscar, modo calma, apagar en, modo niños, salud de la tele, ajustes"> <img src="docs/gifs/ajustes.gif" width="32%" alt="Ajustes por secciones; el color de acento cambia al momento"> <img src="docs/gifs/salud.gif" width="32%" alt="Salud de la tele: Modo Desarrollador, actualizaciones, espacio, privacidad, tienda y versión de FreeTV"></p>

<table><tr><td width="50%"><img src="docs/screens/panel-rapido.jpg" alt="Panel rápido: buscar, modo calma, apagar en, modo niños, salud de la tele, ajustes"><br><sub>Panel rápido: buscar, modo calma, apagar en, modo niños, salud de la tele, ajustes</sub></td><td width="50%"><img src="docs/screens/salud-tele.jpg" alt="La salud de la tele de un vistazo (verde, bien; ámbar, mira esto)"><br><sub>La salud de la tele de un vistazo (verde, bien; ámbar, mira esto)</sub></td></tr><tr><td width="50%"><img src="docs/screens/ajustes-secciones.jpg" alt="Ajustes de inicio, por secciones"><br><sub>Ajustes de inicio, por secciones</sub></td><td width="50%"><img src="docs/screens/aspecto.jpg" alt="Aspecto: tema, cristal esmerilado, color de acento, fondo, modo calma"><br><sub>Aspecto: tema, cristal esmerilado, color de acento, fondo, modo calma</sub></td></tr></table>

La pantalla de inicio de LG está llena de publicidad. FreeTV la deja de lado (no la borra) y pone la suya: tus apps como
iconos cuadrados de verdad, recomendaciones solo de los servicios donde tienes cuenta, el tiempo de tu ciudad y las
cotizaciones que te interesan. No hace falta rootear la tele: se instala como una app más con el **Modo Desarrollador**
de LG, y **todo se puede deshacer**.

## Qué hace

- **Pestañas del inicio:** **Personalizado** (la primera), **Continuar viendo**, Explorar, Películas y Series.
  - **Personalizado:** accesos directos con portada a canales de YouTube para los niños (Bluey, Sofia the First, Minnie's Bow-Toons y
    Ms Rachel, siempre en inglés), que se abren en **YouTube AdFree** (se instala desde la Tienda) **en su pantalla de TV**, no en la
    web. *Bluey* y *Ms Rachel* van rotando entre vídeos comprobados en una tele, porque YouTube AdFree rechaza algunos («Este vídeo no está
    disponible»); los demás canales abren uno de hace más o menos una semana (sin directos, Shorts ni estrenos), o los que tú elijas:
    `Nombre|UC…|IDVIDEO,IDVIDEO`.
    **Añadir un canal desde la tele, sin ordenador:** pulsa el **+**, escribe el nombre (o el @nombre) con el teclado de la tele y
    pulsa Intro; la tele lo busca en YouTube y eliges el canal con el mando. **Mantén OK** (o la ruedecita del Magic Remote, con el
    puntero en pantalla) sobre un canal para *Abrir*, *Mover a la
    izquierda/derecha* o *Quitar* (un OK corto lo abre). También se pueden añadir desde el ordenador: en `config.properties`,
    `kids_channels=Cocomelon|@Cocomelon`, y `bash install.sh <IP>`.
  - **Continuar viendo:** lo último que abriste desde FreeTV (apps y canales), con la hora. **Mantén OK** para *Quitar* uno de la
    lista. La tele no deja saber qué reprodujo otra app, así que no muestra el punto exacto de una serie.
- **Iconos de app de verdad.** Los iconos que da la tele, cuadrados y a todo el cuadro, sin marcos. En el estante, **TV en
  directo** es un icono más (por defecto va donde iría Apple TV).
- **Mueve tus apps a tu gusto.** En el estante, mantén **OK** sobre un icono: se levanta; muévelo con ◀ ▶ y suéltalo con
  **OK**. El orden se guarda. Caben 12 en el estante; el resto está en *Todas las apps* (↓ y luego el botón de apps).
- **Sugerencias solo de tus cuentas.** Películas y series en tendencia de TMDB, solo de los servicios que activas en
  *Ajustes de inicio → Sugerencias* (por ejemplo, sin Disney+ ni Apple TV si no tienes cuenta). Ahí también eliges si
  quieres animación y anime, y cuántas sugerencias ver (6, 9, 12 o 18). Si cambias de cuenta, lo cambias ahí.
- **Explorar de verdad.** La fila de sugerencias se desliza hacia la derecha con ▶, y **cada tarjeta dice qué es y
  dónde verla** («Serie · Netflix», «Película · Prime Video»). La primera, más grande, trae género y duración.
- **Mercados en dólares:** Bitcoin, Ethereum, Solana y **XRP (Ripple)** (Binance), y el **S&P 500** y el **NASDAQ 100** de
  iShares (CSPX y CNDX, en dólares). Cada uno se puede apagar en Ajustes. Son datos informativos, no un consejo de inversión.
- **Un reloj** arriba a la derecha, a la izquierda de los botones redondos (14:34), siempre en hora al minuto. *Ajustes de inicio →
  Widgets*: sí o no, 24 h, 12 h o automático, y la fecha al lado. *Ajustes de inicio → Inicio*: cuándo empieza el salvapantallas (de 1 a 30
  minutos, o nunca) y si enseña su reloj.
- **Iconos de verdad para TV en directo y la Tienda** en el estante, dibujados por `tools/make_tiles.py` como los de las demás apps.
- **El tiempo** de tu ciudad, con amanecer y atardecer; la pantalla se oscurece de noche.
- **Una tienda de apps, en la propia tele.** Cada app de la lista lleva **su icono y una línea sobre ella** (en tu idioma para las más
  buscadas), para saber si la quieres antes de abrirla. El icono **Tienda** del estante (y *Ajustes de inicio → Apps de la comunidad*) abre el
  catálogo de [webOS Homebrew](https://repo.webosbrew.org): YouTube sin anuncios, Kodi, Jellyfin, Moonlight, Plex nativo, RetroArch… Con
  OK en una app ves su ficha y, si **no pide root**, el botón **Instalar en esta tele**: la tele descarga el paquete, comprueba su
  hash SHA-256 y lo instala, sin ordenador (si lo activas al instalar FreeTV). Lo que pide root **no se instala**. Ver
  [Apps de la comunidad](#apps-de-la-comunidad-youtube-sin-anuncios-kodi-jellyfin).
- **Actualizaciones de las apps.** La tele sabe qué versión tienes de cada app instalada y el catálogo dice cuál es la última. La Tienda
  enseña primero tus apps instaladas, cada una con **✓ su versión · al día** (o la nueva) y el espacio libre de la tele. La app con
  versión nueva sale marcada («actualización 1.2.3»), su ficha dice *Actualización disponible (v1.2 → v1.3)* y un
  botón **Actualizar** la instala encima con la misma comprobación (sin root, https, hash SHA-256); las apps y sus ajustes se conservan.
  Arriba de la lista aparece **Actualizar todo (N)**, que las pone al día una tras otra. Las que piden confirmación por su aviso (Open
  Service Menu, Auto Dev Token Refresh, Homebrew Channel) no entran en «Actualizar todo»: se actualizan una a una, confirmando.
  **Automático (opcional):** *Ajustes de inicio → Actualizar apps solas*, **apagado por defecto**. Si lo enciendes (ese es tu
  permiso), la tele mira una vez al día y actualiza sola las apps que ya instalaste. Solo funciona si al instalar FreeTV dijiste que
  sí a «instalar apps desde la propia tele».
- **Salvapantallas propio.** Tras dos minutos sin tocar el mando, fotos a pantalla completa con el reloj: paisajes de Sevilla,
  Andalucía, España y Lituania (Wikimedia Commons, solo licencias libres, con autor y licencia en pantalla), las fotos de las
  sugerencias, o ambas. Se elige en *Ajustes de inicio → Salvapantallas*. No necesita root. **Va por encima del salvapantallas de
  LG** (el del reloj): en cuanto LG anuncia su
  salvapantallas, FreeTV lo para antes de que salga el reloj y pone el suyo (también si el de LG iba a empezar antes). Para
  eso la tele pide permiso **una vez** (estado de energía y pantalla), unos segundos después de abrirse FreeTV: **acéptalo**, o el reloj de
  LG tapará las fotos de FreeTV. Si nadie contesta, lo vuelve a preguntar a los diez minutos; si dices que no, a los tres días.
- **FreeTV en la pantalla de arranque.** Mientras FreeTV se abre (al encender la tele, por ejemplo), la tele enseña el nombre, el logo y
  la versión de FreeTV (`home/splash.png`, dibujada por `tools/make_splash.py`), ya no «Free My TV».
- **El botón Home de verdad.** Pulsas **Home** en cualquier app y vuelves a FreeTV, no al inicio de LG. Al salir de una
  app con **Atrás** también vuelves aquí: el ayudante espera algo más de un segundo a que LG se asiente y entonces abre
  FreeTV, una sola vez, sin ir y venir. Al encender la tele, el ayudante abre FreeTV (en algunas teles se ve el inicio de LG un par de segundos antes).
- **El Modo Desarrollador se mantiene solo.** La sesión del Modo Desarrollador de LG dura 1000 horas (~41 días). *Ajustes de inicio → Modo
  Desarrollador: tiempo restante* te dice lo que queda (y tiene **Renovar ahora**), y *Renovar el Modo Desarrollador sola* (activado por
  defecto) le pide a LG otras 1000 horas cuando quedan menos de 14 días: es la misma petición que el botón **EXTEND** de la app Developer
  Mode de LG. **Confirmado en una tele real:** de 879 h pasó a 999 h 59 min. Lo hace la propia tele (por el shell de Modo Desarrollador de la
  tienda: necesita el permiso de la tienda que pregunta `install.sh` al final); tu token de sesión no sale de la tele ni se escribe en
  ningún registro. Una tele apagada los 41 días enteros no puede renovar. El panel antiguo *Renovación del Modo Desarrollador* (beta) del
  ayudante sigue ahí.
- **Tus ajustes sobreviven a reinstalar.** Antes, reinstalar FreeTV vaciaba sus ajustes (idioma, estante, canales, apps ocultas…). Ahora
  una copia vive en la carpeta del servicio de la tienda (que la reinstalación conserva) y vuelve sola en el primer arranque.
- **Pestaña de inicio.** *Ajustes de inicio → Pestaña de inicio* (o mantén OK sobre una pestaña) elige en cuál se abre FreeTV, o «la última usada».
- **Oculta el desorden de LG.** *Mantén OK sobre una app en Todas las apps → Ocultar de aquí* (alertas de deportes, galería de arte, panel de
  casa y LG Channels salen ocultas; *Apps ocultas* en Ajustes las devuelve). Siguen instaladas: las apps de sistema de LG no se pueden
  quitar sin root.
- **Revisión de privacidad de LG.** *Ajustes de inicio → Privacidad de LG* lee el estado de la tele y te dice si el ACR de LG (escucha lo
  que ves y manda huellas a un anunciante) está activo, con el camino del menú para apagarlo. **FreeTV no quita los rastreadores de LG
  (sin root no puede)**; mira [docs/PRIVACIDAD.md](docs/PRIVACIDAD.md) para lo que medimos y lo que debes apagar.
- **Cristal esmerilado y minimalismo.** Todos los menús, diálogos y paneles son cristal esmerilado sobre tu pantalla de inicio (desenfoque y
  saturación, como en un móvil), con un solo color de acento para el foco. *Ajustes de inicio → Aspecto*: tema, cristal esmerilado
  (en automático solo se usa donde el navegador de la tele puede; las teles antiguas llevan un panel oscuro liso), **color de acento** (menta,
  azul, violeta, rosa, naranja, ámbar, cielo), **fondo** (la portada en foco, paisajes o liso), **título** («Para ti», o un saludo según la
  hora con **tu nombre**), **tamaño de los iconos** (normal o compacto), **animaciones** (normales o reducidas) y **modo calma** (oculta las
  cotizaciones y el reloj).
- **Ajustes por secciones.** Inicio, Aspecto, Widgets, Apps, Panel rápido, Privacidad y niños, Mantenimiento, cada una con su icono, en vez
  de una lista larga. Abajo sale la versión (FreeTV v2.0.0).
- **Panel rápido.** Desde el cajón: **buscar** (apps, tus canales, la Tienda y YouTube, con el teclado de la tele), **modo calma**,
  **apagar en** (no, 15, 30, 60, 90 minutos; avisa 30 segundos antes y cualquier tecla lo cancela), **modo niños**, **salud de la tele**,
  **tema**, **salvapantallas ahora** y ajustes; y, si los quieres, **color de acento**, **Todas las apps**, la **Tienda**, **Ajustes del TV** y
  **Recargar FreeTV**. *Ajustes de inicio → Panel rápido* enciende o apaga cada uno (hasta 12, en cuatro columnas).
- **Modo niños.** Un interruptor y FreeTV solo enseña los canales de los peques, esconde los ajustes y el cajón e ignora las pulsaciones largas.
  Eliges un PIN de 4 cifras con el mando; con el PIN sales. Atrás y Home no.
- **Salud de la tele.** Una tarjeta: días de Modo Desarrollador, actualizaciones pendientes, espacio libre, si el ACR de LG escucha, si la
  tienda funciona y si hay una versión nueva de FreeTV. Verde, bien; ámbar, mira esto; OK abre la sección.
- **Guía del primer arranque (LG).** Una instalación nueva te pregunta con qué pestaña abrir y te explica el aviso de privacidad, una sola vez.
- **Aviso cuando hay una versión nueva de FreeTV** (en sus releases de GitHub). No se instala sola.
- **Salida de emergencia:** mantén **Home** 2 segundos y vuelves al inicio de LG; FreeTV deja de interceptar el botón. **Solo un rato:**
  el botón Home y el arranque con FreeTV vuelven solos la próxima vez que enciendas la tele, o en cuanto abras FreeTV (*Ajustes de inicio →
  Inicio → Reactivarlo solo al abrir FreeTV*, activado por defecto). Ahí mismo, *Botón Home y arranque con FreeTV* dice si está activado,
  y OK lo vuelve a activar. (Antes, una pulsación larga sin querer los dejaba apagados para siempre.)

## Qué necesitas

- Una **tele LG con webOS** (probada en una LG OLED). Si tu LG es antigua, mira [Problemas](docs/PROBLEMAS.md).
- Una **cuenta de desarrollador de LG gratis** (webostv.developer.lge.com), creada **con correo y contraseña** (si entras
  con Apple o Google, la tele no podrá iniciar sesión: usa «¿Olvidaste tu contraseña?» para ponerle una).
- Un **ordenador** en la misma red wifi que la tele, con **Linux, macOS o Windows con WSL**, y estas herramientas:
  `git`, `python3` (3.9 o más) y `node` (20 o más) con `npm`.
- Opcional: una **clave gratuita de TMDB** (themoviedb.org → Ajustes → API) para las recomendaciones (y las fotos de las
  sugerencias en el salvapantallas). Es tuya y secreta. Los paisajes del salvapantallas y la tienda no la necesitan.

## Instalación paso a paso

### 1. En la tele (lo haces tú)

1. Abre la **LG Content Store**, busca **Developer Mode** (Modo Desarrollador) e instálala.
2. Ábrela e inicia sesión con tu cuenta de desarrollador de LG.
3. Pon **Dev Mode Status** en **ON** (la tele se reinicia) y vuelve a abrir la app.
4. Activa **Key Server**. Verás la **IP** de la tele y una **passphrase** (seis caracteres). **La passphrase cambia cada vez
   que reinicias el Key Server y es privada: no la compartas ni la pegues en ningún chat.**

### 2. En el ordenador

Solo en **Windows**: instala WSL con Ubuntu (una vez) y trabaja **dentro de Ubuntu**, en tu carpeta personal (no en
`/mnt/c`):

```bash
wsl --install -d Ubuntu
```

Reinicia, abre *Ubuntu* y sigue ahí. (También vale **Git Bash** sin WSL: ejecuta `bash -l install.sh <IP>`, con `-l` para que
encuentre `python3`, y pon FreeTV en una carpeta **fuera de OneDrive**, por ejemplo `C:\Users\<tú>\FreeTV`: OneDrive bloquea las
carpetas que crea la instalación y `install.sh` se para si está dentro.) En Linux, macOS y Ubuntu/WSL:

```bash
sudo apt update && sudo apt install -y git python3 python3-venv python3-pip curl xz-utils   # en macOS: brew install git python node
```

Node 20 o más (si `node --version` ya dice 20+, salta este paso):

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
```

Cierra y abre la terminal, y:

```bash
nvm install 22
```

### 3. Descarga FreeTV y pon tus datos

```bash
git clone https://github.com/PharmaJava/FreeTV.git
cd FreeTV
cp config.example.properties config.properties
nano config.properties
```

Cambia al menos **la ciudad** (`city`, `latitude`, `longitude`) y `tmdb_region` (tu país). Si tienes clave de TMDB,
pégala tú en `tmdb_key=`. En `hide_services=` pon los servicios donde **no** tienes cuenta (por ejemplo `disney`).
Guarda con `Ctrl+O`, `Enter`, `Ctrl+X`. Este archivo no sale de tu ordenador (está en `.gitignore`).

### 4. Instala

```bash
bash install.sh 192.168.1.140
```

(con la IP de **tu** tele). El instalador construye la pantalla, descarga el ayudante del botón Home, lo prepara y lo
instala. Te pedirá la **passphrase**, que escribes tú, y la tele te enseñará un **aviso de emparejamiento** que aceptas
con el mando. Tarda unos minutos la primera vez.

Después activa la **Tienda** e instala **Stremio Claude**, siempre y sin preguntar: la tele guarda la clave del Modo Desarrollador
de **esa** tele en una carpeta que solo lee el servicio de la tienda, para que la Tienda instale y actualice apps por sí misma (sin
ella no podría instalar ninguna). Puedes retirar la clave cuando quieras: `node tools/provision_store.js <IP> --forget`.

Cuando acabe: abre cualquier app y pulsa **Home**, o apaga y enciende la tele.

## Cómo se usa

| Quieres… | Haz esto |
|---|---|
| Ir a FreeTV | Botón **Home** (o encender la tele) |
| Abrir una app | Selecciónala y **OK** |
| Mover un icono del estante | Mantén **OK** sobre él, ◀ ▶ para moverlo, **OK** para soltar |
| Elegir qué apps van en el estante | *Ajustes de inicio → Estante* |
| Ver más sugerencias | En el explorador, ▶ (se desliza); cada una dice su plataforma |
| Ver todas las apps | Baja con ▼ y abre *Todas las apps* (salen todas, también las del estante) |
| Desinstalar una app | *Todas las apps* → **mantén OK** sobre ella → *Desinstalar* → confirma (un OK corto la abre). Solo las instaladas por el Modo Desarrollador (las de la Tienda); las de LG hay que borrarlas en el inicio de LG |
| Abrir un canal para los niños | Pestaña **Personalizado** (la primera) → **OK** sobre su portada |
| Añadir un canal de YouTube | **Personalizado** → **+** → escribe el nombre con el teclado de la tele → Intro → elige el canal |
| Mover o quitar un canal | **Personalizado** → **mantén OK** sobre él |
| Quitar algo de Continuar viendo | **Continuar viendo** → **mantén OK** sobre ello → *Quitar* |
| Instalar una app de la comunidad | Icono **Tienda** del estante → elige la app → **OK** → *Instalar en esta tele* → confirma |
| Actualizar apps | **Tienda** → **Actualizar todo (N)** (arriba), o una app marcada «actualización» → *Actualizar en esta tele* |
| Que se actualicen solas | *Ajustes de inicio → Actualizar apps solas* (apagado por defecto) |
| Cambiar el salvapantallas | *Ajustes de inicio → Salvapantallas* (paisajes, sugerencias o ambos) |
| Elegir de qué servicios sugerir, animación y cuántas | *Ajustes de inicio → Sugerencias* |
| Quitar o poner las cotizaciones | *Ajustes de inicio* (Bitcoin, Ethereum, Solana, XRP, S&P 500, NASDAQ 100) |
| Ver o renovar el Modo Desarrollador | *Ajustes de inicio → Modo Desarrollador: tiempo restante* → *Renovar ahora* (o **EXTEND** en la app Developer Mode); se renueva sola con menos de 14 días |
| Elegir con qué pestaña arranca | *Ajustes de inicio → Pestaña de inicio*, o mantén OK sobre la pestaña |
| Ocultar o mostrar apps de LG | Mantén OK sobre la app en *Todas las apps* → *Ocultar de aquí*; *Ajustes de inicio → Apps ocultas* |
| Saber si LG te rastrea | *Ajustes de inicio → Privacidad de LG* |
| Volver al inicio de LG | Mantén **Home** 2 segundos |
| Reactivar el botón Home tras esa pulsación larga | *Ajustes de inicio → Reactivar el botón Home* |

**Importante: el Modo Desarrollador de LG caduca a los unos 40 días.** Si caduca, la tele borra FreeTV (y el inicio de LG
vuelve a ser el de siempre). Pulsa **EXTEND** en la app *Developer Mode* de vez en cuando, o vuelve a ejecutar
`bash install.sh <IP>`: lo reinstala todo con tus ajustes.

## Actualizar o cambiar tus ajustes

Edita `config.properties` y vuelve a ejecutar `bash install.sh <IP>`. Para bajar novedades de FreeTV: `git pull` y lo mismo.

## Desinstalar

Desde la carpeta `FreeTV`:

```bash
cd work/helper
export PATH="$PWD/build/tools/node_modules/.bin:$PATH"
ares-install -d clean-your-tv-192-168-1-140 -r com.gathin.tvhome
ares-install -d clean-your-tv-192-168-1-140 -r com.local.nativehome
```

(sustituye `192-168-1-140` por tu IP con guiones). Con eso el botón Home y el inicio de LG vuelven a ser los de siempre.
Si algo va mal antes: **mantén Home 2 segundos**.

## Qué se instala en tu tele, y qué no

- Tres cosas dentro de la zona de apps del Modo Desarrollador: la pantalla **FreeTV** (`com.gathin.tvhome`), con sus servicios (el de
  renovación y el de la **tienda**) y el ayudante **Home Helper** (`com.local.nativehome`), que escucha el botón Home.
- Solo si dices que sí a la pregunta del final: la **clave del Modo Desarrollador** de tu tele, en la carpeta del servicio de la
  tienda. Permite lo mismo que hace tu ordenador (instalar y quitar apps del Modo Desarrollador), no más. Se retira con `--forget`.
- **No** se roota la tele, **no** se cambia el firmware, **no** se toca la imagen, el sonido ni la red, y **no** se borra
  nada de LG.
- Lo que sale de tu tele: peticiones a TMDB (recomendaciones), Open-Meteo (tiempo), Binance y Yahoo Finance
  (cotizaciones), Wikimedia Commons (fotos del salvapantallas) y, si usas la tienda, `repo.webosbrew.org` y la dirección de cada
  paquete. Solo si los activas: TVmaze, ratingposterdb.com, Watchmode y Trakt. Nada de tus datos se envía a ningún servidor de FreeTV: no hay.

## ¿No tienes Claude Code? Hazlo con cualquier IA

Lee [docs/GUIA-IA.md](docs/GUIA-IA.md): trae un texto para copiar y pegar en ChatGPT, Gemini, Claude, Copilot… que
te guía paso a paso y te dice qué copiar de la terminal cuando algo falla. Tú pulsas el mando y escribes tu passphrase;
la IA nunca la necesita.

## Tu clave de TMDB y GitHub

Tu `config.properties` (con tu clave de TMDB) **nunca** se sube: está en `.gitignore`. Además, el repositorio trae una
comprobación que **bloquea un commit** si va a publicar una clave o un archivo privado. Si piensas modificar FreeTV y subir
cambios, actívala una vez:

```bash
git config core.hooksPath .githooks
```

Y puedes revisar todo el historial cuando quieras con `python3 tools/check_secrets.py --all`.

## Apps de la comunidad (YouTube sin anuncios, Kodi, Jellyfin…)

El icono **Tienda** del estante (o *Ajustes de inicio → Apps de la comunidad*) muestra el catálogo de webOS Homebrew y deja
instalar **las que no necesitan root** (36 de 56): YouTube sin anuncios, Kodi, Jellyfin, Moonlight, Plex nativo, RetroArch, IPTV…
Hay tres maneras de instalar, todas con el hash SHA-256 comprobado y con tu confirmación:

1. **Desde la propia tele, sin ordenador** (si contestaste que sí a la pregunta del final de `install.sh`): botón **Instalar en esta tele**.
2. **A través del ordenador:** deja `python3 tools/community.py serve <IP>` abierto y usa el mismo botón en la tele.
3. **Desde la terminal:** `python3 tools/community.py install <id> <IP>`.

Lo que pide root **no se instala**: FreeTV no hace root. Algunas apps tienen un aviso que hay que aceptar a propósito (YouTube sin
anuncios exige borrar antes el YouTube oficial, y eso solo se puede hacer en la tele). También hay una extra **no oficial** (RezkaTV,
de un tercero) detrás de una confirmación aparte. El catálogo y las apps las hacen otras personas: léelas antes. Todo en
[docs/COMUNIDAD.md](docs/COMUNIDAD.md).

## Con root (Homebrew Channel)

FreeTV nunca rootea una tele. Si la tuya ya lo está (rootmy.tv, Homebrew Channel), FreeTV le pregunta a Homebrew Channel al arrancar y,
cuando contesta `root: true`, hace con él lo que si no hace con el Modo Desarrollador. Todo lo demás queda como en cualquier LG.

- **Primero, cierra las puertas.** Una tele recién rooteada tiene un telnet root sin contraseña y un SSH cuya contraseña de root es
  `alpine`: cualquiera en tu red puede hacerse con ella. `bash tools/root_secure.sh <IP de la tele>` crea una clave en tu ordenador
  (`~/.ssh/freetv_root_<IP>`), la pone en la tele, comprueba que funciona y solo entonces bloquea la contraseña de fábrica y apaga el telnet.
  *Ajustes de inicio → Root → Seguridad de la tele* lo enseña.
- **Instalar y actualizar:** con esa clave, `bash install.sh <IP de la tele>` instala como root (`tools/root_install.sh`): sin Modo
  Desarrollador, sin frase de paso, sin ayudante. `FREETV_ROOT=0` instala de la forma de siempre.
- **Botón Inicio:** instalado de la forma de siempre, lo sigue haciendo el ayudante del botón Inicio (con root su Modo Desarrollador no
  caduca). Instalado como root, *Root → Botón Inicio → FreeTV* añade un pequeño script de arranque
  (`/var/lib/webosbrew/init.d/60-freetv-home`) que abre FreeTV cuando sale el inicio de LG y al encender. Inicio dos veces seguidas deja el
  inicio de LG; la misma fila lo apaga.
- **Privacidad:** *Root → Privacidad con root* enseña los dominios de LG bloqueados, lo que tiene activado Life's Good Without Spying y el
  script de limpieza de LG (`50-debloat`) si lo tienes, con un botón para apagarlo o encenderlo desde el próximo encendido.
- **Botones del mando:** *Root → Botón Netflix / Prime Video / Disney+ / Rakuten TV* hace que ese botón abra Stremio Claude, FreeTV o
  YouTube (un script de arranque, `61-freetv-keys`, ve la app que abre su botón y abre la tuya). Abiertas desde la lista de apps, esas
  apps se abren como siempre; *La de siempre* devuelve el botón.
- **Memoria:** «Liberar ahora» cierra las apps como root (sin pregunta en pantalla) y vacía la caché del núcleo.
- **Copias de seguridad:** *Root → Copia de seguridad de la tele* guarda las tres últimas en la tele (`/media/developer/freetv-backups`):
  las preferencias de la tele, los scripts de arranque, los datos de FreeTV (nunca su clave), la base de ajustes de LG y la lista de apps.
  `bash tools/root_backup.sh <IP de la tele> pull` las copia a `backups/` en tu ordenador; `restore <archivo>` repone las preferencias, los
  scripts y los datos de FreeTV (no la base de LG) y reinicia la tele.
- **Las actualizaciones de LG** quitarían el root: deja *Block system updates* activado en Homebrew Channel (la sección *Root* avisa si no).

## Otras teles

| Tele | Qué hay | Estado |
|---|---|---|
| **LG (webOS)** | FreeTV completo (esta guía) | **Probado** en una LG OLED |
| **Samsung (2017 o más)** | La misma pantalla, empaquetada en `tizen/`, con YouTube AdFree, Twitch AdFree y las apps de la comunidad a través de TizenBrew: [guía](docs/SAMSUNG.md) | **Experimental**: no probado por nosotros en Samsung |
| **Android TV / Google TV** | La app de Free My TV en `android/`: [guía](docs/ANDROID-TV.md) | Incluida sin cambios; no compilada ni probada aquí; sin las novedades de FreeTV |
| Samsung hasta 2016, Fire TV, Roku… | Nada | [Alternativa: un reproductor Google TV por HDMI](docs/OTRAS-TELES.md) |

¿Tienes una de estas teles? Cuéntanos cómo te fue en una [Issue](https://github.com/PharmaJava/FreeTV/issues).


**Qué estilo y menús llegan a cada tele.** El cristal esmerilado, las secciones, el panel rápido, la búsqueda, el modo niños, el modo calma
y los colores de acento viven en el código compartido de `home/`, así que el paquete de Samsung los trae
también (se compila y se empaqueta; no lo hemos probado en una Samsung). El apagado programado, la salud de la tele, la guía del primer arranque y todo lo que habla con
la tele de LG (Modo Desarrollador, la Tienda, la revisión de privacidad, los ajustes guardados) son solo de LG. La app de Android TV es la
nativa de Free My TV y aún no tiene nada de esto: para compilarla hace falta el SDK de Android, que aquí no tenemos, y no la vamos a
tocar a ciegas.

## Probado y límites

- Probado en una **LG OLED** (webOS con Node 8.12 y Chrome 79). En esa tele se comprobaron el botón Home, la vuelta con
  **Atrás** (con el reintento), el reordenado, las cotizaciones y las recomendaciones. El arranque en frío depende de tu
  tele y de su firmware: si no abre FreeTV al encender, mira [Problemas](docs/PROBLEMAS.md).
- La **tienda** se probó en esa LG OLED (sin root): el servicio de la tele abre su sesión, instala un paquete con el hash
  comprobado y rechaza los casos peligrosos (root, hash malo, id fuera del catálogo, aviso sin confirmar…), y se usa con el mando.
  La variante `serve` (a través del ordenador) se probó con herramientas simuladas, no en una tele. Kodi no cupo por falta de
  espacio libre en la tele. Las apps de la comunidad las hacen otros: FreeTV no las revisa.
- Otras LG (sobre todo modelos antiguos o muy nuevos) pueden comportarse distinto. El ayudante del botón Home es de otra
  persona y su autor lo probó en otras dos teles; FreeTV añade dos arreglos (ver [cómo funciona](docs/COMO-FUNCIONA.md)).
- Samsung y Android TV: ver la tabla de arriba; en esas teles no hemos probado FreeTV.
- La renovación del Modo Desarrollador desde la tele (arriba) está confirmada en una tele; el panel beta del ayudante no. Si la tele
  está apagada todo el plazo, caduca: mira el contador.
- Al salir de una app con **Atrás** se ve el inicio de LG algo más de un segundo antes de que aparezca FreeTV; es lo que tarda
  LG en asentarse. Con menos espera, LG volvía a ponerse delante y se veía ir y venir.

## Créditos y licencias

FreeTV nace de [Free My TV](https://freemytv.io) (pantalla de inicio) y usa el ayudante de
[Razdva122/clean-your-tv-lg-webos](https://github.com/Razdva122/clean-your-tv-lg-webos) (botón Home y renovación). Todo
MIT. Detalle en [NOTICE.md](NOTICE.md). Este producto usa la API de TMDB pero no está avalado ni certificado por TMDB.
FreeTV no está afiliado a LG.
