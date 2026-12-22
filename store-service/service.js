'use strict';
/*
 * The Luna service the FreeTV screen talks to (luna://com.gathin.tvhome.store/...): status, install, job.
 * The logic is in store.js. The Developer Mode SSH key is the file state/key.pem, put there once by tools/provision_store.js
 * when FreeTV is installed from the computer (the page cannot write it: this service has no method for that).
 */
var fs = require('fs'), path = require('path'), Service = require('webos-service');
// Loaded when a method needs them (the SSH library is most of this service's memory: sysinfo, which FreeTV's RAM line calls every
// few seconds, must not pay for it).
var Store = function (options) { return new (require('./store').Store)(options); };
var youtube = { search: function (q, done) { require('./youtube').search(q, done); } };

var service = new Service('com.gathin.tvhome.store');
// A promise that fails with nobody to catch it, or a throw in a callback, is written to the log and the service goes on: before,
// it could stop answering, and the screen waited for each call's timeout (up to 70 s) with the Store, updates and the rest.
process.on('unhandledRejection', function (e) { console.log('unhandled: ' + String(e && e.stack || e).slice(0, 400)); });
process.on('uncaughtException', function (e) { console.log('uncaught: ' + String(e && e.stack || e).slice(0, 400)); });
var dir = path.join(__dirname, 'state'), keyFile = path.join(dir, 'key.pem');
var store = null, rootStore = null;
// A rooted TV (Homebrew Channel): root.js runs the store's commands as root, and Developer Mode (its SSH, its key, its renewal) is
// not needed. Every method that reaches the TV's shell asks first whether the TV is rooted (cached a minute).
var root = new (require('./root').Root)(service);
var register0 = service.register.bind(service);
service.register = function (name, fn) { return register0(name, function (message) { root.config(function () { fn(message); }); }); };

function readKey() {
  try { return fs.readFileSync(keyFile, 'utf8'); } catch (e) { return ''; }
}

function current() {
  if (root.on()) {
    if (!rootStore) rootStore = Store({root: root, log: function (m) { console.log(m); }});
    rootStore.github = readJson(path.join(dir, 'github-repos.json'), []).filter(function (x) { return typeof x === 'string'; });
    return rootStore;
  }
  var key = readKey();
  if (!key) { store = null; return null; }
  var noShell = function () {
    return root.lost()
      ? 'Homebrew Channel ha perdido el root (pasa cuando se actualiza solo). Reinicia la tele de verdad: desenchúfala 30 segundos y vuelve a enchufarla.'
      : 'El Modo Desarrollador de la tele está apagado o ha caducado: actívalo en la app Developer Mode, o vuelve a instalar FreeTV desde pharmajava.github.io/FREETVAPPWEB.';
  };
  if (!store || store.key !== key) {
    store = Store({key: key, log: function (m) { console.log(m); }});
    store.hardenState();   // key.pem back to 640 (a reinstall makes it readable by every app)
  }
  store.noShell = noShell;
  store.github = readJson(path.join(dir, 'github-repos.json'), []).filter(function (x) { return typeof x === 'string'; });
  return store;
}

service.register('status', function (message) {
  var s = current();
  if (!s) { message.respond({returnValue: true, provisioned: false, ready: false, job: null}); return; }
  s.check().then(function (r) {
    message.respond({returnValue: true, provisioned: true, root: root.on(), ready: r.ok, error: r.error || '', job: s.job});
  }).catch(function (e) { message.respond({returnValue: true, provisioned: true, root: root.on(), ready: false, error: String(e && e.message || e), job: s.job}); });
});

service.register('install', function (message) {
  var s = current(), p = message.payload || {};
  if (!s) { message.respond({returnValue: false, error: 'FreeTV todavía no tiene permiso para instalar desde la tele: vuelve a instalar FreeTV desde pharmajava.github.io/FREETVAPPWEB (la tienda viene siempre activada).'}); return; }
  var r = s.start(String(p.id || ''), String(p.flag || ''), p.update === true);
  message.respond(r.ok ? {returnValue: true} : {returnValue: false, error: r.error});
});

/**
 * GitHub projects as catalogue entries. githubApps: the ones FreeTV brings and the person's. githubAdd {repo}: a link or owner/repo; it is
 * resolved first (it must have an .ipk and its SHA-256 in its latest release) and only then kept. githubRemove {repo}.
 */
