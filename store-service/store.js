'use strict';
/*
 * FreeTV's store, TV side: installs a community app from the webOS Homebrew catalogue without the person's computer.
 *
 * Why it works this way. An app or a service on the TV is not allowed to call LG's installer (com.webos.appInstallService
 * answers "Denied method call" for /dev/install and for install). A Developer Mode SSH session is: that is what the
 * computer's `ares-install` uses. The TV's own Developer Mode SSH server is reachable from the TV itself (127.0.0.1:9922),
 * so this opens a session to it, the same way `ares-install` does, and runs the same commands there:
 *   1. the TV's own curl reads the catalogue and downloads the package (the TV's certificates, then FreeTV's own list: curl.sh),
 *   2. sha256sum checks the package against the hash the catalogue publishes (no hash, or a different one: nothing is installed),
 *   3. luna-send-pub calls /dev/install, then the app list is read to see that it really is there.
 * The key for that SSH session is put here once, when FreeTV is installed from the computer (tools/provision_store.py).
 *
 * What it refuses: apps that need root; an id that is not in the catalogue; a package without hash; a hash that does not
 * match; apps with a warning unless the person confirmed it on the TV (the flag); more than one install at a time.
 * Plain ES2015 and async functions: the TV runs Node 8.12.
 */
var Client = require('ssh2').Client;

var CATALOGUE = 'https://repo.webosbrew.org/api/apps.json';
// Other people's repositories FreeTV also reads, each one only for the app ids listed (nothing else in them is offered).
// What comes from here always needs the person's "unofficial" confirmation; root, https and the SHA-256 hash are checked the same.
var EXTRA = [{url: 'https://atlet99.github.io/rezkatv-public/repository.json', ids: ['com.rezkatv.app', 'com.rezkatv.app.legacy']},
  // YouTube Cobalt AdFree has the real app id youtube.leanback.v4 (like the catalogue's AdFree, and only one of them can be installed): it is listed
  // beside it under its own name (`as`) and installed with the real id.
  {url: 'https://raw.githubusercontent.com/RF1705/youtube-webos-cobalt-adfree/main/repo.json', ids: ['youtube.leanback.v4'], as: 'youtube.leanback.v4.cobalt'},
  // FreeTV's own list of the most starred webOS apps on GitHub, made again each day (tools/webos_catalog.py): all of it, every one "unofficial"
  {url: 'https://raw.githubusercontent.com/PharmaJava/FreeTV/main/webos/catalog.json', all: true, github: true}];
