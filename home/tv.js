/*
 * The TV's side of the web home screen: its apps, opening one, its inputs, its settings, the Back key, its time zone.
 *  - LG webOS: the TV's service bus (Luna), the same calls LG's launcher makes.
 *  - Samsung Tizen: Tizen's web APIs (tizen.application for the apps, tizen.tvwindow for the inputs).
 *  - Android TV / Google TV (Sony Bravia…): the FreeTV app's WebView, window.FreeTVHost (android/app/src/io/freemytv/WebHome.java).
 *  - A desktop browser: a stand-in with sample apps, so the screen can be previewed and tested on a computer.
 * Plain ES5: older TVs run a Chromium from 2015-2017 (webOS 3 and 4, Tizen 3).
 */
var TV = (function () {
  'use strict';

  var webos = typeof window.PalmServiceBridge !== 'undefined';
  var samsung = !webos && typeof window.tizen !== 'undefined' && !!window.tizen.application;
  var android = !webos && !samsung && typeof window.FreeTVHost !== 'undefined';
  var calls = [];   // a bridge is collected if nothing holds it before its reply arrives
  var tizen2 = samsung && /Tizen 2\./.test(navigator.userAgent);
  // 2017 and 2018 Samsungs (Tizen 3 and 4) freeze opening their settings from an app (MU6100, MU6122, NU7400, #257).
  var tizen34 = samsung && /Tizen [34]\./.test(navigator.userAgent);
  // Tizen 2 (2016 TVs, WebKit 538) repaints every shadow on every frame of a focus animation: home.css turns them off.
  // So do LGs under 2 GB: an LG on webOS TV Lite 10 (MT5889, 1.3 GB, ratio 2) ran the shelf at 23-28 fps, 60 with lite
  // and 45 with only the shadows off (#318); a 43LR6700PSA on webOS TV Lite 8.5 (1.5 GB, ratio 1) at 45-50, 59 with
  // lite and 55 with only the shadows off (#383). Samsungs at that memory too: a 2021 UN50AU7700 (Tizen 6, 1.5 GB, ratio
  // 1) still stutters at each move with flat alone (#461). deviceMemory (webOS 5+, Tizen 5+) is the nearest power of two,
  // so it reads 1 up to about 1.5 GB.
  var lowMemory = navigator.deviceMemory && navigator.deviceMemory <= 1;
  // webOS 1 to 3 (2014-2017, Chromium 38) have no deviceMemory, and their sets have 1 to 1.5 GB: lite too.
  var chrome = /Chrome\/(\d+)/.exec(navigator.userAgent);
  var oldWebos = webos && !navigator.deviceMemory && chrome && parseInt(chrome[1], 10) < 53;
  var lite = !!(tizen2 || oldWebos || ((webos || samsung) && lowMemory));
  if (lite) {
    // webOS 3 on a 4K set (UH6150) re-rasterized ~300 ms of tiles at each move; with each tile and pick on its own
    // compositor layer that fell to ~8 ms, and the focus can animate again (`layered` in home.css).
    document.documentElement.className += oldWebos ? ' lite layered' : ' lite';
  } else if (samsung && navigator.deviceMemory && navigator.deviceMemory <= 2) {
    // Samsungs up to 2 GB keep the animations but not the soft shadows of the parts that move (home.css): a 2021 Frame
    // (QE55LS03A, Tizen 6, 2 GB, ratio 1) froze for up to 360 ms on each move along the picks and dropped 78 frames in
    // 8 moves along the shelf; with flat, at most 75 ms and 13 frames. Not with lite, which has no shadows or
    // animations to spare, and where the layers flat asks for would only take memory.
    document.documentElement.className += ' flat';
  }

  // Samsung sends the colour and number keys to an app only when it asks for them.
  if (samsung && window.tizen && tizen.tvinputdevice) {
    ['ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].forEach(function (k) {
      try { tizen.tvinputdevice.registerKey(k); } catch (e) {}
    });
  }

  /** One Luna call; done(result) with null on failure. */
  function luna(uri, params, done) {
    if (!webos) {
      if (done) setTimeout(function () { done(null); }, 0);
      return;
    }
    var bridge = new window.PalmServiceBridge();
    calls.push(bridge);
    var finished = false;
    bridge.onservicecallback = function (message) {
      if (finished) return;
      finished = true;
      var i = calls.indexOf(bridge);
      if (i >= 0) calls.splice(i, 1);
      var result = null;
      try { result = JSON.parse(message); } catch (e) {}
      if (done) done(result && result.returnValue !== false ? result : null);
    };
    bridge.call(uri, JSON.stringify(params || {}));
  }

  // LG's own screensaver asks every subscribed app first. While FreeTV is on screen and its own screensaver will
  // take over (`hold`, from home.js), it says no; otherwise, and in the background, the TV's runs as before.
  // Only where the TV lets the app subscribe: webOS 3.4 denies the call to Developer Mode apps (getPowerState too), so
  // there the one reply is that refusal, with no timestamp: nothing is held, and saverBridge stays set, so it isn't
  // tried again. A 60UH6150 didn't start its own screensaver over FreeTV anyway (#478).
  var saverBridge = null;

  function holdScreenSaver(hold) {
    if (!webos || saverBridge) return;
    saverBridge = new window.PalmServiceBridge();
    saverBridge.onservicecallback = function (message) {
      var m = null;
      try { m = JSON.parse(message); } catch (e) {}
      if (!m || m.timestamp === undefined) return;
      luna('luna://com.webos.service.tvpower/power/responseScreenSaverRequest',
          {clientName: self, ack: !!document.hidden || !hold(), timestamp: m.timestamp});
    };
    saverBridge.call('luna://com.webos.service.tvpower/power/registerScreenSaverRequest',
        JSON.stringify({subscribe: true, clientName: self}));
  }

  // webOS 6 gives Developer Mode apps only the "public" group, which leaves out listLaunchPoints. There the list comes
  // from the TV's remote control API on 127.0.0.1:3000 (the one LG's phone app uses), which takes file:// pages.
  // The TV asks once to allow it; the key it gives back is kept. Newer firmware gives the page its own origin
  // (file://<app id>-webos), which the API refuses with 1008 "invalid origin": there our JS service (webos/service)
  // makes the call. So it does where port 3000 resets plain connections (the socket fails before it opens, #355):
  // the API is on 3001 over TLS there, with the TV's own certificate, which a page can't accept and the service can.
  var SSAP_KEY = 'fmtv.ssapKey', SSAP_REFUSED = 'fmtv.ssapRefused';

  // A "no" on the TV's prompt is kept for three days; a prompt nobody answered (or any other error) only for ten minutes. Older
  // versions kept any error for ever (value '1'): that is forgotten.
  function refused(name) {
    var at = 0;
    try { at = +localStorage.getItem(name) || 0; } catch (e) {}
    return at > 1 && Date.now() < at;
  }
  function refuse(name, m) {
    var said = /deni|reject/i.test(JSON.stringify((m && (m.error || m.payload)) || ''));
    try { localStorage.setItem(name, String(Date.now() + (said ? 3 * 864e5 : 6e5))); } catch (e) {}
  }

  /** One call to the remote control API; done(result) with null on failure. */
  function ssap(uri, done) {
    var ws = null, finished = false, key = null, opened = false, moved = false;
    var timer = setTimeout(function () { finish(null); }, 90000);   // time to answer the TV's prompt
    function finish(result) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      try { ws.close(); } catch (e) {}
      done(result);
    }
    try { key = localStorage.getItem(SSAP_KEY); } catch (e) {}
    try { ws = new WebSocket('ws://127.0.0.1:3000'); } catch (e) { finish(null); return; }
    ws.onopen = function () {
      opened = true;
      var payload = {forcePairing: false, pairingType: 'PROMPT',
        manifest: {manifestVersion: 1, appVersion: '1.0', permissions: ['READ_INSTALLED_APPS']}};
      if (key) payload['client-key'] = key;
      ws.send(JSON.stringify({type: 'register', id: 'register', payload: payload}));
    };
    ws.onmessage = function (event) {
      var m = null;
      try { m = JSON.parse(event.data); } catch (e) {}
      if (!m) return;
      if (m.type === 'registered') {
        try { localStorage.setItem(SSAP_KEY, m.payload['client-key']); } catch (e) {}
        ws.send(JSON.stringify({type: 'request', id: 'call', uri: 'ssap://' + uri}));
      } else if (m.id === 'call' || m.type === 'error') {
        if (m.id === 'register' && m.type === 'error') {
          refuse(SSAP_REFUSED, m);
        }
        finish(m.type !== 'error' && m.payload && m.payload.returnValue !== false ? m.payload : null);
      }
    };
    ws.onerror = function () { if (opened) finish(null); else viaService(); };
    ws.onclose = function (event) {
      if (event.code === 1008 || !opened) viaService(); else finish(null);
    };
    function viaService() {
      if (finished || moved) return;
      moved = true;
      clearTimeout(timer);
      timer = setTimeout(function () { finish(null); }, 100000);   // the service waits 90 s for the prompt
      luna('luna://' + self + '.service/ssap', {uri: uri, clientKey: key}, function (res) {
        if (res && res.clientKey) {
          try { localStorage.setItem(SSAP_KEY, res.clientKey); } catch (e) {}
        }
        if (res && res.refused) {
          try { localStorage.setItem(SSAP_REFUSED, '1'); } catch (e) {}   // the person said no on the TV
        }
        finish(res && res.payload && res.payload.returnValue !== false ? res.payload : null);
      });
    }
  }

  // LG's own screensaver (the clock) starts after its idle time and goes over FreeTV's, whatever FreeTV does: the TV's power state turns to
  // "Screen Saver". The remote control API can read that state and turn the screen on again, which sends LG's screensaver away. It asks
  // the TV once to allow it (power state and screen: turnOnScreen needs more than CONTROL_POWER); the key it gives back is kept.
  // It is asked when FreeTV opens (powerPair), while someone is looking: asked when the screensaver starts, nobody answered it.
  var POWER_KEY = 'fmtv.ssapPowerKey2', POWER_REFUSED = 'fmtv.ssapPowerRefused';
  var power = {on: false, ws: null, timer: 0, retry: 0, pairing: false, woke: 0, hook: null, pace: null};
  var POWER_MANIFEST = {manifestVersion: 1, appVersion: '1.0', permissions: ['READ_POWER_STATE', 'CONTROL_POWER', 'CONTROL_TV_SCREEN', 'CONTROL_DISPLAY']};

  function powerKey() {
    try { return localStorage.getItem(POWER_KEY); } catch (e) { return null; }
  }

  /** One request with the power permission (the key powerPair got): the screen off or on; done(ok). */
  function powerCall(uri, done) {
    var key = powerKey(), ws = null, finished = false;
    done = done || function () {};
    if (!webos || !key) { done(false); return; }
    var timer = setTimeout(function () { finish(false); }, 8000);
    function finish(ok) { if (finished) return; finished = true; clearTimeout(timer); try { ws.close(); } catch (e) {} done(ok); }
    try { ws = new WebSocket('ws://127.0.0.1:3000'); } catch (e) { finish(false); return; }
    ws.onopen = function () {
      ws.send(JSON.stringify({type: 'register', id: 'register', payload: {forcePairing: false, pairingType: 'PROMPT', manifest: POWER_MANIFEST, 'client-key': key}}));
    };
    ws.onmessage = function (event) {
      var m = null;
      try { m = JSON.parse(event.data); } catch (e) {}
      if (!m) return;
      if (m.type === 'registered') ws.send(JSON.stringify({type: 'request', id: 'call', uri: 'ssap://' + uri}));
      else if (m.id === 'call') finish(m.type !== 'error' && !(m.payload && m.payload.returnValue === false));
      else if (m.type === 'error') finish(false);
    };
    ws.onerror = function () { finish(false); };
  }

  // Closing apps (the "Memory" sheet): ssap://system.launcher/close. The TV asks once ("allow FreeTV to close apps?") and gives a key that is kept.
  var CLOSE_KEY = 'fmtv.ssapCloseKey', CLOSE_REFUSED = 'fmtv.ssapCloseRefused';
  var CLOSE_MANIFEST = {manifestVersion: 1, appVersion: '1.0', permissions: ['CLOSE']};

  function closeAllowed() { try { return !!localStorage.getItem(CLOSE_KEY); } catch (e) { return false; } }

  /** Closes the apps in ids, one after another, in one session; done({ok, closed, tried, asked}). Never prompts when quiet is true. */
  function closeApps(ids, quiet, done) {
    done = done || function () {};
    var key = null, ws = null, finished = false, i = 0, closed = 0, asked = false;
    try { key = localStorage.getItem(CLOSE_KEY); } catch (e) {}
    if (!webos || !ids.length) { done({ok: false, closed: 0, tried: 0, asked: false}); return; }
    if (!key && (quiet || refused(CLOSE_REFUSED))) { done({ok: false, closed: 0, tried: 0, asked: false, refused: refused(CLOSE_REFUSED)}); return; }
    var timer = setTimeout(function () { finish(false); }, key ? 20000 : 90000);   // with no key yet, the time to answer the TV's prompt
    function finish(ok) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      try { ws.close(); } catch (e) {}
      done({ok: ok, closed: closed, tried: i, asked: asked});
    }
    function next() {
      if (i >= ids.length) { finish(true); return; }
      ws.send(JSON.stringify({type: 'request', id: 'c' + i, uri: 'ssap://system.launcher/close', payload: {id: ids[i]}}));
    }
    try { ws = new WebSocket('ws://127.0.0.1:3000'); } catch (e) { finish(false); return; }
    ws.onopen = function () {
      if (!key) asked = true;
      var payload = {forcePairing: false, pairingType: 'PROMPT', manifest: CLOSE_MANIFEST};
      if (key) payload['client-key'] = key;
      ws.send(JSON.stringify({type: 'register', id: 'register', payload: payload}));
    };
    ws.onmessage = function (event) {
      var m = null;
      try { m = JSON.parse(event.data); } catch (e) {}
      if (!m) return;
      if (m.type === 'registered') {
        try { localStorage.setItem(CLOSE_KEY, m.payload['client-key']); localStorage.removeItem(CLOSE_REFUSED); } catch (e) {}
        next();
      } else if (m.id === 'register' && m.type === 'error') {
        if (key) { try { localStorage.removeItem(CLOSE_KEY); } catch (e) {} } else refuse(CLOSE_REFUSED, m);
        finish(false);
      } else if (m.id && m.id.charAt(0) === 'c') {
        if (m.type !== 'error' && !(m.payload && m.payload.returnValue === false)) closed++;
        i++;
        next();   // an app that was not running answers with an error: that is not a failure
      }
    };
    ws.onerror = function () { finish(false); };
  }

  /** Asks the TV for the power permission when FreeTV has none yet; done(ok). The TV shows its prompt (up to 90 seconds to answer). */
  function powerPair(done) {
    done = done || function () {};
    if (!webos || power.pairing) { done(false); return; }
    if (powerKey()) { done(true); return; }
    if (refused(POWER_REFUSED)) { done(false); return; }
    power.pairing = true;
    var ws = null, finished = false;
    var timer = setTimeout(function () { finish(false, null); }, 90000);
    function finish(ok, m) {
      if (finished) return;
      finished = true;
      power.pairing = false;
      clearTimeout(timer);
      if (!ok) refuse(POWER_REFUSED, m);
      try { ws.close(); } catch (e) {}
      done(ok);
    }
    try { ws = new WebSocket('ws://127.0.0.1:3000'); } catch (e) { finish(false, null); return; }
    ws.onopen = function () {
      ws.send(JSON.stringify({type: 'register', id: 'register', payload: {forcePairing: false, pairingType: 'PROMPT', manifest: POWER_MANIFEST}}));
    };
    ws.onmessage = function (event) {
      var m = null;
      try { m = JSON.parse(event.data); } catch (e) {}
      if (!m) return;
      if (m.type === 'registered') {
        try { localStorage.setItem(POWER_KEY, m.payload['client-key']); localStorage.removeItem(POWER_REFUSED); } catch (e) {}
        finish(true, m);
      } else if (m.id === 'register' && m.type === 'error') finish(false, m);
    };
    ws.onerror = function () { finish(false, null); };
  }

  function powerStop() {
    power.on = false;
    clearTimeout(power.timer);
    clearTimeout(power.retry);
    try { if (power.ws) power.ws.close(); } catch (e) {}
    power.ws = null;
  }

  function powerStart() {
    if (!webos || power.on) return;
    var key = powerKey();
    if (!key) return;   // no prompt while the screensaver is on: nobody is there to answer it (powerPair asks)
    power.on = true;
    var ws = null;
    function send(id, uri) { try { ws.send(JSON.stringify({type: 'request', id: id, uri: 'ssap://' + uri})); } catch (e) {} }
    function ask() {
      if (!power.on || power.ws !== ws) return;
      send('state', 'com.webos.service.tvpower/power/getPowerState');
      power.timer = setTimeout(ask, power.pace ? power.pace() : 1500);
    }
    function again() {
      if (!power.on || power.ws !== ws) return;
      clearTimeout(power.timer);
      power.ws = null;
      power.retry = setTimeout(function () { if (power.on) { power.on = false; powerStart(); } }, 3000);   // a long gap lets LG's clock in
    }
    try { ws = new WebSocket('ws://127.0.0.1:3000'); } catch (e) { power.on = false; return; }
    power.ws = ws;
    ws.onopen = function () {
      ws.send(JSON.stringify({type: 'register', id: 'register', payload: {forcePairing: false, pairingType: 'PROMPT', manifest: POWER_MANIFEST, 'client-key': key}}));
    };
    ws.onmessage = function (event) {
      var m = null;
      try { m = JSON.parse(event.data); } catch (e) {}
      if (!m) return;
      if (m.type === 'registered') {
        try { localStorage.setItem(POWER_KEY, m.payload['client-key']); } catch (e) {}
        ask();
      } else if (m.id === 'register' && m.type === 'error') {
        try { localStorage.removeItem(POWER_KEY); } catch (e) {}   // the TV forgot this key: powerPair asks again next time FreeTV opens
        powerStop();
      } else if (m.id === 'state' && m.payload) {
        // LG announces its screensaver ("Request Screen Saver", then "Screen Saver Ready", then the state "Screen Saver"): answering the
        // first with turnOnScreen sends it away before the clock shows. Only the screensaver: never the TV going off or to standby.
        var p = m.payload, coming = p.processing === 'Request Screen Saver' || p.processing === 'Screen Saver Ready';
        if ((p.state === 'Screen Saver' || (coming && Date.now() - power.woke > 1000)) && (!power.hook || power.hook())) {
          power.woke = Date.now();
          send('wake', 'com.webos.service.tvpower/power/turnOnScreen');
        }
      }
    };
    ws.onerror = ws.onclose = again;
  }

  // LG inputs: the antenna and the four HDMI ports, with the apps LG opens for them.
  var INPUTS = [
    {id: 'com.webos.app.livetv', key: 'live', label: null, symbol: 'live_tv'},
    {id: 'com.webos.app.hdmi1', key: 'hdmi1', label: 'HDMI 1', symbol: 'hdmi'},
    {id: 'com.webos.app.hdmi2', key: 'hdmi2', label: 'HDMI 2', symbol: 'hdmi'},
    {id: 'com.webos.app.hdmi3', key: 'hdmi3', label: 'HDMI 3', symbol: 'hdmi'},
    {id: 'com.webos.app.hdmi4', key: 'hdmi4', label: 'HDMI 4', symbol: 'hdmi'}
  ];

  // Not shown among LG's apps: the inputs above, LG's own home and launchers.
  var HIDDEN = /^(com\.webos\.app\.(livetv|hdmi\d|home|homeconnect|discovery|launcher)|com\.webos\.app\.inputpicker|com\.local\.nativehome|io\.freemytv|com\.gathin\.tvhome[\w.]*)$/;

  // Not shown among Samsung's apps: Smart Hub's own pieces, the platform's tools and players (but its browser,
  // Netflix and Prime Video, which live there too), services, keyboards and ad players. The rest is what Smart Hub shows.
  // Tizen 4 also lists Samsung's own pieces: the YouTube engine's hosts (cobalt-*: "App", "Youtube", "YoutubeTV"),
  // Bixby, search, previews, the weather and notification popups, Apple TV's stand-in and engine.
  // A 2020 TU8000 (Tizen 5.5) ships Prime Video as org.tizen.primevideo, next to a -dummy and a _companionapp.
  // A 2023 Q60C (Tizen 9 in Brazil) ships Globoplay as org.tizen.globoplayapp.
  // A 2023 CU7700 (Tizen 9) leaves `show` unset on ~500 apps: Samsung's system namespaces go, but for the store,
  // SmartThings, Apple TV (aria-video), TV Plus, Gaming Hub and Windows 365.
  var SAMSUNG_HIDDEN = new RegExp('^(org\\.volt\\.|org\\.tizen\\.(?!browser$|netflix|primevideo$|globoplay)|org\\.tizen\\.netflixlowmem$|ise-|ug-|d75857a5-)' +
      '|[Ss]ervice$|[Dd]aemon|Preview$|syspopup|[Hh]elper$|AdPlayer|AdSuite|[Kk]eyboard|\\.OTApp$' +
      '|^com\\.samsung\\.calendar-account-manager' +
      '|^com\\.samsung\\.tv\\.(?!store$|SmartThingsApp$|aria-video$|knox-browser-win365$|tvplus$|gaminghub$)' +
      '|^com\\.samsung\\.tizen\\.' +
      '|^com\\.samsung\\.(ep[-.]|rdm[-.]|SelfDiagnosis$|mtm-banner$|hitcomp$|video-test$)' +
      '|^com\\.sausng\\.' +
      '|^adplatform\\.' +
      '|^(unified-drm-|lib-|p2p-asm|mobilebff$|comss$|acm-watcher$|dmr_service_app$|aifw-|csapi-|capi-|ep-|test-|emergency-log-transmitter$|samsung-easy-support$)');

  // Samsung apps whose iconPath is Tizen's generic pinwheel (a valid image, so onerror never fires): our own icons.
  // Seen on a 2018 NU7675 (Tizen 4); Smart Hub draws their real icons from a folder apps can't read. On a 2017
  // MU6100 (Tizen 3) no iconPath loads at all, so common apps get a logo here: Simple Icons' (CC0), cropped and tinted
  // for the tiles, with a width and height so old WebKit sizes them like PNGs.
  var SAMSUNG_ICONS = {
    '9Ur5IzDKqV.TizenYouTube': 'icons/youtube.png',
    'evKhCgZelL.AmazonIgnitionLauncher2': 'icons/prime.png',
    'org.tizen.primevideo': 'icons/prime.png',
    'RN1MCdNq8t.Netflix': 'icons/netflix.svg',
    'org.tizen.netflix-app': 'icons/netflix.svg',
    'NvZ26VG9Yw.HBOGOLAG': 'icons/max.svg',
    'rJeHak5zRg.Spotify': 'icons/spotify.svg',
    'cexr1qp97S.Deezer': 'icons/deezer.svg',
    '5SLwh7m3En.TizenYouTubeKids': 'icons/youtubekids.svg',
    '4OAwqypfRT.RedBullTV': 'icons/redbull.svg',
    'UCJa2s9hhC.TED': 'icons/ted.svg',
    'QizQxC7CUf.PlayMovies': 'icons/googleplay.svg',
    'vIutycUzou.SteamLink': 'icons/steam.svg',
    'geUOM7qimf.FOXPlay': 'icons/fox.svg',
    'AprZAARz4r.Jellyfin': 'icons/jellyfin.svg',
    // ITVX's own background is in the SVG, so the tile takes ITVX's yellow-green (lift() and showLogo() in home.js).
    'OEvCiupaFR.ITVHub': 'icons/itvx.svg'
  };

  // The same logos by name (lowercase letters and digits only), for app ids the list above doesn't know: older TVs
  // (a 2016 KU6300, Tizen 2.4) can carry other ids for the same apps.
  // On a 2025 LS03F (Tizen 9), BBC iPlayer's iconPath is Tizen's pinwheel and Channel 4's a build-stamped
  // placeholder: both logos from Wikipedia, public domain in the US as text and simple shapes (PD-textlogo).
  var SAMSUNG_ICON_NAMES = {
    youtube: 'icons/youtube.png', primevideo: 'icons/prime.png', amazonprimevideo: 'icons/prime.png',
    netflix: 'icons/netflix.svg', max: 'icons/max.svg', spotify: 'icons/spotify.svg',
    deezer: 'icons/deezer.svg', youtubekids: 'icons/youtubekids.svg', redbulltv: 'icons/redbull.svg', ted: 'icons/ted.svg',
    steamlink: 'icons/steam.svg', jellyfin: 'icons/jellyfin.svg', paramount: 'icons/paramountplus.svg',
    paramountplus: 'icons/paramountplus.svg', crunchyroll: 'icons/crunchyroll.svg', twitch: 'icons/twitch.svg',
    plex: 'icons/plex.svg', appletv: 'icons/appletv.svg',
    bbciplayer: 'icons/bbciplayer.svg', channel4: 'icons/channel4.svg'
  };

  // Names Smart Hub gets wrong: HBO's app has none (so it never reached the shelf), others are long or old.
  var SAMSUNG_TITLES = {
    'NvZ26VG9Yw.HBOGOLAG': 'Max',
    'rJeHak5zRg.Spotify': 'Spotify',
    'evKhCgZelL.AmazonIgnitionLauncher2': 'Prime Video',
    'org.tizen.globoplayapp': 'Globoplay',
    'OEvCiupaFR.ITVHub': 'ITVX'   // "ITVX - fresh, free streaming." on a 2025 LS03F (Tizen 9)
  };

  // Samsung's settings menu on Tizen 3, which answers no "settings" app control.
  var SAMSUNG_MENU = 'org.tizen.menu';

  // Samsung's live TV viewer: it shows whichever source the TV is on (the antenna, or the HDMI picked here).
  var SAMSUNG_VIEWER = 'org.tizen.tv-viewer';

  // Smart Hub's own home screen, as an app (samsung_hub_shortcut). Opened from a drawer entry on a 2023 CU7000 (Tizen 9)
  // where another tool had made FreeTV the Home app; a TV without it answers with an error, and the drawer says so.
  var SAMSUNG_HUB = 'com.samsung.tv.csfs';

  var SAMPLE = [
    ['netflix', 'Netflix', '#E50914'], ['youtube.leanback.v4', 'YouTube', '#FF0033'], ['amazon', 'Prime Video', '#1A98FF'],
    ['com.disney.disneyplus-prod', 'Disney+', '#1838C8'], ['com.hbo.hbomax', 'Max', '#6C3BE0'],
    ['com.apple.appletv', 'Apple TV', '#B8BCC6'], ['globoplaywebos', 'Globoplay', '#FF5A1F'], ['spotify-beehive', 'Spotify', '#1DB954'],
    ['cdp-30', 'Plex', '#E5A00D'], ['com.crunchyroll.webapp', 'Crunchyroll', '#F47521'], ['com.webos.app.browser', 'Web Browser', '#3A7BD5'],
    ['com.palm.app.settings', 'Settings', '#8E8E93']
  ];

  // Newer webOS (11 tested) denies listLaunchPoints to Developer Mode apps, but still answers getAppLoadStatus for
  // one app id: these are checked one by one there. Their icons can't be read, so they get our logo where web/icons
  // has one, as on Samsung, and otherwise their name on the brand's color: [id, title, logo, color].
  var KNOWN = [
    ['netflix', 'Netflix', 'icons/netflix.svg'], ['youtube.leanback.v4', 'YouTube', 'icons/youtube.png'],
    ['canalplus', 'CANAL+'],
    ['amazon', 'Prime Video', 'icons/prime.png'], ['com.disney.disneyplus-prod', 'Disney+'],
    ['com.wbd.stream', 'HBO Max', 'icons/max.svg'], ['com.hbo.hbomax', 'Max', 'icons/max.svg'],
    ['com.apple.appletv', 'Apple TV'], ['hulu', 'Hulu'], ['com.peacock.tv', 'Peacock'], ['com.nfl.app', 'NFL'],
    ['globoplaywebos', 'Globoplay'], ['spotify-beehive', 'Spotify', 'icons/spotify.svg'],
    ['tv.twitch.tv.starshot.lg', 'Twitch', '', '#9146FF'], ['cdp-30', 'Plex', '', '#E5A00D'],
    ['org.jellyfin.webos', 'Jellyfin', 'icons/jellyfin.svg'], ['com.crunchyroll.webapp', 'Crunchyroll', '', '#F47521'],
    ['com.webos.app.browser', 'Web Browser', '', '#3A7BD5'], ['space.nuvio.webos', 'Nuvio TV', '', '#0E0F12'],
    ['org.litefin.app', 'Litefin', '', '#0F0A14']
  ];

  /** The apps the installer read from the TV (apps.js: id, title, icon file), as the home lists them. */
  function staticApps() {
    var data = window.TV_APPS, out = [];
    if (!data || !data.apps) return out;
    for (var i = 0; i < data.apps.length; i++) {
      var a = data.apps[i];
      if (!a.id || a.id === self || HIDDEN.test(a.id)) continue;
      out.push({id: a.id, title: a.title || a.id, icon: a.icon || '', color: a.iconColor || ''});
    }
    // Apps installed from FreeTV's own store since the list was read (the store service keeps them in localStorage).
    var extra = [];
    try { extra = JSON.parse(localStorage.getItem('fmtv.devApps')) || []; } catch (e) {}
    for (var j = 0; j < extra.length; j++) {
      var x = extra[j], known = false;
      if (!x || !x.id || x.id === self || HIDDEN.test(x.id)) continue;
      for (var k = 0; k < out.length; k++) if (out[k].id === x.id) known = true;
      if (!known) out.push({id: x.id, title: x.title || x.id, icon: x.icon || '', color: x.color || ''});
    }
    return out;
  }

  function fallbackApps(done) {
    var list = staticApps();
    if (list.length) done(list); else knownApps(done);
  }

  /** Our own logo for an LG app, for when the TV's icon doesn't load. */
  function knownLogo(id) {
    for (var i = 0; i < KNOWN.length; i++) if (KNOWN[i][0] === id) return KNOWN[i][2] || '';
    return '';
  }

  function knownApps(done) {
    var found = [], left = KNOWN.length, sent = false;
    function finish() {
      if (sent) return;
      sent = true;
      done(found.filter(function (x) { return x; }));
    }
    setTimeout(finish, 5000);   // an id that never answers doesn't hold the rest
    KNOWN.forEach(function (k, i) {
      luna('luna://com.webos.applicationManager/getAppLoadStatus', {appId: k[0]}, function (res) {
        if (res && res.exist) found[i] = {id: k[0], title: k[1], icon: k[2] || '', color: k[3] || ''};
        if (--left === 0) finish();
      });
    });
  }

  var self = 'io.freemytv';
  if (webos && window.PalmSystem && window.PalmSystem.identifier) self = window.PalmSystem.identifier.split(' ')[0];
  if (samsung) {
    try { self = window.tizen.application.getCurrentApplication().appInfo.id; } catch (e) {}
  }

  // MARK: - Samsung

  /** Samsung: Stremio Claude's web version (stremio/index.html in this package), on one title when it is given. */
  function samsungStremio(type, id) {
    var open = type && /^tt\d{5,10}$/.test(id || '') ? '#open=' + (type === 'series' ? 'series' : 'movie') + '/' + id : '';
    window.location.href = 'stremio/index.html' + open;
    return true;
  }

  function samsungApps(done) {
    try {
      window.tizen.application.getAppsInfo(function (list) {
        var out = [];
        // App ids named in shelf_apps stay even with show false, and are looked up when the list leaves them out:
        // Moonlight, installed in Developer Mode on a 2023 Q60C (Tizen 9), never reached the shelf though Smart Hub
        // lists it. Only whole ids, so a name in shelf_apps can't bring back the platform's hidden pieces.
        var ids = ((window.CONFIG || {}).shelfApps || []).filter(function (w) { return w.indexOf('.') > 0; });
        for (var i = 0; i < list.length; i++) {
          var a = list[i];
          if (!a.id || a.id === self || SAMSUNG_HIDDEN.test(a.id) || (a.show === false && ids.indexOf(a.id) < 0)) continue;
          out.push(samsungApp(a));
        }
        ids.forEach(function (id) {
          if (out.some(function (x) { return x.id === id; })) return;
          try { out.push(samsungApp(window.tizen.application.getAppInfo(id))); } catch (e) {}
        });
        // The built-in Netflix stays only when the store's Netflix isn't installed.
        var store = out.some(function (x) { return /\.Netflix$/.test(x.id); });
        if (store) out = out.filter(function (x) { return x.id.indexOf('org.tizen.netflix') !== 0; });
        // Smart Hub keeps its own order, which isn't readable: the same alphabetical order as All Apps elsewhere.
        out.sort(function (x, y) { var a = x.title.toLowerCase(), b = y.title.toLowerCase(); return a < b ? -1 : a > b ? 1 : 0; });
        done(out);
      }, function () { done([]); });
    } catch (e) {
      done([]);
    }
  }

  // Samsung's YouTube: the Tizen app, and the id older TVs give it.
  var SAMSUNG_YOUTUBE = /(\.TizenYouTube|^111299001912)$/;

  /**
   * A video in Samsung's YouTube ("v=VIDEOID", what the Custom tab passes as contentTarget): the "view" request with the video in its
   * PAYLOAD, the way Samsung's YouTube takes a video from outside. If this TV doesn't take it, YouTube just opens. Not tried by us.
   */
  function samsungVideo(id, target, done) {
    try {
      var data = new window.tizen.ApplicationControlData('PAYLOAD', [JSON.stringify({values: target})]);
      var control = new window.tizen.ApplicationControl('http://tizen.org/appcontrol/operation/view', null, null, null, [data]);
      window.tizen.application.launchAppControl(control, id, function () { if (done) done(true); }, function () { samsungLaunch(id, done); });
    } catch (e) {
      samsungLaunch(id, done);
    }
  }

  function samsungApp(a) {
    var icon = a.iconPath || '';
    if (icon && icon.indexOf('://') < 0) icon = 'file://' + icon;
    var title = SAMSUNG_TITLES[a.id] || a.name || a.id;
    // Older Smart Hubs (a 2015 JU6075) still list Amazon's app under its old name, with another id.
    if (/^Amazon( Instant)? Video$/i.test(title)) title = 'Prime Video';
    var key = String(title).toLowerCase().replace(/[^a-z0-9]/g, '');
    var byName = Object.prototype.hasOwnProperty.call(SAMSUNG_ICON_NAMES, key) ? SAMSUNG_ICON_NAMES[key] : '';
    if (SAMSUNG_ICONS[a.id] || byName) icon = SAMSUNG_ICONS[a.id] || byName;
    var dial = key === 'netflix' ? 'Netflix' : key === 'youtube' ? 'YouTube' : /^(amazon)?primevideo$/.test(key) ? 'Amazon' : '';
    if (dial) samsungDial[a.id] = dial;
    return {id: a.id, title: title, icon: icon, color: ''};
  }

  /**
   * Built-in apps whose id starts with a number (11101200001.Netflix, 111299001912.YouTube and
   * 111299001578.Amazon_Video on a 2015 JU6075, Tizen 2.3) are native, and tizen.application.launch doesn't open them;
   * the TV's own DIAL server, which phones cast through, does.
   */
  var samsungDial = {}, NATIVE = /^\d+(\.|$)/;
  /**
   * Netflix on 2017 and 2018 Samsungs (Tizen 3 and 4): launch answers success and Netflix stays black, Back and all
   * (MU6100, MU6122, NU7400, #257). Smart Hub's own number for it, through the TV's REST API, opens it normally, as
   * phones do; the TV may ask once whether to allow it, so that call waits for the person. From the app itself that
   * call may be refused (it worked from a computer; 1.5 still opened Netflix black on a MU6122, and on Tizen 9 a POST
   * to that server from the app is refused), so the TV's DIAL server on port 8080, which opened Netflix on a 2017
   * MU6179 from a computer (#483), comes next, and launch last.
   */
  var NETFLIX_HUB = '11101200001';

  function dialLaunch(name, done, port) {
    post('/ws/apps/' + name, 8000, done, port);
  }

  function hubLaunch(hubId, done) {
    post('/api/v2/applications/' + hubId, 30000, done);
  }

  /** A POST to the TV's own server on port 8001 (DIAL and its REST API), or on `port`; done(ok). */
  function post(path, timeout, done, port) {
    var x = new XMLHttpRequest(), over = false;
    x.open('POST', 'http://127.0.0.1:' + (port || 8001) + path, true);
    x.timeout = timeout;
    x.onreadystatechange = function () {
      if (x.readyState !== 4 || over) return;
      over = true;
      if (done) done(x.status === 200 || x.status === 201);
    };
    x.ontimeout = x.onerror = function () { if (!over) { over = true; if (done) done(false); } };
    x.setRequestHeader('Content-Type', 'text/plain; charset=utf-8');
    x.send('');
  }

  /**
   * A pick opened on its title (Watchmode's web address of it): what each service's app takes for it on this TV, ''
   * when the address has none (the app then opens plainly).
   * Samsung: only Prime Video takes one. Smart Hub's own shortcuts open its titles with the eden_resume operation and
   * {"values": "<GTI>"} under PAYLOAD (#483; Tizen 3 and 9). Disney+, Netflix and HBO Max take the request and open at
   * home whatever the address, the id or the operation (tried on Tizen 9, the app running or not), so the rest are
   * opened plainly, and not looked up.
   * LG: Prime Video and Apple TV take one as the launch's contentTarget (a 2021 NANO80 on webOS 6, #585). Prime Video
   * wants the bare GTI (the whole address opens it at home); Apple TV its tv.apple.com address, a show's as
   * /<country>/show/<id>: Watchmode gives a series as one episode's address, with the show in showId. Disney+ opens at
   * home there too.
   */
  function gti(link) { var m = /gti=(amzn1\.dv\.gti\.[0-9a-f-]+)/.exec(link); return m ? m[1] : ''; }

  function appleTitle(link) {
    var m = /^(https:\/\/tv\.apple\.com\/[a-z]{2}\/)(movie|show|episode)\/([^?#]+)(\?[^#]*)?/.exec(link);
    if (!m) return '';
    var show = /[?&]showId=(umc\.cmc\.[0-9a-z]+)(&|$)/.exec(m[4] || '');
    if (show) return m[1] + 'show/' + show[1];
    var id = /(^|\/)(umc\.cmc\.[0-9a-z]+)$/.exec(m[3]);
    if (!id || m[2] === 'episode') return '';   // an episode with no show named: the app opens plainly
    return m[1] + (m[2] === 'show' ? 'show/' + id[2] : 'movie/' + m[3]);
  }

  var TITLE_LINKS = samsung ? {prime: gti} : webos ? {prime: gti, appletv: appleTitle} : {};

  /** What the service's app is sent for this address, or ''. */
  function titleTarget(service, link) {
    return TITLE_LINKS.hasOwnProperty(service) ? TITLE_LINKS[service](String(link || '')) : '';
  }

  function samsungDeepLink(id, service, link, done) {
    var value = titleTarget(service, link);
    if (!value) { samsungLaunch(id, done); return; }
    try {
      var control = new window.tizen.ApplicationControl('http://samsung.com/appcontrol/operation/eden_resume', null, null, null,
          [new window.tizen.ApplicationControlData('PAYLOAD', [JSON.stringify({values: value})])]);
      window.tizen.application.launchAppControl(control, id, function () { if (done) done(true); },
          function () { samsungLaunch(id, done); });
    } catch (e) {
      samsungLaunch(id, done);
    }
  }

  /*
   * Broadcasters' apps that are only a doorway to their HbbTV service (BBC iPlayer, Channel 4, SVT Play): started by id
   * they show a loading wheel or land on Smart Hub. Their package names the service's address, and Samsung's own home
   * screen hands that to the TV's HbbTV viewer instead (#469, found by Vetro, tried on a 2025 QE55S95F). Only the address
   * goes along. Reading it needs the application.info privilege, so only a build made with samsung_hbbtv=true does it
   * (tizen/build.py).
   */
  var HBBTV_LINK = 'http://samsung.com/tv/metadata/hbbtv.link', HBBTV_VIEWER = 'org.tizen.hbbtv';

  /** The HbbTV address this app's package names, else ''. */
  function hbbtvLink(id) {
    if ((window.CONFIG || {}).hbbtv !== true) return '';
    try {
      var data = window.tizen.application.getAppMetaData(id) || [];
      for (var i = 0; i < data.length; i++) {
        if (data[i].key === HBBTV_LINK && /^https?:\/\/[^\s\/]+\S*$/i.test(data[i].value)) return data[i].value;
      }
    } catch (e) {}
    return '';
  }

  /** Opens that address in the TV's HbbTV viewer, or the app itself where the viewer won't; done(ok, the app now in front). */
  function samsungHbbtv(id, link, done) {
    function plain() { samsungLaunch(id, function (ok) { done(ok, id); }); }
    try {
      var control = new window.tizen.ApplicationControl('http://tizen.org/appcontrol/operation/default', null, null, null,
          [new window.tizen.ApplicationControlData('hbbtv', [link])]);
      window.tizen.application.launchAppControl(control, HBBTV_VIEWER, function () { done(true, HBBTV_VIEWER); }, plain);
    } catch (e) {
      plain();
    }
  }

  // Samsung TV Plus, as an app: on a 2023 QN55Q60C (Tizen 9.0) only this one opens it from another app. Its
  // deeplinker (com.samsung.tv.tvPlusDeeplinker, what Smart Hub starts) answers launch with success and shows nothing,
  // and com.samsung.tv.tvplus refuses to launch.
  var TV_PLUS = 'HEPsqFNie0.tvplusstandalone', tvPlusHere = null;

  /** TV Plus's app when this TV has it, else ''. */
  function samsungTvPlus() {
    if (tvPlusHere === null) {
      tvPlusHere = '';
      try { if (samsung && window.tizen.application.getAppInfo(TV_PLUS)) tvPlusHere = TV_PLUS; } catch (e) {}
    }
    return tvPlusHere;
  }

  function samsungLaunch(id, done) {
    var dial = samsungDial[id];
    function launch(otherwise) {
      try {
        window.tizen.application.launch(id, function () { if (done) done(true); }, otherwise);
      } catch (e) {
        otherwise();
      }
    }
    function failed() { if (done) done(false); }
    if (tizen34 && dial === 'Netflix') {
      hubLaunch(NETFLIX_HUB, function (ok) {
        if (ok) { if (done) done(true); return; }
        dialLaunch(dial, function (dialed) {
          if (dialed) { if (done) done(true); } else launch(function () { dialLaunch(dial, done); });
        }, 8080);
      });
      return;
    }
    // A native id: DIAL first (launch doesn't open those on Tizen 2.3), and launch where DIAL doesn't answer.
    if (dial && NATIVE.test(id)) {
      dialLaunch(dial, function (ok) { if (ok) { if (done) done(true); } else launch(failed); });
      return;
    }
    launch(dial ? function () { dialLaunch(dial, done); } : failed);
  }

  /**
   * The video sources the TV reports ([{type: 'TV' | 'HDMI' | ..., number}]), or null when it doesn't tell. With `all`,
   * the disconnected ones too: Tizen 4 lists an HDMI device on standby as disconnected (even the one on screen), and
   * tvwindow.setSource still switches to it, as Samsung's own source menu does.
   */
  function samsungSources(done, all) {
    try {
      window.tizen.systeminfo.getPropertyValue('VIDEOSOURCE', function (v) {
        done(v && v.connected ? (all ? v.connected.concat(v.disconnected || []) : v.connected) : null);
      }, function () { done(null); });
    } catch (e) {
      done(null);
    }
  }

  // MARK: - The antenna

  // The last antenna channel seen on screen (the viewer keeps Samsung TV Plus's too, and goes back to it).
  var CHANNEL_KEY = 'fmtv.channel';
  // The antenna's channels as last listed, by channelKey: noteChannel runs at every return to the home screen, and a
  // satellite list is up to 2,000 channels to read each time. Live TV reads it again, so a new scan is seen there.
  var antenna = null;

  function channelKey(c) { return c.major + '.' + c.minor + '.' + c.ptc; }

  /** The broadcast channels the TV has tuned in (the antenna's, not TV Plus's), or [] where it won't tell. */
  function broadcastChannels(done) {
    function got(l) {
      antenna = null;
      if (l.length) {
        antenna = {};
        for (var i = 0; i < l.length; i++) antenna[channelKey(l[i])] = true;
      }
      done(l);
    }
    function list(mode, next) {
      try {
        window.tizen.tvchannel.getChannelList(function (l) { if (l && l.length) got(l); else next(); }, next, mode, 0, 2000);
      } catch (e) {
        next();
      }
    }
    if (!window.tizen || !window.tizen.tvchannel) { done([]); return; }
    list('DIGITAL', function () { list('ALL', function () { got([]); }); });
  }

  /** Called when the home screen comes back: what the viewer last played, kept if it's one of the antenna's. */
  function noteChannel() {
    if (!samsung || !window.tizen || !window.tizen.tvchannel) return;
    var now;
    try { now = window.tizen.tvchannel.getCurrentChannel(); } catch (e) { return; }
    if (!now) return;
    function keep() {
      if (!antenna || !antenna[channelKey(now)]) return;
      try { localStorage.setItem(CHANNEL_KEY, JSON.stringify({major: now.major, minor: now.minor, ptc: now.ptc})); } catch (e) {}
    }
    if (antenna) keep(); else broadcastChannels(keep);
  }

  /** Tunes the antenna (its last channel, else the first), then done(); done() alone where the TV won't. */
  function tuneAntenna(done) {
    var sent = false;
    function finish() { if (!sent) { sent = true; done(); } }
    // A list or a tuner that never answers doesn't hold the viewer: 2.5 s for both.
    setTimeout(finish, 2500);
    broadcastChannels(function (l) {
      if (sent) return;   // too late: the viewer is up, and tuning now would change the channel under it
      if (!l.length) { finish(); return; }
      var last = null, pick = l[0];
      try { last = JSON.parse(localStorage.getItem(CHANNEL_KEY) || 'null'); } catch (e) {}
      for (var i = 0; last && i < l.length; i++) if (channelKey(l[i]) === channelKey(last)) pick = l[i];
      var option = {major: pick.major, minor: pick.minor};
      if (pick.ptc) option.ptc = pick.ptc;
      if (pick.sourceID) option.sourceID = pick.sourceID;
      if (pick.programNumber) option.programNumber = pick.programNumber;
      try {
        window.tizen.tvchannel.tune(option, {onsuccess: finish, onnosignal: finish, onprograminforeceived: function () {}}, finish);
      } catch (e) {
        finish();
      }
    });
  }

  /** Puts the TV on a source ("source:HDMI:2"), then brings the TV's viewer up to show it. */
  function samsungSource(spec, done) {
    var parts = spec.split(':'), type = parts[1], number = +parts[2];
    function show(ok) {
      if (!ok) { if (done) done(false); return; }
      samsungLaunch(SAMSUNG_VIEWER, function (shown) {
        if (!shown) {
          try { window.tizen.application.getCurrentApplication().hide(); } catch (e) {}
        }
        if (done) done(true);
      });
    }
    samsungSources(function (sources) {
      var source = null;
      for (var i = 0; sources && i < sources.length; i++) {
        if (sources[i].type === type && sources[i].number === number) source = sources[i];
      }
      // The antenna: its channel tuned first, or the viewer goes back to whatever it played last (Samsung TV Plus too).
      var tv = type === 'TV';
      if (!source) { if (tv) tuneAntenna(function () { show(true); }); else show(false); return; }
      try {
        window.tizen.tvwindow.setSource(source, function () { if (tv) tuneAntenna(function () { show(true); }); else show(true); },
          function () { if (tv) tuneAntenna(function () { show(true); }); else show(false); });
      } catch (e) {
        show(false);
      }
    }, true);
  }

  function samsungInputs(done) {
    var list = [{id: 'source:TV:1', key: 'live', label: null, symbol: 'live_tv', connected: true}];
    for (var n = 1; n <= 4; n++) list.push({id: 'source:HDMI:' + n, key: 'hdmi' + n, label: 'HDMI ' + n, symbol: 'hdmi', connected: true});
    samsungSources(function (sources) {
      if (sources) {
        for (var i = 1; i < list.length; i++) list[i].connected = false;
        for (var j = 0; j < sources.length; j++) {
          var s = sources[j];
          if (s.type === 'HDMI' && s.number >= 1 && s.number <= 4) list[s.number].connected = true;
        }
      }
      // The name the TV has for the device on each port (editName: "PlayStation 5", from HDMI-CEC or a name given in
      // the source menu), from the disconnected list too, since a console in rest mode is listed there; a console's
      // tile gets the gamepad. Seen on a 2023 UN58CU7700 (Tizen 9.0), whose ports otherwise all read "HDMI n".
      samsungSources(function (all) {
        for (var k = 0; all && k < all.length; k++) {
          var a = all[k], name = a.editName;
          if (a.type !== 'HDMI' || !(a.number >= 1 && a.number <= 4) || !name || /^hdmi\s*\d*$/i.test(name)) continue;
          list[a.number].label = name;
          if (/playstation|\bps[2-5]\b|xbox|nintendo|switch|console|steam|game/i.test(name)) list[a.number].symbol = 'gamepad';
        }
        done(list);
      }, true);
    });
  }

  /** Samsung's settings: whichever app answers the platform's "settings" request, else the TV's menu (Tizen 3). */
  function samsungSettings(done) {
    function menu() { samsungLaunch(SAMSUNG_MENU, done); }
    try {
      var control = new window.tizen.ApplicationControl('http://tizen.org/appcontrol/operation/setting', null, null, null, []);
      window.tizen.application.launchAppControl(control, null, function () { if (done) done(true); }, menu);
    } catch (e) {
      menu();
    }
  }

  // MARK: - Android TV

  // The Android app hands the page the keys its WebView would not (Back, OK, the colour keys) with LG's codes
  // (WebHome.onKey): they become key events home.js reads as on LG.
  if (android) {
    // The app tells the page what happened on the TV ('apps': an app was installed, removed or updated; 'resume'; 'home': Home pressed
    // with FreeTV in front): a 'freetvhost' event for home.js.
    window.FreeTVHostEvent = function (kind) {
      var ev;
      try { ev = document.createEvent('Event'); ev.initEvent('freetvhost', true, true); } catch (e) { return; }
      ev.detail = kind;
      document.dispatchEvent(ev);
    };
    window.FreeTVHostKey = function (type, code) {
      var ev;
      try { ev = document.createEvent('Event'); ev.initEvent(type, true, true); } catch (e) { return; }
      ev.keyCode = code; ev.which = code;
      (document.activeElement || document.body || document).dispatchEvent(ev);
    };
  }

  function hostJson(fn, fallback) {
    try { var v = JSON.parse(fn()); return v || fallback; } catch (e) { return fallback; }
  }

  // YouTube on Android TV: SmartTube (no ads) when it is there, else Google's. A video opens by its address.
  var ANDROID_YOUTUBE = ['org.smarttube.stable', 'org.smarttube.beta', 'com.teamsmart.videomanager.tv', 'com.liskovsoft.smarttubetv.beta', 'com.liskovsoft.smarttubetv', 'com.google.android.youtube.tv'];

  // Stremio Claude on Android TV: the title it should show (as webOS's open.json) and FreeTV's TMDB key go in its intent (WebHome.openStremio).
  function androidStremio(type, id) {
    var key = String((window.CONFIG && window.CONFIG.tmdbKey) || '').trim();
    try { return !!window.FreeTVHost.openStremio(type || '', id || '', key); } catch (e) { return false; }
  }

  function androidLaunch(id, params, done) {
    if (id === 'tv.stremioorigin.app') { var so = androidStremio('', ''); if (done) setTimeout(function () { done(so); }, 0); return; }
    var uri = '', t = params && params.contentTarget;
    if (t && ANDROID_YOUTUBE.indexOf(id) >= 0) {
      if (typeof t === 'string' && /^v=[\w-]+$/.test(t)) uri = 'https://www.youtube.com/watch?' + t;
      else if (t && t.intent === 'SearchContent' && t.intentParam) uri = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(t.intentParam);
    }
    var ok = false;
    try { ok = !!window.FreeTVHost.launch(id, uri); } catch (e) {}
    if (done) setTimeout(function () { done(ok); }, 0);
  }

  function TVcanInstall(id) { try { return !!window.FreeTVHost.canInstall(id); } catch (e) { return false; } }

  function androidInputs(done) {
    var list = hostJson(function () { return window.FreeTVHost.inputs(); }, []);
    var n = 0;
    done(list.map(function (x) {
      var live = x.id === 'live';
      if (!live) n++;
      return {id: x.id, key: live ? 'live' : 'hdmi' + n, label: live ? null : x.label, symbol: live ? 'live_tv' : 'hdmi', connected: x.connected !== false};
    }));
  }

  // MARK: - About this TV

  /** done({model, firmware, system, version, ip}), with '' for what the TV doesn't tell. */
  function about(done) {
    var out = {model: '', firmware: '', system: '', version: '', ip: ''}, left = 1, sent = false;
    function wait() { left++; }
    function finish() {
      if (--left > 0 || sent) return;
      sent = true;
      clearTimeout(timer);
      done(out);
    }
    var timer = setTimeout(function () { left = 1; finish(); }, 4000);   // a service that never answers doesn't hold the rest

    if (webos) {
      // The services LG's webOSTV.js reads for webOS.deviceInfo, and its public connection manager.
      wait();
      luna('luna://com.webos.service.tv.systemproperty/getSystemInfo', {keys: ['modelName', 'firmwareVersion', 'sdkVersion']}, function (res) {
        if (res) {
          out.model = res.modelName || '';
          out.firmware = res.firmwareVersion || '';
          if (!out.system && res.sdkVersion) out.system = 'webOS ' + res.sdkVersion;
        }
        finish();
      });
      wait();
      luna('luna://com.webos.service.systemservice/osInfo/query', {parameters: ['webos_release']}, function (res) {
        if (res && res.webos_release) out.system = 'webOS ' + res.webos_release;
        finish();
      });
      wait();
      luna('luna://com.palm.connectionmanager/getStatus', {}, function (res) {
        if (res) {
          var wired = res.wired || {}, wifi = res.wifi || {};
          if (wired.state === 'connected' && wired.ipAddress) out.ip = wired.ipAddress;
          else if (wifi.state === 'connected' && wifi.ipAddress) out.ip = wifi.ipAddress;
        }
        finish();
      });
      wait();
      // The app's own version: its appinfo.json, beside index.html.
      var x = new XMLHttpRequest();
      x.onreadystatechange = function () {
        if (x.readyState !== 4) return;
        try { out.version = JSON.parse(x.responseText).version || ''; } catch (e) {}
        finish();
      };
      try { x.open('GET', 'appinfo.json', true); x.send(); } catch (e) { finish(); }
    } else if (samsung) {
      var info = window.tizen.systeminfo;
      try { out.model = info.getCapability('http://tizen.org/system/model_name') || ''; } catch (e) {}
      try { out.system = 'Tizen ' + info.getCapability('http://tizen.org/feature/platform.version'); } catch (e) {}
      try { out.version = window.tizen.application.getCurrentApplication().appInfo.version || ''; } catch (e) {}
      var property = function (name, got) {
        wait();
        try {
          info.getPropertyValue(name, function (v) { got(v); finish(); }, function () { finish(); });
        } catch (e) {
          finish();
        }
      };
      // BUILD's buildVersion is the firmware (T-KTMDEUC-1250.4); its model is the panel's (UN55NU7100) where model_name is a code.
      property('BUILD', function (v) {
        if (v.buildVersion) out.firmware = v.buildVersion;
        if (v.model) out.model = v.model;
      });
      property('ETHERNET_NETWORK', function (v) {
        if (v.status === 'ON' && v.ipAddress) out.ip = v.ipAddress;
      });
      property('WIFI_NETWORK', function (v) {
        if (v.status === 'ON' && v.ipAddress && !out.ip) out.ip = v.ipAddress;
      });
    } else {
      out = {model: 'OLED55C1', firmware: '03.33.85', system: 'webOS 6.0', version: 'preview', ip: '192.168.1.50'};
    }
    finish();
  }

  // MARK: - Home, back here (Samsung)

  /*
   * Samsung's Home button always opens Smart Hub, and no app may take it (registerKey refuses it). With Home Settings >
   * Home button > FreeTV, while an app opened from here is in front, the TV's own server on port 8001 is asked once
   * a second whether it still shows it (GET /api/v2/applications/<id> answers {running, visible}); once it doesn't
   * (Home, or the app closed), or once Smart Hub's own view starts (homeUp), FreeTV comes to the front again. Home
   * pressed in FreeTV itself still opens Smart Hub, and nothing is asked while no app opened from here is in front.
   */
  var back = {timer: null, ids: [], seen: false, away: false, asks: 0, waits: 0, gone: 0, asking: false, on: false};
  // Only a build made with samsung_home_button=true has the manifest for it (tizen/build.py); not Tizen 2.
  var canReturn = samsung && !tizen2 && (window.CONFIG || {}).homeButton === true;

  // The server answers by an app's Smart Hub number (YouTube's 111299001912), which the app's own APIs never tell. By its
  // Tizen id it answers too, but for some apps (YouTube, which runs as com.samsung.tv.cobalt-yt) it says "not visible"
  // even in front, and the built-in ones it doesn't know at all: the number goes first where it's known. `0 vd_applist`
  // over SDB lists every app's (app_id).
  var HUB_IDS = {
    'org.tizen.netflix-app': '3201907018807', 'org.tizen.primevideo': '3201910019365', 'com.samsung.tv.aria-video': '3201807016597',
    'org.tizen.globoplayapp': '3202007021424', '9Ur5IzDKqV.TizenYouTube': '111299001912', 'MCmYXNxgcu.DisneyPlus': '3201901017640',
    'rJeHak5zRg.Spotify': '3201606009684', 'GHI3a0zMSx.XboxGamePass': '3202203026799', 'IkWsFHtOY9.Stremio': '3202306031311',
    'OGLLvqej7u.CrunchyrollWebApp': '3202302030097', '5b8c3eb16b.BeamCTVDev': '3202301029760',
    'DqEoaplKlw.bbchybrid': '3201601007670', 'OEvCiupaFR.ITVHub': '121299000089', 'OCaxbgg9v6.chfourctv': '111299002148'
  };

  function stopWatch() {
    if (back.timer) clearInterval(back.timer);
    back.timer = null;
  }

  /** done(true | false) for the first of ids the server knows, done(null) if it knows none, done(undefined) if no answer. */
  function visible(ids, done) {
    var i = 0;
    function next() {
      if (i >= ids.length) { done(null); return; }
      var x = new XMLHttpRequest(), over = false, id = ids[i++];
      x.open('GET', 'http://127.0.0.1:8001/api/v2/applications/' + encodeURIComponent(id), true);
      x.timeout = 1500;
      x.onreadystatechange = function () {
        if (x.readyState !== 4 || over) return;
        over = true;
        var r = null;
        try { r = JSON.parse(x.responseText); } catch (e) {}
        if (x.status === 200 && r && typeof r.visible === 'boolean') { ids.length = 0; ids.push(id); done(r.visible); }
        else if (x.status === 401 || x.status === 403) {
          // Refused, not unknown: a 2017 Tizen 3 set answers 401 from the network (#560). No other id fares better.
          try { console.warn('Home button: port 8001 answered ' + x.status + ' for ' + id); } catch (e) {}
          done(null);
        }
        else next();   // that id unknown there: the next one
      };
      x.ontimeout = x.onerror = function () { if (!over) { over = true; done(undefined); } };   // asked again next time
      x.send();
    }
    next();
  }

  /** Brings FreeTV to the front. As an app control (the manifest's reload="disable"), the page isn't loaded again. */
  function comeBack() {
    function launch() { try { window.tizen.application.launch(self); } catch (e) {} }
    try {
      var control = new window.tizen.ApplicationControl('http://tizen.org/appcontrol/operation/default', null, null, null, []);
      window.tizen.application.launchAppControl(control, self, null, launch);
    } catch (e) {
      launch();
    }
  }

  /*
   * Smart Hub, as a running app. Measured on a 2024 QN55S90DAGXZD (Tizen 9.0): pressing Home starts
   * `com.samsung.tv.homeupdateview`, which ends again a few seconds later. It went up at every Home press and at no
   * other moment, so its start is a second way to know Home was pressed, next to the server's `visible`, and the only
   * one for apps the server never calls visible: on a 2024 QN85CD it says so of every app installed in Developer Mode
   * (Nuvio from TizenBrew, and FreeTV itself), in front or not. Not a documented name: where it's missing, or the
   * list can't be read, only the server counts.
   */
  var HOME_VIEW = 'com.samsung.tv.homeupdateview';

  /** done(true | false) whether Smart Hub's view runs, done(null) if the list can't be read. */
  function homeUp(done) {
    try {
      window.tizen.application.getAppsContext(function (contexts) {
        for (var i = 0; i < contexts.length; i++) {
          if (contexts[i].appId === HOME_VIEW) { done(true); return; }
        }
        done(false);
      }, function () { done(null); });
    } catch (e) { done(null); }
  }

  function watchBack(id) {
    stopWatch();
    if (!back.on || !id) return;
    back.ids = HUB_IDS[id] ? [HUB_IDS[id]] : [id];
    back.seen = false;
    back.away = false;
    back.asks = 0;
    back.waits = 0;
    back.gone = 0;
    back.asking = false;
    back.wasUp = null;
    back.homeAsking = false;

    /*
     * One question, and the confirmation right behind it. A hidden page's timers are held to once a second (Chromium
     * throttles them; the 400 ms below only holds while the page shows), but an XMLHttpRequest's callback isn't: asking
     * again from inside it answers in about 30 ms. It matters, because for some apps the server says "not visible" for
     * a single second and then says "visible" again while they draw on behind Smart Hub (HBO Max and Disney+ on a 2024
     * Tizen 9 TV): a confirmation that waits for the next second misses that window and the home screen never comes
     * back. Still two readings, so one stray "not visible" in the middle of a film doesn't bring it over.
     */
    function ask() {
      if (!back.timer || back.asking) return;
      // It never showed (50 questions): the server is left alone. Smart Hub's view is still watched, if it can be.
      if (!back.seen && back.asks >= 50) { if (back.wasUp === null) stopWatch(); return; }
      back.asks++;
      back.asking = true;
      visible(back.ids, function (on) {
        back.asking = false;
        if (!back.timer) return;
        if (on === null) { stopWatch(); return; }   // the server doesn't know it: left alone
        if (on === true) { back.seen = true; back.gone = 0; return; }
        if (on === false && back.seen && document.hidden) {
          if (++back.gone >= 2) { stopWatch(); comeBack(); return; }
          ask();   // now, not next second: the window can be that short
        }
      });
    }

    back.timer = setInterval(function () {
      // Back here, or the app never came to the front (20 s): nothing to watch. Until then it may still be opening.
      if (!document.hidden) { if (back.away || ++back.waits > 50) stopWatch(); return; }
      back.away = true;
      // Smart Hub going up says Home was pressed even when the server keeps calling the app visible, or never did.
      if (!back.homeAsking) {
        back.homeAsking = true;
        homeUp(function (up) {
          back.homeAsking = false;
          if (!back.timer || up === null) return;
          if (up === true && back.wasUp === false && document.hidden) { stopWatch(); comeBack(); return; }
          back.wasUp = up;   // only its start counts, so one already up when the app opened is left alone
        });
      }
      ask();
    }, 400);
  }

  // MARK: - The TV, whichever it is

  return {
    name: webos ? 'webos' : samsung ? 'tizen' : android ? 'android' : 'browser',

    /** The YouTube app the Custom tab opens its channels in: YouTube AdFree on LG (it takes LG's YouTube id), Samsung's own YouTube. */
    youtube: samsung ? ['9Ur5IzDKqV.TizenYouTube', '111299001912'] : android ? ANDROID_YOUTUBE : ['youtube.leanback.v4'],

    /** Android TV: whether an app FreeTV can install from GitHub (Stremio Origin) is installable here, installing it, and how it goes. */
    /** Android TV: opens Stremio Claude on one title (type movie|series, an IMDb id); true when Android took it. */
    openStremio: function (type, id) { return samsung ? samsungStremio(type, id) : android && androidStremio(type, id); },

    canInstall: function (id) { try { return android && !!window.FreeTVHost.canInstall(id); } catch (e) { return false; } },
    /** Continue watching, as the TV's apps publish it: [{key, id, app, title, ep, pct, left (min), at, pic}]; [] elsewhere. */
    watching: function () { return android && window.FreeTVHost.watching ? hostJson(function () { return window.FreeTVHost.watching(); }, []) : []; },
    /** Read again in the background: a 'watching' event tells when it changed. */
    refreshWatching: function () { try { if (android) window.FreeTVHost.refreshWatching(); } catch (e) {} },
    openWatching: function (key) { try { return android && !!window.FreeTVHost.openWatching(key); } catch (e) { return false; } },
    /** The app's own settings (remote buttons, power-on, backups), and its own home screen instead of this one. */
    openOptions: function () { try { return android && !!window.FreeTVHost.openOptions(); } catch (e) { return false; } },
    classicLook: function () { try { if (android) window.FreeTVHost.classicLook(); } catch (e) {} },
    install: function (id) { try { window.FreeTVHost.install(id); return true; } catch (e) { return false; } },
    /** Android TV's Store: [{id, title, desc: [pt, en, es], version, versionCode, size, installed, installedCode, tooOld}]; uninstalling (Android asks). */
    storeApps: function (refresh) { return android ? hostJson(function () { return window.FreeTVHost.storeApps(!!refresh); }, []) : []; },
    uninstall: function (id) { try { return android && !!window.FreeTVHost.uninstall(id); } catch (e) { return false; } },
    installState: function () { try { return String(window.FreeTVHost.installState() || ''); } catch (e) { return ''; } },

    /** Puts the TV in standby (the sleep timer), through the remote control API; done(ok). */
    turnOff: function (done) {
      if (!webos) { if (done) done(false); return; }
      var ws = null, over = false, key = null;
      function finish(ok) { if (over) return; over = true; try { ws.close(); } catch (e) {} if (done) done(ok); }
      try { key = localStorage.getItem(POWER_KEY); } catch (e) {}
      try { ws = new WebSocket('ws://127.0.0.1:3000'); } catch (e) { finish(false); return; }
      setTimeout(function () { finish(false); }, 15000);
      ws.onopen = function () {
        var payload = {forcePairing: false, pairingType: 'PROMPT',
          manifest: {manifestVersion: 1, appVersion: '1.0', permissions: ['READ_POWER_STATE', 'CONTROL_POWER', 'CONTROL_TV_SCREEN', 'CONTROL_DISPLAY']}};
        if (key) payload['client-key'] = key;
        ws.send(JSON.stringify({type: 'register', id: 'register', payload: payload}));
      };
      ws.onmessage = function (event) {
        var m = null;
        try { m = JSON.parse(event.data); } catch (e) {}
        if (!m) return;
        if (m.type === 'registered') ws.send(JSON.stringify({type: 'request', id: 'off', uri: 'ssap://system/turnOff'}));
        else if (m.id === 'off') finish(m.type !== 'error');
        else if (m.id === 'register' && m.type === 'error') finish(false);
      };
      ws.onerror = ws.onclose = function () { finish(false); };
    },

    /** While FreeTV's screensaver is on (true), LG's own is kept away; false when it ends. */
    holdScreen: function (on) { if (on) powerStart(); else powerStop(); },

    /** Watch for LG's screensaver while FreeTV is on screen: when it comes, fn() says whether FreeTV takes over (it shows its own
        and returns true, and LG's is sent away) or leaves it (false). */
    watchScreen: function (fn, pace) { power.hook = fn; power.pace = pace || null; powerStart(); },

    /** Asks once, while someone is looking, for what holdScreen needs; done(ok). */
    pairScreen: powerPair,

    /** Whether the TV has already allowed FreeTV to read its apps (the remote API's first key), and asking for it (the TV prompts once). */
    appsPaired: function () { try { return !!localStorage.getItem(SSAP_KEY); } catch (e) { return false; } },
    pairApps: function (done) { ssap('com.webos.applicationManager/listLaunchPoints', function (r) { done(!!r); }); },

    /** Closes these apps (LG): done({ok, closed, tried, asked}). The first time the TV asks the person to allow it (once). */
    closeApps: closeApps,
    canCloseApps: function () { return webos && closeAllowed(); },

    /** The screen off (the sound and the TV stay on; any key turns it on again) or on; done(ok). LG, with the power permission. */
    screenOff: function (done) { powerCall('com.webos.service.tvpower/power/turnOffScreen', done); },
    screenOn: function (done) { powerCall('com.webos.service.tvpower/power/turnOnScreen', done); },

    /** Whether holdScreen can keep LG's screensaver away (the TV has allowed it). */
    canHoldScreen: function () { return webos && !!powerKey(); },
    /** The key the TV gave FreeTV for the screen (for the screen guard that runs while another app is in front). */
    screenKey: function () { return webos ? powerKey() || '' : ''; },

    /** A TV with 1 to 1.5 GB (the lite class above): pictures past 1920 wide are kept from it. */
    lite: lite,

    /** Tizen 2.3 and 2.4 don't trust Let's Encrypt's root (getMeteo in data.js): what only answers under it isn't offered. */
    oldRoots: tizen2,

    /**
     * Whether an app can open the TV's settings. Not on Tizen 2 (a 2016 KU6300): the "settings" request and
     * org.tizen.menu both answer success and nothing shows, and the remote API ignores MENU and HOME. Nor on Tizen 3
     * and 4, where org.tizen.menu freezes the TV (#257): the remote's own Settings button still works there.
     */
    canOpenSettings: !tizen2 && !tizen34,

    /** Whether a pick of this service ("prime") can open on its title here: Watchmode is asked only then. */
    takesTitle: function (service) { return TITLE_LINKS.hasOwnProperty(service); },

    /** Samsung: Home pressed in an app opened from here can bring FreeTV back (Home Settings > Home button). */
    canReturnHome: canReturn,

    returnHome: function (on) { back.on = canReturn && !!on; if (!back.on) stopWatch(); },

    /** Samsung, a build made with samsung_hub_shortcut=true: the drawer has a Smart Hub button. */
    canOpenHub: samsung && (window.CONFIG || {}).smartHub === true,
    /** Opens Samsung's own home screen; done(ok). Never watched for the Home button (watchBack): FreeTV would come
     *  back over whatever the person opens from Smart Hub. */
    smartHub: function (done) {
      stopWatch();
      if (samsung) samsungLaunch(SAMSUNG_HUB, done);
      else if (done) done(false);
    },

    /** Installed apps, as the TV's launcher lists them: [{id, title, icon, color}]; on LG, Live TV is one more; on Samsung with
        TizenBrew, its YouTube AdFree and Twitch AdFree modules ("tizenbrew:npm/<package>"). Both get FreeTV's Store icon. */
    apps: function (done) {
      this.appsOnly(function (list) {
        if (webos) {
          list.push({id: 'com.webos.app.livetv', title: tr('TV em direto', 'Live TV', 'TV en directo'), icon: '', color: '#1C7BFF', symbol: 'live_tv', tile: 'tiles/livetv.png'});
          // FreeTV's own store (Community apps): an icon like any other, which opens that screen instead of an app.
          list.push({id: 'freetv.store', title: tr('Loja', 'Store', 'Tienda'), icon: '', color: '#FF4D79', symbol: 'apps', tile: 'tiles/store.png'});
        }
        if (android) {
          // Stremio Claude (our Stremio Origin), when it is not on the TV: an icon that installs it from its GitHub release (home.js offerInstall).
          var STREMIO = 'tv.stremioorigin.app', has = false;
          for (var i = 0; i < list.length; i++) if (list[i].id === STREMIO) has = true;
          if (!has && TVcanInstall(STREMIO)) list.push({id: 'freetv.get:' + STREMIO, title: 'Stremio Claude', icon: '', color: '#7B5BF5', symbol: 'play'});
          // FreeTV's Store for Android TV (home.js INFO.astore): apps from GitHub, each APK's SHA-256 pinned in the catalog.
          list.push({id: 'freetv.store', title: tr('Loja', 'Store', 'Tienda'), icon: '', color: '#FF4D79', symbol: 'apps', tile: 'tiles/store.png'});
        }
        if (samsung) {
          // Stremio Claude's web version (stremio/, only in Samsung's package): it takes the native app's id, so FreeTV's shelf, "Open in Stremio
          // Claude" and the rest treat it as the same app.
          list.push({id: 'tv.stremioorigin.app', title: 'Stremio Claude', icon: '', color: '#7B5BF5', symbol: 'play'});
        }
        if (samsung && window.TizenBrew) {
          // With TizenBrew on the TV: YouTube AdFree and Twitch AdFree (its modules) are apps like any other, and FreeTV's Store
          // icon opens the community modules (tizenbrew.js). Without it, the Store icon explains how to get TizenBrew.
          if (window.TizenBrew.installed(list)) {
            window.TizenBrew.RECOMMENDED.forEach(function (m) {
              if (m.shelf) list.push({id: 'tizenbrew:' + m.full, title: m.title, icon: m.icon, color: ''});
            });
          }
          list.push({id: 'freetv.store', title: tr('Loja', 'Store', 'Tienda'), icon: '', color: '#FF4D79', symbol: 'apps', tile: 'tiles/store.png'});
        }
        done(list);
      });
    },

    appsOnly: function (done) {
      if (samsung) { samsungApps(done); return; }
      if (android) {
        var host = hostJson(function () { return window.FreeTVHost.apps(); }, []);
        done(host.filter(function (a) { return a && a.id && !HIDDEN.test(a.id); }).map(function (a) {
          return {id: a.id, title: a.title || a.id, icon: a.icon || '', color: '', banner: !!a.banner};
        }));
        return;
      }
      if (!webos) {
        done(SAMPLE.map(function (s) { return {id: s[0], title: s[1], icon: '', color: s[2]}; }));
        return;
      }
      function list(res) {
        var out = [], at = {};
        var points = res && res.launchPoints ? res.launchPoints : [];
        for (var i = 0; i < points.length; i++) {
          var p = points[i];
          if (!p.id || p.id === self || HIDDEN.test(p.id)) continue;
          var app = {id: p.id, title: p.title || p.id, icon: p.largeIcon || p.icon || '', color: p.bgColor || p.iconColor || '',
            logo: knownLogo(p.id)};
          // A site pinned to LG's home screen is a launch point of the browser, under the browser's id (#534): one app
          // per id, the app's own launch point (`<id>_default`) in its place, or the shelf fills with copies.
          var k = '#' + p.id;
          if (at[k] === undefined) { at[k] = out.length; out.push(app); }
          else if (p.launchPointId === p.id + '_default') out[at[k]] = app;
        }
        return out;
      }
      luna('luna://com.webos.applicationManager/listLaunchPoints', {}, function (res) {
        if (res) { done(list(res)); return; }
        // Denied to Developer Mode apps (webOS 6 and newer): once the TV has allowed the remote control API, it lists
        // every app with its icon; until then, the known apps the TV says it has, while the TV asks once (an answer
        // only counts from the next load on, and a "no" isn't asked again).
        var paired = false, no = false;
        try { paired = !!localStorage.getItem(SSAP_KEY); } catch (e) {}
        no = refused(SSAP_REFUSED);
        if (paired) {
          ssap('com.webos.applicationManager/listLaunchPoints', function (res2) {
            if (res2) done(list(res2)); else fallbackApps(done);
          });
          return;
        }
        if (staticApps().length) { fallbackApps(done); return; }   // no prompt on the TV when the list is already here
        knownApps(done);
        if (!no) ssap('com.webos.applicationManager/listLaunchPoints', function () {});
      });
    },

    /** Samsung: keeps the antenna channel on screen, which Live TV goes back to. */
    noteChannel: noteChannel,

    /** Opens an app (or an input); done(ok). */
    launch: function (id, params, done) {
      if (android) { androidLaunch(id, params, done); return; }
      if (samsung) {
        stopWatch();
        if (id === 'tv.stremioorigin.app') { samsungStremio('', ''); if (done) setTimeout(function () { done(true); }, 0); return; }
        if (id.indexOf('tizenbrew:') === 0) window.TizenBrew.launch(id.slice(10), done);
        else if (id.indexOf('source:') === 0) samsungSource(id, done);
        else {
          var opened = function (ok, front) { if (ok) watchBack(front || id); if (done) done(ok); };
          var title = params && params.link && titleTarget(params.service, params.link), hbbtv = title ? '' : hbbtvLink(id);
          if (title) samsungDeepLink(id, params.service, params.link, opened);
          else if (params && params.contentTarget && SAMSUNG_YOUTUBE.test(id)) samsungVideo(id, params.contentTarget, opened);
          else if (hbbtv) samsungHbbtv(id, hbbtv, opened);
          else samsungLaunch(id, opened);
        }
        return;
      }
      if (!webos) {
        if (done) setTimeout(function () { done(true); }, 0);
        return;
      }
      // A pick's title (home.js sends Watchmode's address and the service): only what that app takes goes along.
      if (params && params.link !== undefined) {
        var target = titleTarget(params.service, params.link);
        params = target ? {contentTarget: target} : null;
      }
      luna('luna://com.webos.applicationManager/launch', params ? {id: id, params: params} : {id: id}, function (res) {
        if (done) done(!!res);
      });
    },

    /** Samsung TV Plus's app id where the Live TV button can open it (Samsung), else ''. */
    tvPlus: samsungTvPlus,

    /** The antenna and HDMI inputs; `connected` when the TV says a device is on (when it tells). */
    inputs: function (done) {
      if (samsung) { samsungInputs(done); return; }
      if (android) { androidInputs(done); return; }
      var list = INPUTS.map(function (x) { return {id: x.id, key: x.key, label: x.label, symbol: x.symbol, connected: true}; });
      if (!webos) {
        list[2].connected = false;
        list[3].connected = false;
        list[4].connected = false;
        done(list);
        return;
      }
      luna('luna://com.webos.service.eim/getAllInputStatus', {}, function (res) {
        var devices = res && res.devices ? res.devices : null;
        if (devices) {
          for (var i = 1; i < list.length; i++) {
            for (var j = 0; j < devices.length; j++) {
              var d = devices[j];
              if (d.appId !== list[i].id) continue;
              // Some sets (a 2019 55SM8100, webOS 4.5) say connected for every HDMI port; hdmiPlugIn tells the cable.
              list[i].connected = typeof d.hdmiPlugIn === 'boolean' ? d.hdmiPlugIn : d.connected !== false;
              // A name the person gave the input on the TV ("PS5"), if any.
              if (d.label && !/^hdmi\s*\d$/i.test(d.label)) list[i].label = d.label;
            }
          }
        }
        done(list);
      });
    },

    /** The TV's own settings; done(ok). */
    settings: function (done) {
      if (android) androidLaunch('settings', null, done);
      else if (samsung) samsungSettings(done);
      else this.launch('com.palm.app.settings', null, done);
    },

    /** The TV's model, firmware, system, IP address and this app's version, for About this TV. */
    about: about,

    /** LG: keeps the TV's screensaver away while ours will take over (`hold` says when). */
    holdScreenSaver: holdScreenSaver,

    /** Back on the first screen: back to wherever the person came from. */
    back: function () {
      if (samsung) {
        try { window.tizen.application.getCurrentApplication().hide(); } catch (e) {}
        return;
      }
      if (window.PalmSystem && window.PalmSystem.platformBack) window.PalmSystem.platformBack();
    },

    /** The TV's time zone ("America/Sao_Paulo"), or ''. */
    zone: function () {
      if (samsung) {
        try { return window.tizen.time.getLocalTimezone() || ''; } catch (e) {}
      }
      if (android) {
        try { return String(window.FreeTVHost.zone() || ''); } catch (e) {}
      }
      try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; }
    },

    /** Key codes: the arrows, OK and the TV's Back (LG 461, Samsung 10009). */
    keys: {left: 37, up: 38, right: 39, down: 40, ok: 13, back: samsung ? 10009 : 461}
  };
})();