var GH_FILE = path.join(dir, 'github-repos.json');
service.register('githubApps', function (message) {
  var s = current();
  if (!s) { message.respond({returnValue: false, error: 'sin permiso'}); return; }
  s.connect().then(function (conn) {
    return s.githubPackages(conn).then(function (list) {
      try { conn.end(); } catch (e) {}
      message.respond({returnValue: true, packages: list, mine: s.github, defaults: require('./store').GITHUB_DEFAULT});
    });
  }).catch(function (e) { message.respond({returnValue: false, error: String(e && e.message || e)}); });
});
service.register('githubAdd', function (message) {
  var s = current(), St = require('./store'), repo = St.githubRepo((message.payload || {}).repo);
  if (!s) { message.respond({returnValue: false, error: 'sin permiso'}); return; }
  if (!repo) { message.respond({returnValue: false, error: 'Eso no parece un enlace de GitHub (https://github.com/usuario/proyecto).'}); return; }
  s.connect().then(function (conn) {
    return s.githubPackage(conn, repo).then(function (pkg) {
      try { conn.end(); } catch (e) {}
      var mine = s.github.filter(function (x) { return x !== repo; });
      if (St.GITHUB_DEFAULT.indexOf(repo) < 0) mine.push(repo);
      writeJson(GH_FILE, mine.slice(-12));
      message.respond({returnValue: true, package: pkg});
    }, function (e) { try { conn.end(); } catch (x) {} message.respond({returnValue: false, error: String(e && e.message || e)}); });
  }).catch(function (e) { message.respond({returnValue: false, error: String(e && e.message || e)}); });
});
service.register('githubRemove', function (message) {
  var s = current(), repo = require('./store').githubRepo((message.payload || {}).repo);
  if (!s || !repo) { message.respond({returnValue: false, error: 'no'}); return; }
  writeJson(GH_FILE, s.github.filter(function (x) { return x !== repo; }));
  message.respond({returnValue: true});
});

/** Which installed apps have a newer version in the catalogue: {updates: [{id, title, from, to, flag}], installed: {id: version}}. */
service.register('updates', function (message) {
  var s = current();
  if (!s) { message.respond({returnValue: false, error: 'sin permiso'}); return; }
  s.connect().then(function (conn) {
    return s.updates(conn).then(function (r) { try { conn.end(); } catch (e) {} message.respond({returnValue: true, updates: r.list, installed: r.installed, sizes: r.sizes, freeMb: r.freeMb}); },
      function (e) { try { conn.end(); } catch (x) {} message.respond({returnValue: false, error: String(e && e.message || e)}); });
  }, function (e) { message.respond({returnValue: false, error: String(e && e.message || e)}); });
});

/** Updates every installed app that has a newer version (not the ones that need a confirmation). Progress: `job`, field batch. */
service.register('updateAll', function (message) {
  var s = current();
  if (!s) { message.respond({returnValue: false, error: 'FreeTV todavía no tiene permiso para instalar desde la tele: vuelve a instalar FreeTV desde pharmajava.github.io/FREETVAPPWEB (la tienda viene siempre activada).'}); return; }
  var r = s.startUpdateAll();
  message.respond(r.ok ? {returnValue: true} : {returnValue: false, error: r.error});
});

/** The apps installed through Developer Mode, for FreeTV to list the new ones at once. */
service.register('apps', function (message) {
  var s = current();
  if (!s) { message.respond({returnValue: false, error: 'sin permiso'}); return; }
  s.connect().then(function (conn) {
    return s.devApps(conn).then(function (apps) { try { conn.end(); } catch (e) {} message.respond(apps ? {returnValue: true, apps: apps} : {returnValue: false, error: 'sin lista'}); },
      function (e) { try { conn.end(); } catch (x) {} message.respond({returnValue: false, error: String(e && e.message || e)}); });
  }, function (e) { message.respond({returnValue: false, error: String(e && e.message || e)}); });
});

/** Uninstalls an app (Developer Mode can only remove what it installed: for the others the answer says so, code 'not-removable'). */
service.register('remove', function (message) {
  var s = current(), p = message.payload || {};
  if (!s) { message.respond({returnValue: false, code: 'no-key', error: 'FreeTV todavía no tiene permiso para borrar desde la tele: vuelve a instalar FreeTV desde pharmajava.github.io/FREETVAPPWEB (la tienda viene siempre activada).'}); return; }
  s.remove(String(p.id || '')).then(function (r) {
    message.respond(r.ok ? {returnValue: true} : {returnValue: false, code: r.code || 'failed', error: r.error});
  }).catch(function (e) { message.respond({returnValue: false, code: 'failed', error: String(e && e.message || e)}); });
});

/** YouTube channels for FreeTV's Custom tab: a name, an @name or a youtube.com address (the screen cannot read YouTube itself). */
service.register('channels', function (message) {
  youtube.search((message.payload || {}).query, function (err, list) {
    message.respond(err ? {returnValue: false, error: String(err.message || err)} : {returnValue: true, channels: list});
  });
});

/**
 * The Developer Mode session. {below: hours}: extend only when less is left (default 336 = 14 days; 0 only looks; 100000 always extends).
 * Keeps a short history in state/devmode.json (when, hours left, what was done), never the token.
 */