var TEMP = '/media/developer/temp';
var ID_RE = /^[A-Za-z0-9._-]{1,80}$/;
var URL_RE = /^https:\/\/[A-Za-z0-9.-]+(:[0-9]{2,5})?\/[A-Za-z0-9._~!$&()*+,;=:@%\/?#-]*$/;   // no quotes, no spaces: it goes into a shell command
var SHA_RE = /^[0-9a-f]{64}$/;
var MAX_PACKAGE = 400 * 1024 * 1024;

// The flag each cautioned app needs (kept in step with tools/community.py CAUTION and home/home.js COMM_FLAG).
var CAUTION = {
  'youtube.leanback.v4': 'official-removed',
  'com.open.hidden.menu': 'sensitive',
  'com.pirate.refresh': 'sensitive',
  'org.webosbrew.hbchannel': 'sensitive',
  'com.rezkatv.app': 'unofficial',
  'com.rezkatv.app.legacy': 'unofficial',
  'tv.stremioorigin.app': 'unofficial'
};

/** 1.2.10 -> {n: [1, 2, 10], pre: false}; 2.0.6-beta -> {n: [2, 0, 6], pre: true}. null when it is not a version. */
function parseVersion(v) {
  var m = /^v?(\d+(?:\.\d+)*)(.*)$/i.exec(String(v || '').trim());
  if (!m) return null;
  return {n: m[1].split('.').map(Number), pre: /[A-Za-z]/.test(m[2])};
}

/** Is `catalogue` a newer version than `installed`? (anything that is not a version is never newer) */
function isNewer(catalogue, installed) {
  var a = parseVersion(catalogue), b = parseVersion(installed), i;
  if (!a || !b) return false;
  for (i = 0; i < Math.max(a.n.length, b.n.length); i++) {
    var x = a.n[i] || 0, y = b.n[i] || 0;
    if (x !== y) return x > y;
  }
  return b.pre && !a.pre;   // 1.2.0 is newer than 1.2.0-beta
}

function Store(options) {
  this.host = options.host || '127.0.0.1';
  this.port = options.port || 9922;
  this.user = options.user || 'prisoner';
  this.key = options.key;             // the private key (PEM text) of the Developer Mode SSH session
  this.passphrase = options.passphrase || undefined;
  this.root = options.root || null;   // a rooted TV: root.js (Homebrew Channel) in place of the Developer Mode SSH session
  this.noShell = options.noShell || null;   // what to say when the TV's shell does not answer (see service.js)
  this.log = options.log || function () {};
  this.job = {phase: 'idle', id: '', title: '', message: '', note: '', at: 0};
  this.busy = false;
}

Store.prototype.set = function (fields) {
  for (var k in fields) if (Object.prototype.hasOwnProperty.call(fields, k)) this.job[k] = fields[k];
  this.job.at = Date.now();
};

Store.prototype.connect = function () {
  var self = this;
  if (self.root) return Promise.resolve({root: true, end: function () {}});
  return new Promise(function (resolve, reject) {
    var conn = new Client(), settled = false;
    conn.on('ready', function () { settled = true; resolve(conn); });
    conn.on('error', function (e) {
      if (settled) return;
      settled = true;
      // nobody on 127.0.0.1:9922: Developer Mode's SSH is off (it ran out, or the TV is rooted and its root is not working)
      reject(e && e.code === 'ECONNREFUSED' && self.noShell ? new Error(self.noShell()) : e);
    });
    try {
      conn.connect({host: self.host, port: self.port, username: self.user, privateKey: self.key, passphrase: self.passphrase, readyTimeout: 15000});
    } catch (e) { settled = true; reject(e); }
  });
};

/** Runs one command in the SSH session. onData(text) sees the output as it comes; returning true from it ends the command early. */
Store.prototype.exec = function (conn, command, onData) {
  if (conn && conn.root && this.root) return this.root.exec(command, onData);
  return new Promise(function (resolve, reject) {
    conn.exec(command, function (err, stream) {
      if (err) { reject(err); return; }
      var out = '', errText = '', finished = false;
      function done(code) { if (!finished) { finished = true; resolve({code: code, out: out, err: errText}); } }
      stream.on('data', function (d) {
        var text = d.toString();
        out += text;
        if (out.length > 2000000) out = out.slice(-1000000);
        if (onData && onData(text, out) === true) { try { stream.end(); } catch (e) {} done(0); }
      });
      stream.stderr.on('data', function (d) { errText += d.toString(); if (errText.length > 20000) errText = errText.slice(-10000); });
      stream.on('close', function (code) { done(code === undefined || code === null ? 0 : code); });
    });
  });
};

function fail(message) { var e = new Error(message); e.fatal = true; return e; }

/** Single quotes around a value that was already checked to hold none. */
function q(value) {
  if (/['\\\n\r`]/.test(value)) throw fail('Valor no válido.');
  return "'" + value + "'";
}

// GitHub projects whose latest release carries an .ipk (named <id>_<version>_<arch>.ipk, as ares-package makes it) and a SHA-256 for it.
// These come with FreeTV; the person adds more by pasting a link (the service keeps them). All of them need the "unofficial" confirmation.
var GITHUB_DEFAULT = ['PharmaJava/webos', 'silirim/VodMax', '4gray/iptvnator'];
// Names for the ones whose repository is not called like the app (the release's package says the id, not the name)
var GITHUB_TITLES = {'PharmaJava/webos': 'Stremio Claude', '4gray/iptvnator': 'IPTVnator TV'};
// The app ids our own projects publish (Stremio Claude): only ever offered from that project, never from another source.
var OWN_IDS = ['tv.stremioorigin.app'];
var REPO_RE = /^[A-Za-z0-9_.-]{1,39}\/[A-Za-z0-9_.-]{1,100}$/;
var GH_CACHE = {};
// Our own projects' GitHub Pages feeds (apps.json with each package's SHA-256), read when api.github.com cannot be (older TVs).
// The TV's curl, through store-service/curl.sh: when the TV's own certificates cannot check a site (an older TV does not know GitHub's
// or Let's Encrypt's roots), it tries once more with Mozilla's list FreeTV carries (cacert.pem). Plain curl if the script is not there.
var CURL_SH = '/media/developer/apps/usr/palm/services/com.gathin.tvhome.store/curl.sh';
var CURL = '$([ -f ' + CURL_SH + ' ] && echo "sh ' + CURL_SH + '" || echo curl)';
// `timeout` takes `-t SECONDS` on older BusyBox (webOS 3-5) and plain `SECONDS` on BusyBox 1.36 and later (it then says "invalid
// option -- 't'" and the command never runs): the TV's shell picks the one it understands, every time.
var TMO = '$(timeout -t 1 true 2>/dev/null && echo "timeout -t" || echo timeout) ';

var PAGES_FEEDS = {'PharmaJava/webos': 'https://pharmajava.github.io/webos/apps.json'};

/** A GitHub release package's copy on the project's own Pages site: https://github.com/o/r/releases/download/v/f.ipk -> https://o.github.io/r/f.ipk ('' otherwise). */
function githubMirror(url) {
  var m = /^https:\/\/github\.com\/([A-Za-z0-9-]{1,39})\/([A-Za-z0-9_.-]{1,100})\/releases\/download\/[^\/]+\/([A-Za-z0-9._+-]+\.ipk)$/.exec(String(url || ''));
  return m ? 'https://' + m[1].toLowerCase() + '.github.io/' + m[2] + '/' + m[3] : '';
}

/** "https://github.com/owner/repo/...", "github.com/owner/repo" or "owner/repo" -> "owner/repo" ('' when it is none of those). */
function githubRepo(text) {
  text = String(text || '').trim();
  var m = /^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?(?:[\/?#].*)?$/.exec(text) || /^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/.exec(text);
  return m && REPO_RE.test(m[1] + '/' + m[2]) ? m[1] + '/' + m[2] : '';
}

/**
 * The latest release of a GitHub project as a catalogue entry. Nothing is taken on trust beyond what the release itself says: the .ipk, and
 * a SHA-256 published in the same release for exactly that file (no hash, nothing is installed). The app id and version come from the file's
 * name. Download addresses must be https://github.com/...; the package is then checked against that hash after downloading, like any other.
 */
Store.prototype.githubPackage = async function (conn, repo) {
  if (!REPO_RE.test(repo)) throw fail('Dirección de GitHub no válida.');
  var hit = GH_CACHE[repo];
  if (hit && Date.now() - hit.at < 10 * 60000) return hit.pkg;
  var head = ' -H ' + q('Accept: application/vnd.github+json') + ' -H ' + q('User-Agent: FreeTV') + ' ';
  // The newest release that has a webOS package: a project can publish other ones in between (PharmaJava/webos publishes its
  // Android TV APK as android-tv-v*), and "latest" may be one of those.
  var r = await this.exec(conn, CURL + ' -fsSL --connect-timeout 20 --max-time 40' + head + q('https://api.github.com/repos/' + repo + '/releases?per_page=15'));
  if (r.code !== 0 && PAGES_FEEDS[repo]) {
    // An older TV may not trust api.github.com's certificate (the same Sectigo ECC as github.com's): our own project's Pages feed instead.
    this.log('github ' + repo + ': api.github.com failed (' + (r.err.trim().split('\n').pop() || 'no answer') + '), trying its Pages feed');
    return this.pagesPackage(conn, repo);
  }
  if (r.code !== 0) throw fail('No pude leer la última versión de ' + repo + ' en GitHub (' + (r.err.trim().split('\n').pop() || 'sin respuesta') + ').');
  var rels, rel = null;
  try { rels = JSON.parse(r.out); } catch (e) { throw fail('GitHub no respondió con el formato esperado.'); }
  if (!Array.isArray(rels)) rels = [rels];   // (one release object, as /releases/latest answers)
  for (var n = 0; n < rels.length && !rel; n++) {
    var cand = rels[n];
    if (!cand || cand.draft || cand.prerelease) continue;
    if ((cand.assets || []).some(function (a) { return a && /\.ipk$/i.test(a.name || ''); })) rel = cand;
  }
  if (!rel) throw fail('Ninguna versión reciente de ' + repo + ' trae un paquete .ipk.');
  var assets = (rel.assets || []).filter(function (a) { return a && typeof a.name === 'string' && typeof a.browser_download_url === 'string' && a.browser_download_url.indexOf('https://github.com/') === 0; });
  var ipks = assets.filter(function (a) { return /\.ipk$/i.test(a.name); });
  var ipk = ipks.filter(function (a) { return /_all\.ipk$/i.test(a.name); })[0] || ipks.filter(function (a) { return /_(arm|armv7)\.ipk$/i.test(a.name); })[0] || ipks[0];
  if (!ipk) throw fail('La última versión de ' + repo + ' no trae un paquete .ipk.');
  var nm = /^([A-Za-z0-9][A-Za-z0-9._-]*?)_(\d[0-9A-Za-z.+-]*)_[A-Za-z0-9]+\.ipk$/.exec(ipk.name);
  if (!nm || !ID_RE.test(nm[1])) throw fail('El paquete «' + ipk.name + '» no se llama como <id>_<versión>_<arquitectura>.ipk: no sé qué app es.');
  if (!URL_RE.test(ipk.browser_download_url)) throw fail('La dirección del paquete no es válida.');
  var sums = assets.filter(function (a) { return /sha-?256/i.test(a.name) && !/\.ipk$/i.test(a.name); }), hash = '', i;
  for (i = 0; i < sums.length && !hash; i++) {
    var t = await this.exec(conn, CURL + ' -fsSL --connect-timeout 20 --max-time 40 ' + q(sums[i].browser_download_url));
    if (t.code !== 0) continue;
    var lines = t.out.split('\n'), k;
    for (k = 0; k < lines.length && !hash; k++) {
      var m = /^([0-9a-fA-F]{64})\s+\*?(.+?)\s*$/.exec(lines[k].trim());
      if (m && m[2].replace(/^.*\//, '') === ipk.name) hash = m[1].toLowerCase();
    }
    if (!hash && sums[i].name.toLowerCase().indexOf(ipk.name.toLowerCase()) === 0 && /^[0-9a-fA-F]{64}\b/.test(t.out.trim())) hash = t.out.trim().slice(0, 64).toLowerCase();
  }
  // No SHA256SUMS in the release (IPTVnator publishes none): the SHA-256 GitHub itself computed for that very file when it was uploaded
  // (the asset's "digest"), which the release page shows beside it. The download is then checked against it like any other.
  if (!SHA_RE.test(hash) && typeof ipk.digest === 'string' && /^sha256:[0-9a-f]{64}$/i.test(ipk.digest)) hash = ipk.digest.slice(7).toLowerCase();
  if (!SHA_RE.test(hash)) throw fail(repo + ' no publica el hash SHA-256 de ' + ipk.name + ' en su última versión: no lo instalo sin poder comprobarlo.');
  var title = GITHUB_TITLES[repo] || repo.split('/')[1];
  var pkg = {id: nm[1], title: title, github: true, own: GITHUB_DEFAULT.indexOf(repo) >= 0, repo: 'github.com/' + repo, shortDescription: '',
    manifest: {id: nm[1], version: nm[2], title: title, rootRequired: false, ipkUrl: ipk.browser_download_url, ipkSize: ipk.size || 0, ipkHash: {sha256: hash},
      sourceUrl: 'https://github.com/' + repo, appDescription: ''}};
  GH_CACHE[repo] = {at: Date.now(), pkg: pkg};
  return pkg;
};

/**
 * Our own project's latest webOS package from its GitHub Pages feed (a webOS Homebrew style apps.json, served with Let's Encrypt's
 * certificate), for a TV that cannot read api.github.com. Only for the projects in PAGES_FEEDS, only the ids that project publishes
 * (OWN_IDS), only a package on that same Pages site, and only with its SHA-256: the download is checked against it like any other.
 */
Store.prototype.pagesPackage = async function (conn, repo) {
  var url = PAGES_FEEDS[repo], site = url.replace(/[^\/]*$/, '');
  var r = await this.exec(conn, CURL + ' -fsSL --connect-timeout 20 --max-time 40 ' + q(url));
  if (r.code !== 0) throw fail('No pude leer la última versión de ' + repo + ' ni en GitHub ni en su web (' + (r.err.trim().split('\n').pop() || 'sin respuesta') + ').');
  var list;
  try { list = JSON.parse(r.out).packages; } catch (e) { throw fail('La web de ' + repo + ' no respondió con el formato esperado.'); }
  var p = (Array.isArray(list) ? list : []).filter(function (x) { return x && OWN_IDS.indexOf(x.id) >= 0 && x.manifest && x.manifest.id === x.id; })[0];
  if (!p) throw fail('La web de ' + repo + ' no trae ningún paquete suyo.');
  var m = p.manifest, hash = String((m.ipkHash || {}).sha256 || '').toLowerCase(), version = String(m.version || '');
  if (m.rootRequired) throw fail('Ese paquete necesita root: no lo instalo.');
  if (!/^\d[0-9A-Za-z.+-]*$/.test(version)) throw fail('La web de ' + repo + ' no dice qué versión es.');
  if (typeof m.ipkUrl !== 'string' || m.ipkUrl.indexOf(site) !== 0 || !/\.ipk$/i.test(m.ipkUrl) || !URL_RE.test(m.ipkUrl)) throw fail('La dirección del paquete no es de la web de ' + repo + '.');
  if (!SHA_RE.test(hash)) throw fail(repo + ' no publica el hash SHA-256 de su paquete en su web: no lo instalo sin poder comprobarlo.');
  var title = GITHUB_TITLES[repo] || repo.split('/')[1];
  var pkg = {id: p.id, title: title, github: true, own: GITHUB_DEFAULT.indexOf(repo) >= 0, repo: 'github.com/' + repo, shortDescription: '',
    manifest: {id: p.id, version: version, title: title, rootRequired: false, ipkUrl: m.ipkUrl, ipkSize: m.ipkSize || 0, ipkHash: {sha256: hash},
      sourceUrl: 'https://github.com/' + repo, appDescription: ''}};
  GH_CACHE[repo] = {at: Date.now(), pkg: pkg};
  return pkg;
};

/** The GitHub projects (the ones FreeTV brings and the person's) as catalogue entries; those that do not answer are left out. */
/** Runs these jobs (functions that return a promise) at most `n` at a time over the one SSH session; the answers in order. */
async function pool(jobs, n) {
  var out = new Array(jobs.length), next = 0;
  async function worker() { while (next < jobs.length) { var k = next++; out[k] = await jobs[k](); } }
  var ws = []; for (var i = 0; i < Math.min(n, jobs.length); i++) ws.push(worker());
  await Promise.all(ws);
  return out;
}

Store.prototype.githubPackages = async function (conn) {
  var self = this, repos = GITHUB_DEFAULT.concat(this.github || []).filter(function (x, n, all) { return all.indexOf(x) === n; });
  // 2.19: the projects asked at the same time (three at most), not one after another
  var got = await pool(repos.map(function (repo) { return function () {
    return self.githubPackage(conn, repo).catch(function (e) { self.log('github ' + repo + ': ' + (e && e.message)); return null; });
  }; }), 3);
  return got.filter(function (p) { return p; });
};

// (this.catCache: the whole list, kept five minutes: the Store, its updates and each install all ask for it)
Store.prototype.catalogue = async function (conn) {
  var key = (this.github || []).join(',');
  var hit = this.catCache;
  if (hit && hit.key === key && Date.now() - hit.at < 5 * 60000) return hit.apps.slice();
  var self = this, curl = function (u) { return function () { return self.exec(conn, CURL + ' -fsSL --connect-timeout 20 --max-time 60 ' + q(u)); }; };
  // 2.19: every source at the same time (three at most), the GitHub projects too, instead of one after another
  var asked = await Promise.all([pool([curl(CATALOGUE)].concat(EXTRA.map(function (x) { return curl(x.url); })), 3), this.githubPackages(conn)]);
  var r = asked[0][0], extraAnswers = asked[0].slice(1), gh = asked[1];
  var apps, down = '';
  if (r.code !== 0) down = 'No pude leer el catálogo (' + (r.err.trim().split('\n').pop() || 'sin respuesta') + ').';
  else { try { apps = JSON.parse(r.out).packages; } catch (e) { down = 'El catálogo no tiene el formato esperado.'; } }
  // The main catalogue may be unreachable (a network that answers with its own certificate for it, say): the other sources still work,
  // checked the same way (https, root, hash). Only when none answers is it an error.
  if (down) apps = [];
  for (var x = 0; x < EXTRA.length; x++) {
    var e = extraAnswers[x];
    if (!e || e.code !== 0) continue;   // an extra source that does not answer is just not offered
    var more;
    try { more = JSON.parse(e.out).packages; } catch (err) { continue; }
    for (var y = 0; y < more.length; y++) {
      var id = more[y] && more[y].id;
      if (!EXTRA[x].all && EXTRA[x].ids.indexOf(id) < 0) continue;
      if (OWN_IDS.indexOf(id) >= 0) continue;   // (our own apps only ever from our own project)
      var pkg = more[y], listed = EXTRA[x].as || id;
      if (EXTRA[x].github) pkg = Object.assign({}, pkg, {github: true});   // (it needs the person's "unofficial" yes)
      if (EXTRA[x].as) { pkg = Object.assign({}, more[y], {id: EXTRA[x].as, realId: id}); }   // listed under its own name, installed with its real id
      if (!apps.some(function (a) { return a.id === listed; })) apps.push(pkg);
    }
  }
  // Our own projects (GITHUB_DEFAULT: Stremio Claude in PharmaJava/webos) take the place of a catalogue entry with the same id (webOS
  // Homebrew still lists the original Stremio Origin under tv.stremioorigin.app); a project the person added never replaces one.
  // The ids our own projects use are never offered from another source (webOS Homebrew still lists the original Stremio Origin under
  // Stremio Claude's id): when our project does not answer, the app is just not offered this time.
  OWN_IDS.forEach(function (id) { apps = apps.filter(function (a) { return a.id !== id; }); });
  gh.forEach(function (p) {
    var at = -1;
    apps.forEach(function (a, n) { if (a.id === p.id) at = n; });
    if (at < 0) apps.push(p);
    else if (p.own) apps[at] = p;
  });
  if (down && !apps.length) throw fail(down);
  if (!down) this.catCache = {key: key, at: Date.now(), apps: apps.slice()};   // (a list made without the main catalogue is asked again next time)
  return apps;
};

/**
 * The apps installed through Developer Mode that have a newer version in the catalogue (the same one the Store installs from, so the
 * same rules apply: no root, https, SHA-256 published). [{id, title, from, to, flag}]: `flag` is the confirmation the app needs
 * (CAUTION) when it is not the "official removed" one, which an installed app has already met; those are never updated in bulk.
 * Also resolves `installed`: {id: version} for every Developer Mode app, for the Store's pages.
 */
Store.prototype.updates = async function (conn) {
  var apps = await this.catalogue(conn), dev = await this.devApps(conn) || [], list = [], installed = {}, i, j;
  for (i = 0; i < dev.length; i++) {
    installed[dev[i].id] = dev[i].version;
    for (j = 0; j < apps.length; j++) {
      if (apps[j].id !== dev[i].id) continue;
      var m = apps[j].manifest || {}, hash = ((m.ipkHash || {}).sha256 || '').toLowerCase();
      if (m.rootRequired || !SHA_RE.test(hash) || typeof m.ipkUrl !== 'string' || !URL_RE.test(m.ipkUrl)) break;
      if (!isNewer(m.version, dev[i].version)) break;
      list.push({id: dev[i].id, title: apps[j].title || dev[i].title, from: dev[i].version, to: String(m.version),
                 flag: OWN_IDS.indexOf(dev[i].id) >= 0 ? '' : CAUTION[dev[i].id] && CAUTION[dev[i].id] !== 'official-removed' ? CAUTION[dev[i].id] : apps[j].github ? 'unofficial' : ''});
      // (our own apps, Stremio Claude: their warning was met when they were installed; an update of them needs no other yes, and goes with the rest)
      break;
    }
  }
  // How much each installed app takes, and what is free (the reason Kodi did not fit): `du` over the Developer Mode apps.
  var sizes = {}, du = await this.exec(conn, 'du -sk /media/developer/apps/usr/palm/applications/* 2>/dev/null'), lines = du.out.split('\n'), n;
  for (n = 0; n < lines.length; n++) {
    var m2 = /^(\d+)\s+.*\/applications\/([A-Za-z0-9._-]+)$/.exec(lines[n].trim());
    if (m2) sizes[m2[2]] = Math.max(1, Math.round(parseInt(m2[1], 10) / 1024));
  }
  return {list: list, installed: installed, sizes: sizes, freeMb: await this.freeMb(conn)};
};

Store.prototype.freeMb = async function (conn) {
  var r = await this.exec(conn, 'df -m /media/developer | tail -1');
  var f = r.out.trim().split(/\s+/);
  var n = parseInt(f[3], 10);
  return isNaN(n) ? null : n;
};

Store.prototype.installedIds = async function (conn) {
  var r = await this.exec(conn, "luna-send-pub -n 1 luna://com.webos.applicationManager/dev/listApps '{}'");
  try { return JSON.parse(r.out.trim().split('\n')[0]).apps.map(function (a) { return a.id; }); } catch (e) { return null; }
};

/** The apps installed through Developer Mode: [{id, title, version, icon (a file:// address), color}], without FreeTV's own pieces. */
Store.prototype.devApps = async function (conn) {
  var r = await this.exec(conn, TMO + "20 luna-send-pub -n 1 luna://com.webos.applicationManager/dev/listApps '{}'");
  var apps;
  try { apps = JSON.parse(r.out.trim().split('\n')[0]).apps; } catch (e) { return null; }
  return apps.filter(function (a) { return a.id && !/^com\.gathin\.tvhome/.test(a.id) && a.id !== 'com.local.nativehome'; }).map(function (a) {
    var icon = a.largeIcon || a.icon || '';
    return {id: a.id, title: a.title || a.id, version: String(a.version || ''), icon: icon && a.folderPath && !/\.\./.test(icon) ? 'file://' + a.folderPath + '/' + icon : '', color: a.iconColor || a.bgColor || ''};
  });
};

/** The whole install. Resolves when done or failed (the outcome is in this.job). */
Store.prototype.run = async function (appId, flag, opts) {
  opts = opts || {};
  var self = this, conn = null, file = '';
  try {
    if (!ID_RE.test(appId)) throw fail('Identificador no válido.');
    conn = await this.connect();
    this.set({phase: 'starting', id: appId, title: '', message: '', note: ''});
    var apps = await this.catalogue(conn), app = null, i;
    for (i = 0; i < apps.length; i++) if (apps[i].id === appId) app = apps[i];
    if (!app) throw fail('«' + appId + '» no está en el catálogo.');
    var m = app.manifest || {}, hash = ((m.ipkHash || {}).sha256 || '').toLowerCase();
    this.set({title: app.title || appId});
    if (m.rootRequired) throw fail('Esta app necesita una tele con root: FreeTV no la instala.');
    var realId = app.realId || appId;   // a listing name (youtube.leanback.v4.cobalt) and the id the package really has
    var need = CAUTION[appId] || CAUTION[realId] || (app.github ? 'unofficial' : '');
    if (opts.update) {
      // An update goes over an app that Developer Mode installed: that is all it can be. (YouTube AdFree's "delete the official first"
      // warning is about the first install; an installed one has already met it.)
      var dev = await this.devApps(conn);
      if (!dev || !dev.some(function (d) { return d.id === realId; })) throw fail('Esta app no está instalada desde el Modo Desarrollador: no hay nada que actualizar.');
      if (need === 'official-removed' || OWN_IDS.indexOf(realId) >= 0) need = '';   // (our own app: its warning was met at its install)
    }
    if (need && need !== flag) throw fail('Esta app necesita que confirmes su aviso en la tele.');
    if (!SHA_RE.test(hash)) throw fail('El catálogo no publica el hash SHA-256 de este paquete: no lo instalo sin poder comprobarlo.');
    if (typeof m.ipkUrl !== 'string' || !URL_RE.test(m.ipkUrl)) throw fail('La dirección del paquete no es una dirección https válida.');
    var sizeMb = (m.ipkSize || 0) / 1048576, free = await this.freeMb(conn);
    if (free !== null && sizeMb && free < sizeMb * 2.2) {
      this.set({note: 'Ocupa unos ' + Math.round(sizeMb) + ' MB y quedan ' + free + ' MB libres: quizá no quepa. Si falla, borra apps que no uses en la tele.'});
    }
    file = TEMP + '/freetv-' + appId.replace(/[^A-Za-z0-9._-]/g, '_') + '.ipk';
    await this.exec(conn, '/bin/mkdir -p ' + TEMP + ' && /bin/chmod 777 ' + TEMP);

    this.set({phase: 'downloading'});
    var limit = Math.min(MAX_PACKAGE, Math.max(8 * 1048576, Math.round((m.ipkSize || 0) * 1.25) || MAX_PACKAGE));
    var get = function (url) { return self.exec(conn, '/bin/rm -f ' + q(file) + '; ' + CURL + ' -fsSL --connect-timeout 20 --max-time 1800 --max-filesize ' + limit + ' -o ' + q(file) + ' ' + q(url)); };
    var d = await get(m.ipkUrl), mirror = githubMirror(m.ipkUrl);
    // An older TV may not trust github.com's certificate (Sectigo ECC) while it trusts github.io's (Let's Encrypt): the same file from the
    // project's own GitHub Pages site, when it publishes one there (Stremio Claude does). The hash below decides either way.
    if (d.code !== 0 && mirror) { this.log('download from github.com failed (' + d.err.trim().split('\n').pop() + '), trying ' + mirror); d = await get(mirror); }
    if (d.code !== 0) throw fail('No pude descargar el paquete (' + (d.err.trim().split('\n').pop() || 'código ' + d.code) + ').');

    this.set({phase: 'verifying'});
    var h = await this.exec(conn, 'sha256sum ' + q(file));
    var got = (h.out.trim().split(/\s+/)[0] || '').toLowerCase();
    if (got !== hash) throw fail('El hash NO coincide con el del catálogo: lo he borrado y no instalo nada.');

    this.set({phase: 'installing'});
    var payload = JSON.stringify({id: realId, ipkUrl: file, subscribe: true}), state = '', bad = '', lines = '';
    var ran = await this.exec(conn, TMO + '600 luna-send-pub -i luna://com.webos.appInstallService/dev/install ' + q(payload), function (text) {
      lines += text;
      var parts = lines.split('\n');
      lines = parts.pop();
      for (var k = 0; k < parts.length; k++) {
        var obj = null;
        try { obj = JSON.parse(parts[k]); } catch (e) { continue; }
        var s = obj && obj.details && obj.details.state ? String(obj.details.state) : '';
        if (/FAILED/i.test(s)) { bad = (obj.details && obj.details.reason) || s; return true; }
        if (/installed|^SUCCESS/i.test(s)) { state = s; return true; }
        if (obj && obj.returnValue === false) { bad = obj.errorText || 'la tele rechazó la instalación'; return true; }
      }
      return false;
    });
    await this.exec(conn, '/bin/rm -f ' + q(file));
    file = '';
    var said = ran && !bad ? String(ran.err || '').trim().split('\n').pop().slice(0, 160) : '';
    if (!state) throw fail('La tele no pudo instalarla: ' + (bad || said || 'sin respuesta') + (/space/i.test(bad) ? ' Libera espacio borrando apps que no uses en la tele.' : ''));
    await this.exec(conn, '/usr/sbin/ls-control scan-services');

    // «Success» has been said for installs that did not happen (YouTube AdFree over the official one): look for the app.
    var ids = await this.installedIds(conn);
    if (ids && ids.indexOf(realId) < 0) {
      throw fail('La tele dijo que sí, pero «' + realId + '» no aparece entre sus apps. Si sustituye a una de LG, borra la original en la tele y vuelve a probar.');
    }
    this.set({phase: 'done', message: ''});
  } catch (e) {
    this.set({phase: 'failed', message: e && e.fatal ? e.message : 'No se pudo instalar: ' + (e && e.message ? e.message : e)});
    this.log('install failed: ' + this.job.message);
  } finally {
    if (conn) {
      try { if (file) await this.exec(conn, '/bin/rm -f ' + q(file)); } catch (e) {}
      try { conn.end(); } catch (e) {}
    }
    if (!opts.inBatch) this.busy = false;
  }
};

/**
 * FreeTV's own update (see update.js): the package of a release of FreeTV's repository, downloaded by the TV's curl, checked against the
 * release's SHA256SUMS, and installed over this app with the same /dev/install call an app install uses. The install then runs apart from
 * this service (the package replaces this very service), and opens FreeTV again when it is done.
 * info comes from update.js (never from the page): {version, ipkName, ipkUrl, sumsUrl, size}.
 */
Store.prototype.selfUpdate = async function (info) {
  var self = this, conn = null, file = TEMP + '/freetv-self-update.ipk';
  try {
    if (!info || !URL_RE.test(info.ipkUrl || '') || !URL_RE.test(info.sumsUrl || '') || !/^[A-Za-z0-9._-]+$/.test(info.ipkName || '')) throw fail('La actualización no es válida.');
    conn = await this.connect();
    this.set({phase: 'starting', id: 'com.gathin.tvhome', title: 'FreeTV ' + info.version, message: '', note: ''});
    var free = await this.freeMb(conn), sizeMb = (info.size || 0) / 1048576;
    if (free !== null && sizeMb && free < sizeMb * 2.5) throw fail('Ocupa unos ' + Math.round(sizeMb) + ' MB y solo quedan ' + free + ' MB libres: borra apps que no uses.');
    await this.exec(conn, '/bin/mkdir -p ' + TEMP + ' && /bin/chmod 777 ' + TEMP);
    this.set({phase: 'downloading'});
    var d = await this.exec(conn, '/bin/rm -f ' + q(file) + '; ' + CURL + ' -fsSL --connect-timeout 20 --max-time 900 --max-filesize ' + (60 * 1048576) + ' -o ' + q(file) + ' ' + q(info.ipkUrl));
    if (d.code !== 0) throw fail('No pude descargar la actualización (' + (d.err.trim().split('\n').pop() || 'código ' + d.code) + ').');
    var sums = await this.exec(conn, CURL + ' -fsSL --connect-timeout 20 --max-time 60 --max-filesize 65536 ' + q(info.sumsUrl));
    if (sums.code !== 0) throw fail('No pude leer las sumas de comprobación de la versión.');
    var want = '';
    sums.out.split('\n').forEach(function (line) {
      var m = /^([0-9a-fA-F]{64})\s+\*?(\S+)\s*$/.exec(line.trim());
      if (m && m[2] === info.ipkName) want = m[1].toLowerCase();
    });
    if (!SHA_RE.test(want)) throw fail('La versión no publica la suma SHA-256 de su paquete: no la instalo.');
    this.set({phase: 'verifying'});
    var h = await this.exec(conn, 'sha256sum ' + q(file));
    if ((h.out.trim().split(/\s+/)[0] || '').toLowerCase() !== want) throw fail('La suma SHA-256 NO coincide: la he borrado y no instalo nada.');
    this.set({phase: 'installing'});
    var payload = JSON.stringify({id: 'com.gathin.tvhome', ipkUrl: file, subscribe: true});
    // Apart from this session and this service (the package replaces both): install, scan the services, open FreeTV, clean up. The
    // script goes over as base64 (it has quotes of its own) and runs with nohup.
    var ilog = TEMP + '/freetv-self-update.install.log';
    var script = TMO + '600 luna-send-pub -i luna://com.webos.appInstallService/dev/install \'' + payload + '\' > ' + ilog + ' 2>&1 &\nPID=$!\ni=0\n' +
      'while [ $i -lt 240 ]; do grep -q -E \'"state":"installed"|FAILED\' ' + ilog + ' && break; sleep 2; i=$((i+1)); done\nkill $PID 2>/dev/null\n' +
      '/usr/sbin/ls-control scan-services\nsleep 3\nluna-send-pub -n 1 luna://com.webos.applicationManager/launch \'{"id":"com.gathin.tvhome"}\'\n' +
      '/bin/rm -f \'' + file + '\' \'' + ilog + '\' \'' + TEMP + '/freetv-self-update.sh\'\n';
    var runner = TEMP + '/freetv-self-update.sh';
    await this.exec(conn, 'echo ' + Buffer.from(script).toString('base64') + ' | base64 -d > ' + runner);
    await this.exec(conn, 'nohup /bin/sh ' + runner + ' > ' + TEMP + '/freetv-self-update.log 2>&1 < /dev/null &');
    this.set({phase: 'done', message: ''});
    file = '';
  } catch (e) {
    this.set({phase: 'failed', message: e && e.fatal ? e.message : 'No se pudo actualizar: ' + (e && e.message ? e.message : e)});
    this.log('self update failed: ' + this.job.message);
    try { if (conn && file) await this.exec(conn, '/bin/rm -f ' + q(file)); } catch (x) {}
  } finally {
    try { if (conn) conn.end(); } catch (e) {}
    this.busy = false;
  }
};

Store.prototype.startSelfUpdate = function (info) {
  if (this.busy) return {ok: false, error: 'Ya hay una instalación en marcha.'};
  this.busy = true;
  this.set({phase: 'starting', id: 'com.gathin.tvhome', title: '', message: '', note: '', batch: null});
  this.selfUpdate(info);
  return {ok: true};
};

var DEVMODE_TOKEN = '/var/luna/preferences/devmode_enabled';
var DEVMODE_URL = 'https://developer.lge.com/secure/';

/**
 * Asks LG how long the Developer Mode session has left, from the TV's own shell (the Developer Mode user can read the session file;
 * an app service cannot). The token is read inside the command and never leaves it: what comes back is LG's answer, with the token
 * masked, and it is never logged. Resolves {ok, hours} or {ok:false, error}.
 */
Store.prototype.devmodeLeft = async function (conn, operation) {
  var cmd = 'T=$(tr -d "\\r\\n " < ' + DEVMODE_TOKEN + ') && [ -n "$T" ] && ' + CURL + ' -sS -m 30 "' + DEVMODE_URL +
    (operation === 'extend' ? 'Reset' : 'Check') + 'DevModeSession.dev?sessionToken=$T" 2>&1 | sed "s/$T/<hidden>/g"';
  var r = await this.exec(conn, cmd), answer;
  try { answer = JSON.parse(r.out.trim()); } catch (e) { return {ok: false, error: 'LG no contestó como se esperaba.'}; }
  if (answer.result !== 'success') return {ok: false, error: 'LG dijo «' + String(answer.errorMsg || answer.result || '').slice(0, 80) + '».'};
  if (operation === 'extend') return {ok: true, hours: null};
  var m = /^(\d+):(\d\d):(\d\d)$/.exec(String(answer.errorMsg || ''));
  if (!m) return {ok: false, error: 'No entiendo el tiempo que dice LG.'};
  return {ok: true, hours: parseInt(m[1], 10) + parseInt(m[2], 10) / 60 + parseInt(m[3], 10) / 3600};
};

/** Looks, and extends when less than `below` hours are left (or always with below = Infinity). Resolves {ok, before, after, extended, error}. */
Store.prototype.devmodeTick = async function (below) {
  var conn = null;
  try {
    conn = await this.connect();
    var before = await this.devmodeLeft(conn, 'check');
    if (!before.ok) return {ok: false, error: before.error};
    if (before.hours >= below) return {ok: true, before: before.hours, after: before.hours, extended: false};
    var done = await this.devmodeLeft(conn, 'extend');
    if (!done.ok) return {ok: false, before: before.hours, error: done.error};
    var after = await this.devmodeLeft(conn, 'check');
    if (!after.ok) return {ok: false, before: before.hours, error: after.error};
    // Only a countdown that grew counts as renewed: a generic "success" is not enough.
    if (after.hours <= before.hours + 1 / 60) return {ok: false, before: before.hours, after: after.hours, error: 'LG dijo que sí, pero el contador no ha subido.'};
    return {ok: true, before: before.hours, after: after.hours, extended: true};
  } catch (e) {
    return {ok: false, error: String(e && e.message || e)};
  } finally {
    if (conn) { try { conn.end(); } catch (e) {} }
  }
};

/**
 * Is LG's ACR (automatic content recognition: it listens to the sound of what is on, and sends fingerprints to an advertising partner)
 * running? Read-only: the TV writes its state to /tmp/acr.xml. Resolves {ok, acr, send, audio, solution, popup}.
 */
Store.prototype.privacy = async function (conn) {
  var r = await this.exec(conn, 'head -c 6000 /tmp/acr.xml 2>/dev/null');
  var xml = r.out;
  if (xml.indexOf('<acr_config') < 0) return {ok: false, error: 'La tele no tiene el fichero del ACR (o no se puede leer).'};
  function attr(name) { var m = new RegExp('\\b' + name + '="([^"]*)"').exec(xml); return m ? m[1] : ''; }
  var audio = /<audio[^>]*capture="(\w+)"/.exec(xml);
  return {ok: true, acr: attr('ACR_On') === 'true', launched: attr('ACRServiceLaunched') === 'true', send: attr('send_data') === 'true',
          audio: !!audio && audio[1] === 'true', solution: attr('ACRSolution'), country: attr('CountryCode')};
};

var STATE_DIR = '/media/developer/apps/usr/palm/services/com.gathin.tvhome.store/state';

/**
 * Installing FreeTV (appinstalld) makes every file of the app group-and-world readable, and key.pem is the Developer Mode key: any
 * app on the TV could read it. Through its own Developer Mode shell (the owner of the file) the service puts it back to 640.
 */
Store.prototype.hardenState = async function () {
  var conn = null;
  try {
    conn = await this.connect();
    await this.exec(conn, '/bin/chmod 640 ' + STATE_DIR + '/key.pem 2>/dev/null; true');
  } catch (e) {
    this.log('harden: ' + (e && e.message ? e.message : e));
  } finally {
    if (conn) { try { conn.end(); } catch (e) {} }
  }
};

var PROTECTED = /^(com\.gathin\.|com\.local\.nativehome$|freetv\.store$)/;   // FreeTV's own pieces are never removed from here

/**
 * Uninstalls an app, as `ares-install -r` does (/dev/remove). The TV only lets Developer Mode remove what was installed through
 * Developer Mode: for an LG or store app it answers FAILED_REMOVE, and that is reported as code 'not-removable', not hidden.
 * Resolves to {ok:true} or {ok:false, error, code}.
 */
Store.prototype.remove = async function (appId) {
  var conn = null;
  if (!ID_RE.test(appId || '')) return {ok: false, error: 'Identificador no válido.'};
  if (PROTECTED.test(appId)) return {ok: false, error: 'FreeTV no se borra a sí misma desde aquí.', code: 'protected'};
  if (this.busy) return {ok: false, error: 'Hay una instalación en marcha: espera a que acabe.'};
  this.busy = true;
  try {
    conn = await this.connect();
    var payload = JSON.stringify({id: appId, subscribe: true}), state = '', bad = '', lines = '';
    await this.exec(conn, TMO + '120 luna-send-pub -i luna://com.webos.appInstallService/dev/remove ' + q(payload), function (text) {
      lines += text;
      var parts = lines.split('\n');
      lines = parts.pop();
      for (var k = 0; k < parts.length; k++) {
        var obj = null;
        try { obj = JSON.parse(parts[k]); } catch (e) { continue; }
        var s = obj && obj.details && obj.details.state ? String(obj.details.state) : '';
        if (/FAILED/i.test(s)) { bad = (obj.details && obj.details.reason) || s; return true; }
        if (/removed|^SUCCESS/i.test(s)) { state = s; return true; }
        if (obj && obj.returnValue === false) { bad = obj.errorText || 'la tele rechazó el borrado'; return true; }
      }
      return false;
    });
    if (!state) {
      this.log('remove ' + appId + ' failed: ' + (bad || 'no answer'));
      return {ok: false, code: /FAILED_REMOVE|not.*(found|installed)|denied/i.test(bad) ? 'not-removable' : 'failed', error: bad || 'sin respuesta'};
    }
    var ids = await this.installedIds(conn);
    if (ids && ids.indexOf(appId) >= 0) return {ok: false, code: 'failed', error: 'La tele dijo que la había borrado, pero sigue instalada.'};
    return {ok: true};
  } catch (e) {
    return {ok: false, code: 'failed', error: String(e && e.message || e)};
  } finally {
    if (conn) { try { conn.end(); } catch (e) {} }
    this.busy = false;
  }
};

/** Starts an install; returns {ok:true} or {ok:false, error}. */
Store.prototype.start = function (appId, flag, update) {
  if (!ID_RE.test(appId || '')) return {ok: false, error: 'Identificador no válido.'};
  if (this.busy) return {ok: false, error: 'Ya hay una instalación en marcha.'};
  this.busy = true;
  this.set({phase: 'starting', id: appId, title: '', message: '', note: '', batch: null});
  this.run(appId, flag || '', {update: !!update});
  return {ok: true};
};

/**
 * Updates every app that has a newer version, one after the other, with the same checks as an install. The ones that need a
 * confirmation (CAUTION other than the "official removed" one) are left for the person to update one by one. The progress is in
 * job.batch: {total, n, done, failed, finished}.
 */
Store.prototype.startUpdateAll = function () {
  if (this.busy) return {ok: false, error: 'Ya hay una instalación en marcha.'};
  this.busy = true;
  this.set({phase: 'starting', id: '*updates', title: '', message: '', note: '', batch: {total: 0, n: 0, done: 0, failed: 0, finished: false}});
  this.runUpdateAll();
  return {ok: true};
};

Store.prototype.runUpdateAll = async function () {
  var batch = this.job.batch, list = [], conn = null, i;
  try {
    conn = await this.connect();
    list = (await this.updates(conn)).list.filter(function (u) { return !u.flag; });
  } catch (e) {
    this.set({phase: 'failed', id: '*updates', message: 'No se pudo mirar las actualizaciones: ' + (e && e.message ? e.message : e)});
    batch.finished = true;
    this.busy = false;
    return;
  } finally {
    if (conn) { try { conn.end(); } catch (e) {} }
  }
  batch.total = list.length;
  for (i = 0; i < list.length; i++) {
    batch.n = i + 1;
    this.set({batch: batch});
    await this.run(list[i].id, '', {update: true, inBatch: true});
    if (this.job.phase === 'done') batch.done++; else batch.failed++;
    this.set({batch: batch});
  }
  batch.finished = true;
  this.set({phase: 'done', id: '*updates', title: '', message: '', batch: batch});
  this.busy = false;
};

/** Can the SSH session be opened? (what the screen asks before it offers the Install button) */
Store.prototype.check = async function () {
  var conn = null;
  try {
    conn = await this.connect();
    var r = await this.exec(conn, 'echo freetv-ok');
    return r.out.indexOf('freetv-ok') >= 0 ? {ok: true} : {ok: false, error: 'La tele no respondió como se esperaba.'};
  } catch (e) {
    return {ok: false, error: String(e && e.message || e)};
  } finally {
    if (conn) { try { conn.end(); } catch (e) {} }
  }
};

module.exports = {Store: Store, CAUTION: CAUTION, PROTECTED: PROTECTED, isNewer: isNewer, githubRepo: githubRepo, githubMirror: githubMirror, GITHUB_DEFAULT: GITHUB_DEFAULT, GH_CACHE: GH_CACHE};