var HISTORY = path.join(dir, 'devmode.json');
function readJson(file, fallback) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return fallback; } }
function writeJson(file, value) {
  try { fs.writeFileSync(file + '.tmp', JSON.stringify(value)); fs.chmodSync(file + '.tmp', 0o640); fs.renameSync(file + '.tmp', file); return true; } catch (e) { return false; }
}

service.register('devmode', function (message) {
  var s = current(), p = message.payload || {}, below = p.below === undefined ? 336 : Math.max(0, Number(p.below) || 0);
  var history = readJson(HISTORY, []);
  if (root.on()) { message.respond({returnValue: true, ok: true, root: true, hours: null, extended: false, error: '', history: history}); return; }   // rooted: no session to keep alive
  if (!s) { message.respond({returnValue: false, error: 'sin permiso', history: history}); return; }
  s.devmodeTick(below).then(function (r) {
    var last = history[history.length - 1];
    var entry = {at: Date.now(), ok: r.ok, hours: r.after !== undefined ? r.after : r.before, extended: !!r.extended, error: r.error || ''};
    if (r.extended || !r.ok || !last || entry.at - last.at > 6 * 3600 * 1000) { history.push(entry); history = history.slice(-30); writeJson(HISTORY, history); }
    message.respond({returnValue: true, ok: r.ok, hours: entry.hours, extended: !!r.extended, error: r.error || '', history: history});
  }).catch(function (e) { message.respond({returnValue: false, error: String(e && e.message || e), history: history}); });
});

/** The settings the person chose (and the keys of the TV's remote API) survive a reinstall of FreeTV: the page keeps a copy here. */
var PREFS = path.join(dir, 'prefs.json');
var PREF_KEYS = /^fmtv\.(prefs|devApps|ssapKey|ssapPowerKey2|ssapRefused|ssapPowerRefused|usage|cfg)$/;
service.register('prefsSave', function (message) {
  var data = (message.payload || {}).data, clean = {}, k;
  if (!data || typeof data !== 'object') { message.respond({returnValue: false, error: 'sin datos'}); return; }
  for (k in data) if (Object.prototype.hasOwnProperty.call(data, k) && PREF_KEYS.test(k) && typeof data[k] === 'string' && data[k].length < 200000) clean[k] = data[k];
  message.respond(writeJson(PREFS, clean) ? {returnValue: true} : {returnValue: false, error: 'no se pudo escribir'});
});
service.register('prefsLoad', function (message) {
  message.respond({returnValue: true, data: readJson(PREFS, null)});
});

/**
 * Companion: starts store-service/companion.js apart from this service (it ends by itself) and says where the phone must go.
 * Started through the TV's own SSH like the other jobs, so it lives and dies on its own and this service can exit as usual.
 */
/**
 * Screen guard (screenguard.js): started when FreeTV opens Stremio Origin, apart from this service like the Companion. {key}: the remote-control
 * key FreeTV's page already has for the screen (asked once on the TV); it goes to the guard in its environment and is written nowhere.
 */
service.register('guardStart', function (message) {
  var s = current(), key = String((message.payload || {}).key || '');
  if (!s) { message.respond({returnValue: false, error: 'sin permiso'}); return; }
  if (!/^[A-Za-z0-9]{8,80}$/.test(key)) { message.respond({returnValue: false, error: 'sin clave'}); return; }
  var file = path.join(__dirname, 'screenguard.js'), log = '/media/developer/temp/fmtv-screenguard.log';
  s.connect().then(function (conn) {
    return s.exec(conn, '/bin/mkdir -p /media/developer/temp; FMTV_PKEY=' + key + ' nohup node ' + JSON.stringify(file) + ' > ' + log + ' 2>&1 < /dev/null & sleep 1; echo started').then(function (r) {
      try { conn.end(); } catch (e) {}
      message.respond({returnValue: /started/.test(r.out || '')});
    });
  }).catch(function (e) { message.respond({returnValue: false, error: String(e && e.message || e)}); });
});

/**
 * Stremio Claude (our fork, tv.stremioorigin.app) opens a title when it finds data/open.json (it looks once a second, open or closed): stremioOpen
 * {type: movie|series, id: tt…} leaves that note; the page then opens the app. stremioKey {key}: FreeTV's own TMDB key, given to the app on the
 * same TV (data/tmdb.key) so its titles and plots come in the TV's language; only when it has none. Both through the TV's SSH (the folder is the app's).
 */
var SO_DATA = '/media/developer/apps/usr/palm/applications/tv.stremioorigin.app/data';
function soWrite(cmd, message) {
  var s = current();
  if (!s) { message.respond({returnValue: false, error: 'sin permiso'}); return; }
  s.connect().then(function (conn) {
    return s.exec(conn, cmd).then(function (r) { try { conn.end(); } catch (e) {} message.respond(/ok/.test(r.out || '') ? {returnValue: true} : {returnValue: false, error: (r.err || r.out || 'no').trim().slice(0, 200)}); });
  }).catch(function (e) { message.respond({returnValue: false, error: String(e && e.message || e)}); });
}
service.register('stremioOpen', function (message) {
  var p = message.payload || {}, type = String(p.type || ''), id = String(p.id || '');
  if (!/^(movie|series)$/.test(type) || !/^tt\d{5,10}$/.test(id)) { message.respond({returnValue: false, error: 'no válido'}); return; }
  var body = JSON.stringify({type: type, id: id, at: Math.floor(Date.now() / 1000)});   // only letters, digits and quotes: safe in single quotes
  soWrite('[ -d ' + SO_DATA + " ] && printf '%s' '" + body + "' > " + SO_DATA + '/open.json && chmod 664 ' + SO_DATA + '/open.json && echo ok', message);
});
service.register('stremioKey', function (message) {
  var key = String((message.payload || {}).key || '').trim();
  if (!/^[A-Za-z0-9._-]{16,400}$/.test(key)) { message.respond({returnValue: false, error: 'no válida'}); return; }
  soWrite('[ -d ' + SO_DATA + ' ] && { [ -s ' + SO_DATA + "/tmdb.key ] || { printf '%s' '" + key + "' > " + SO_DATA + '/tmdb.key && chmod 664 ' + SO_DATA + '/tmdb.key; }; } && echo ok', message);
});

service.register('companionStart', function (message) {
  var s = current(), crypto = require('crypto'), os = require('os');
  if (!s) { message.respond({returnValue: false, error: 'sin permiso'}); return; }
  var token = crypto.randomBytes(6).toString('hex'), ip = '', nets = os.networkInterfaces();
  Object.keys(nets).forEach(function (n) { (nets[n] || []).forEach(function (a) { if (!ip && a.family === 'IPv4' && !a.internal) ip = a.address; }); });
  var log = '/media/developer/temp/fmtv-companion.log', file = path.join(__dirname, 'companion.js');
  s.connect().then(function (conn) {
    var cmd = '/usr/bin/curl -s -m 2 http://127.0.0.1:8089/bye >/dev/null 2>&1; /bin/mkdir -p /media/developer/temp; rm -f ' + log + '; ' +
      'nohup node \'' + file + '\' ' + token + ' 600 > ' + log + ' 2>&1 < /dev/null & sleep 2; cat ' + log;
    return s.exec(conn, cmd).then(function (r) {
      try { conn.end(); } catch (e) {}
      var port = /listening (\d+)/.exec(r.out || '');
      if (!port || !ip) { message.respond({returnValue: false, error: 'no arrancó'}); return; }
      message.respond({returnValue: true, ip: ip, port: +port[1], token: token});
    });
  }).catch(function (e) { message.respond({returnValue: false, error: String(e && e.message || e)}); });
});

/**
 * Looks (read only, names and permissions, never contents) for where an app keeps its data on the TV, and whether this service's shell may read it.
 * It answers a question: can FreeTV see what a web app played (Stremio Origin's library) without the person's account? {id}: an app id.
 */
service.register('appDataProbe', function (message) {
  var id = String((message.payload || {}).id || '');
  var s = current();
  if (!/^[a-z0-9][a-z0-9.\-]{2,60}$/.test(id)) { message.respond({returnValue: false, error: 'id no válido'}); return; }
  if (!s) { message.respond({returnValue: false, error: 'sin permiso'}); return; }
  // Folders only (the app's own install folder left out: its files are not data), then anything named like web storage, with the path whole.
  // `timeout -t SECONDS` on older BusyBox, `timeout SECONDS` on 1.36 and later (store.js, TMO)
  var tmo = '$(timeout -t 1 true 2>/dev/null && echo "timeout -t" || echo timeout) ';
  var cmd = '(' + tmo + '25 find / -maxdepth 9 -type d -path "*' + id + '*" 2>/dev/null; ' +
    tmo + '25 find / -maxdepth 8 \\( -iname "*localstorage*" -o -iname "*leveldb*" -o -iname "*IndexedDB*" -o -iname "*Local Storage*" \\) 2>/dev/null) | ' +
    'while read f; do case "$f" in /media/developer/apps/usr/palm/applications/' + id + '*) continue;; esac; if [ -r "$f" ]; then r=R; else r=-; fi; echo "$r $f"; done | head -60; ' +
    'echo "--"; ls -ld /var/palm/jail /var/palm/data /home/root/.config 2>&1 | cut -c1-60';
  s.connect().then(function (conn) {
    return s.exec(conn, cmd).then(function (r) {
      try { conn.end(); } catch (e) {}
      var lines = String(r.out || '').split('\n').filter(function (l) { return l; }).slice(0, 70).map(function (l) { return l.slice(0, 200); });
      message.respond({returnValue: true, id: id, lines: lines});
    });
  }).catch(function (e) { message.respond({returnValue: false, error: String(e && e.message || e)}); });
});

/** Stremio (Continue watching): sign in once (only the session key is kept), the library, sign out. See stremio.js. */
service.register('stremioLogin', function (message) {
  var p = message.payload || {};
  require('./stremio').login(dir, p.email, p.password, function (err) {
    message.respond(err ? {returnValue: false, error: String(err.message || err)} : {returnValue: true});
  });
});
service.register('stremioLogout', function (message) {
  require('./stremio').logout(dir);
  message.respond({returnValue: true});
});
service.register('stremioList', function (message) {
  var z = require('./stremio');
  if (!z.loggedIn(dir)) { message.respond({returnValue: true, items: [], expired: true}); return; }
  z.list(dir, function (err, r) {
    message.respond(err ? {returnValue: false, error: String(err.message || err)} : {returnValue: true, items: r.items, expired: r.expired});
  });
});

/**
 * Jellyfin and Plex in Continue watching (see mediaservers.js): sign in (Jellyfin: the person's own server, user and password, once; Plex: a code typed
 * at plex.tv/link), the resume list of both, sign out. Only tokens are kept.
 */
service.register('mediaLoginJellyfin', function (message) {
  var p = message.payload || {};
  require('./mediaservers').jellyfinLogin(dir, p.server, p.user, p.password, function (err) {
    message.respond(err ? {returnValue: false, error: String(err.message || err)} : {returnValue: true});
  });
});
service.register('plexStart', function (message) {
  require('./mediaservers').plexStart(dir, function (err, r) {
    message.respond(err ? {returnValue: false, error: String(err.message || err)} : {returnValue: true, id: r.id, code: r.code});
  });
});
service.register('plexPoll', function (message) {
  require('./mediaservers').plexPoll(dir, (message.payload || {}).id, function (err, r) {
    message.respond(err ? {returnValue: false, error: String(err.message || err)} : {returnValue: true, linked: !!r.linked, name: r.name || ''});
  });
});
service.register('mediaLogout', function (message) {
  require('./mediaservers').logout(dir, String((message.payload || {}).kind || ''));
  message.respond({returnValue: true});
});
service.register('mediaList', function (message) {
  require('./mediaservers').list(dir, function (err, r) {
    message.respond(err ? {returnValue: false, error: String(err.message || err)} : {returnValue: true, items: r.items, expired: r.expired});
  });
});

/** The library (or what is under way) of the person's Jellyfin, for the picks that open in Litefin. */
service.register('jellyfinLibrary', function (message) {
  var m = require('./mediaservers');
  m[(message.payload || {}).what === 'continue' ? 'jellyfinContinuing' : 'jellyfinLibrary'](dir, function (err, items) {
    message.respond(err ? {returnValue: false, error: String(err.message || err)} : {returnValue: true, items: items});
  });
});

/** Home Settings > Back to FreeTV when an app closes (returnwatch.js). */
require('./returnwatch').register(service);

/** The report FreeTV's Diagnostics sheet makes (no keys, no names): kept on the TV with this service's own facts, to read or to attach to an issue. */
service.register('diagSave', function (message) {
  var text = String((message.payload || {}).text || '').slice(0, 30000), extra = [];
  extra.push('service: node ' + process.version + ', up ' + Math.round(process.uptime()) + ' s, pid ' + process.pid);
  try { extra.push('state files: ' + fs.readdirSync(dir).filter(function (f) { return !/key|pem/i.test(f); }).join(', ')); } catch (e) {}
  try { extra.push('uptime of the TV: ' + fs.readFileSync('/proc/uptime', 'utf8').split(' ')[0] + ' s'); } catch (e) {}
  try { extra.push('kernel: ' + fs.readFileSync('/proc/version', 'utf8').split(' ').slice(0, 3).join(' ')); } catch (e) {}
  var ok = false;
  try { fs.writeFileSync(path.join(dir, 'diagnostics.txt'), text + '\n' + extra.join('\n') + '\n'); ok = true; } catch (e) {}
  message.respond(ok ? {returnValue: true, extra: extra} : {returnValue: false, error: 'no se pudo escribir'});
});

/**
 * A news feed for FreeTV's News widget: the screen cannot read RSS (no CORS), the TV's service can. {url}: an https address;
 * the answer is its text, up to 1 MB. Only GET, only https, nothing kept.
 */
function fetchText(url, done, hops) {
  var u = require('url').parse(String(url || ''));
  if (u.protocol !== 'https:' || !u.hostname) { done(new Error('solo https')); return; }
  u.headers = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) FreeTV', 'Accept': 'application/rss+xml, application/xml, text/xml, */*'};
  var req = require('https').get(u, function (res) {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && (hops || 0) < 4) {
      res.resume();
      fetchText(require('url').resolve(url, res.headers.location), done, (hops || 0) + 1);
      return;
    }
    if (res.statusCode !== 200) { res.resume(); done(new Error('HTTP ' + res.statusCode)); return; }
    var parts = [], size = 0;
    res.on('data', function (d) { size += d.length; if (size <= 1024 * 1024) parts.push(d); else req.abort(); });
    res.on('end', function () { done(null, Buffer.concat(parts).toString('utf8')); });
  });
  req.on('error', done);
  req.setTimeout(15000, function () { req.abort(); });
}
service.register('feed', function (message) {
  fetchText((message.payload || {}).url, function (err, text) {
    message.respond(err ? {returnValue: false, error: String(err.message || err)} : {returnValue: true, text: text});
  });
});

/** FreeTV's own releases: is there a newer one than {have}? The answer is what the release says, never anything the page sends. */
var lastRelease = null;
service.register('updateCheck', function (message) {
  var u = require('./update'), have = String((message.payload || {}).have || '');
  u.latest(u.repo(dir), function (err, d) {
    if (err) { message.respond({returnValue: false, error: String(err.message || err)}); return; }
    lastRelease = d;
    message.respond({returnValue: true, repo: u.repo(dir), version: d.version, notes: d.notes, size: d.size, at: d.at, newer: !have || u.isNewer(d.version, have)});
  });
});

/** Installs the release updateCheck found (and only that one), once the person said yes (or chose automatic) on the TV. */
service.register('updateInstall', function (message) {
  var s = current(), u = require('./update'), want = String((message.payload || {}).version || '');
  if (!s) { message.respond({returnValue: false, error: 'FreeTV todavía no tiene permiso para instalar desde la tele: vuelve a instalar FreeTV desde pharmajava.github.io/FREETVAPPWEB (la tienda viene siempre activada).'}); return; }
  // Asked again here: this service exits when idle, so what updateCheck found is gone by the time the person says yes.
  u.latest(u.repo(dir), function (err, d) {
    if (err || !d || d.version !== want) { message.respond({returnValue: false, error: 'La versión ha cambiado: busca de nuevo.'}); return; }
    var r = s.startSelfUpdate(d);
    message.respond(r.ok ? {returnValue: true} : {returnValue: false, error: r.error});
  });
});

/** The TV's memory (MB) and load, for FreeTV's RAM line: read from /proc, nothing else. */
service.register('sysinfo', function (message) {
  try {
    var m = fs.readFileSync('/proc/meminfo', 'utf8');
    var kb = function (key) { var r = new RegExp('^' + key + ':\\s+(\\d+)', 'm').exec(m); return r ? Math.round(r[1] / 1024) : 0; };
    var out = {returnValue: true, total: kb('MemTotal'), avail: kb('MemAvailable'), swapTotal: kb('SwapTotal'), swapFree: kb('SwapFree'),
      load: parseFloat(fs.readFileSync('/proc/loadavg', 'utf8').split(' ')[0]) || 0};
    out.cma = kb('CmaTotal');   // memory the TV keeps for graphics and video: fixed
    if ((message.payload || {}).procs) {   // MB held by each app that names itself ("appId":"netflix"), and every process over 6 MB
      out.apps = {};
      out.top = [];
      fs.readdirSync('/proc').forEach(function (pid) {
        if (!/^\d+$/.test(pid)) return;
        try {
          var st = fs.readFileSync('/proc/' + pid + '/status', 'utf8'), rss = /VmRSS:\s+(\d+)/.exec(st);
          if (!rss) return;
          var mb = Math.round(rss[1] / 1024), cmd = fs.readFileSync('/proc/' + pid + '/cmdline', 'utf8');
          var id = /"appId":"([^"]+)"/.exec(cmd), name = '?';
          try { name = fs.readFileSync('/proc/' + pid + '/comm', 'utf8').trim() || '?'; } catch (e2) {}
          if (id) out.apps[id[1]] = (out.apps[id[1]] || 0) + mb;
          if (mb >= 6) {
            var kind = /--type=renderer/.test(cmd) ? 'renderer' : /--type=/.test(cmd) ? 'helper' : '';
            out.top.push({n: name, mb: mb, app: id ? id[1] : '', kind: kind});
          }
        } catch (e) {}
      });
      out.top.sort(function (a, b) { return b.mb - a.mb; });
      out.top = out.top.slice(0, 40);
    }
    message.respond(out);
  } catch (e) { message.respond({returnValue: false, error: String(e && e.message || e)}); }
});

/** LG's ACR state (see store.js privacy). */
service.register('privacy', function (message) {
  var s = current();
  if (!s) { message.respond({returnValue: false, error: 'sin permiso'}); return; }
  s.connect().then(function (conn) {
    return s.privacy(conn).then(function (r) { try { conn.end(); } catch (e) {} message.respond({returnValue: true, privacy: r}); },
      function (e) { try { conn.end(); } catch (x) {} message.respond({returnValue: false, error: String(e && e.message || e)}); });
  }, function (e) { message.respond({returnValue: false, error: String(e && e.message || e)}); });
});

service.register('job', function (message) {
  var s = current();
  message.respond({returnValue: true, job: s ? s.job : null});
});

/*
 * Root (Homebrew Channel). rootInfo: what is on and off on a rooted TV: its own access (telnet, SSH, its password), LG's update
 * servers, FreeTV's Home watcher, the startup scripts (init.d) and Life's Good Without Spying. rootRun {action}: the few changes the
 * screen offers, each one reversible. Nothing here is offered on a TV without root.
 */
var HOME_SH = path.join(__dirname, 'root', 'freetv-home.sh');
var INITD = '/var/lib/webosbrew/init.d', HOME_INIT = INITD + '/60-freetv-home', HOME_OFF = '/var/lib/webosbrew/freetv-home-off';
var BACKUPS = '/media/developer/freetv-backups';
var KEYS_SH = path.join(__dirname, 'root', 'freetv-keys.sh'), KEYS_INIT = INITD + '/61-freetv-keys', KEYS_CONF = '/var/lib/webosbrew/freetv-keys.conf';
var LGWS = '/var/lib/webosbrew/lifesgoodwithoutspying.conf-applied';
var STATUS_SH = [
  'k() { printf "%s=%s\n" "$1" "$2"; }',
  'k keys $([ -s /home/root/.ssh/authorized_keys ] && echo 1 || echo 0)',
  'k alpine $(grep -q "^root:xGVw8H4GqkKg6:" /etc/shadow && echo 1 || echo 0)',
  'k telnet $(pgrep -f "bin/[t]elnetd" >/dev/null && echo 1 || echo 0)',
  'k ssh $(pgrep dropbear >/dev/null && echo 1 || echo 0)',
  'k updates $(grep -c "snu.lge.com" /etc/hosts)',
  'k blocked $(grep -c "^0.0.0.0" /etc/hosts)',
  'k home $([ -f ' + HOME_INIT + ' ] && [ ! -e ' + HOME_OFF + ' ] && echo 1 || echo 0)',
  'k homeRun $(pgrep -f "60-freetv-home [w]atch" >/dev/null && echo 1 || echo 0)',
  'k helper $([ -d /media/developer/apps/usr/palm/applications/com.local.nativehome ] && echo 1 || echo 0)',
  'k scripts "$(ls ' + INITD + ' 2>/dev/null | tr "\n" " ")"',
  'k debloat $([ -f ' + INITD + '/50-debloat ] && [ ! -e /var/lib/webosbrew/debloat-off ] && echo 1 || echo 0)',
  'k debloatApps $(grep -c "app off" /tmp/debloat.log 2>/dev/null || echo 0)',
  'k remap "$(tr "\\n" " " < ' + KEYS_CONF + ' 2>/dev/null)"',
  'k lgws $([ -f ' + LGWS + ' ] && echo 1 || echo 0)',
  'k lgwsOn "$(grep "=on" ' + LGWS + ' 2>/dev/null | cut -d= -f1 | tr "\n" " ")"',
  'k backups "$(ls -t ' + BACKUPS + '/freetv-*.tar.gz 2>/dev/null | head -3 | while read f; do echo "$(basename $f):$(du -k $f | cut -f1)"; done | tr "\n" " ")"'
].join('\n');

function rootShell(cmd, done) {
  root.exec(cmd).then(function (r) { done(r); }, function (e) { done({code: 1, out: '', err: String(e && e.message || e)}); });
}

service.register('rootInfo', function (message) {
  if (!root.on()) { message.respond({returnValue: true, root: false}); return; }
  rootShell(STATUS_SH, function (r) {
    var info = {returnValue: true, root: true, config: root.info};
    String(r.out || '').split('\n').forEach(function (line) {
      var at = line.indexOf('=');
      if (at > 0) { var v = line.slice(at + 1).trim(); info[line.slice(0, at)] = /^\d+$/.test(v) ? Number(v) : v; }
    });
    message.respond(info);
  });
});

var APP_ID = /^[a-zA-Z0-9][a-zA-Z0-9._-]{1,120}$/;
service.register('rootRun', function (message) {
  var p = message.payload || {}, action = String(p.action || ''), cmd = '';
  if (!root.on()) { message.respond({returnValue: false, error: 'Esta tele no tiene root.'}); return; }
  function ok(r) { message.respond(r.code === 0 ? {returnValue: true, out: String(r.out || '').trim().slice(-400)} : {returnValue: false, error: String(r.err || r.out || 'falló').trim().slice(-300)}); }
  if (action === 'homeOn') {
    // the watcher is copied out of the app: Homebrew Channel runs init.d before apps are mounted on some firmware
    cmd = 'mkdir -p ' + INITD + ' && cp ' + JSON.stringify(HOME_SH) + ' ' + HOME_INIT + ' && chmod 755 ' + HOME_INIT + ' && rm -f ' + HOME_OFF + ' && ' + HOME_INIT + ' && echo on';
  } else if (action === 'homeOff') {
    cmd = 'touch ' + HOME_OFF + '; pkill -f "60-freetv-home [w]atch"; pkill -f "luna-send -i luna://com.webos.applicationManager/[g]etForegroundAppInfo"; rm -f ' + HOME_INIT + '; echo off';
  } else if (action === 'keySet') {
    // a remote button (the app LG opens with it: ui30 is Rakuten TV) opens another app; to '' gives it back to the TV
    var from = String(p.from || ''), to = String(p.to || '');
    if (!APP_ID.test(from) || (to && !APP_ID.test(to))) { message.respond({returnValue: false, error: 'App no válida.'}); return; }
    cmd = 'C=' + KEYS_CONF + '; touch $C; grep -v "^' + from.replace(/\./g, '\\.') + '=" $C > $C.new; ' + (to ? 'echo "' + from + '=' + to + '" >> $C.new; ' : '') +
      'mv $C.new $C; pkill -f "61-freetv-keys [w]atch"; pkill -f "luna-send -i luna://com.webos.applicationManager/[g]etAppLifeEvents"; ' +
      'if [ -s $C ]; then mkdir -p ' + INITD + ' && cp ' + JSON.stringify(KEYS_SH) + ' ' + KEYS_INIT + ' && chmod 755 ' + KEYS_INIT + ' && ' + KEYS_INIT +
      '; else rm -f $C ' + KEYS_INIT + '; fi; tr "\\n" " " < $C 2>/dev/null; echo ok';
  } else if (action === 'debloatOff') {
    cmd = 'touch /var/lib/webosbrew/debloat-off && echo "off at the next power-on"';
  } else if (action === 'debloatOn') {
    cmd = 'rm -f /var/lib/webosbrew/debloat-off && echo "on at the next power-on"';
  } else if (action === 'telnetOff' || action === 'sshOff') {
    root.setConfig(action === 'telnetOff' ? {telnetDisabled: true} : {sshdEnabled: false}, function (r) {
      if (r.returnValue === false) { message.respond({returnValue: false, error: r.errorText || 'Homebrew Channel dijo que no.'}); return; }
      rootShell(action === 'telnetOff' ? 'pkill -f "bin/[t]elnetd"; echo off' : 'pkill dropbear; echo off', ok);
    });
    return;
  } else if (action === 'close') {
    // apps closed as root: no question from the TV, nothing kept; then the kernel's page cache (it fills again by itself)
    var ids = (Array.isArray(p.ids) ? p.ids : []).filter(function (id) { return typeof id === 'string' && APP_ID.test(id) && !/^com\.gathin\.tvhome/.test(id); }).slice(0, 60);
    cmd = ids.map(function (id) { return 'luna-send -n 1 luna://com.webos.applicationManager/closeByAppId \'{"id":"' + id + '"}\' >/dev/null 2>&1'; }).join('; ') +
      (ids.length ? '; ' : '') + 'sync; echo 1 > /proc/sys/vm/drop_caches; echo closed ' + ids.length;
  } else if (action === 'backup') {
    // the TV's preferences, the startup scripts, FreeTV's own state (never its Developer Mode key), LG's settings database and
    // the list of apps; the newest three are kept. tools/root_backup.sh copies them to the computer and puts them back.
    cmd = 'set -e; mkdir -p ' + BACKUPS + '; F=' + BACKUPS + '/freetv-$(date +%Y%m%d-%H%M%S).tar.gz; ' +
      'luna-send -n 1 luna://com.webos.applicationManager/listApps \'{}\' > /tmp/freetv-apps.json; ' +
      'echo ' + JSON.stringify(path.join(__dirname, 'state', 'key.pem').slice(1)) + ' > /tmp/freetv-backup-skip; ' +
      'tar -czf $F -X /tmp/freetv-backup-skip /var/luna/preferences /var/lib/webosbrew ' + JSON.stringify(path.join(__dirname, 'state')) + ' /tmp/freetv-apps.json /var/db 2>/dev/null || [ -s $F ]; ' +
      'rm -f /tmp/freetv-apps.json /tmp/freetv-backup-skip; ls -t ' + BACKUPS + '/freetv-*.tar.gz | tail -n +4 | xargs rm -f; echo "$(basename $F) $(du -k $F | cut -f1)"';
  } else { message.respond({returnValue: false, error: 'Acción desconocida.'}); return; }
  rootShell(cmd, ok);
});
