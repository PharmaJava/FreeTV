'use strict';
/*
 * FreeTV's checks that need neither a TV nor the internet:  node tests/run.js
 * (the store service's logic with a mocked TV shell, and the shape of what the screen builds). CI runs it on every push.
 */
var assert = require('assert'), path = require('path'), fs = require('fs');
// python3 on Linux and macOS; on Windows (Git Bash, cmd) it is often only python or the py launcher.
var PYTHON = (function () {
  var names = process.platform === 'win32' ? ['python3', 'python', 'py'] : ['python3'];
  for (var i = 0; i < names.length; i++) if (!require('child_process').spawnSync(names[i], ['--version']).error) return names[i];
  return 'python3';
})();
var root = path.join(__dirname, '..');
var store = require(path.join(root, 'store-service', 'store.js')), Store = store.Store, isNewer = store.isNewer;
var passed = 0;

function ok(name, fn) {
  return Promise.resolve().then(fn).then(function () {
    passed++;
    console.log('  ok   ' + name);
  }, function (e) {
    console.log('  FAIL ' + name + ': ' + (e && e.message || e));
    process.exitCode = 1;
  });
}

var HASH = new Array(65).join('a');
function app(id, version, extra) {
  var m = {version: version, rootRequired: false, ipkUrl: 'https://example.com/' + id + '.ipk', ipkHash: {sha256: HASH}};
  for (var k in extra) m[k] = extra[k];
  return {id: id, title: id, manifest: m};
}

function fake(catalogue, installed) {
  var s = new Store({});
  s.connect = function () { return Promise.resolve({end: function () {}}); };
  s.catalogue = function () { return Promise.resolve(catalogue); };
  s.devApps = function () { return Promise.resolve(installed); };
  s.exec = function () { return Promise.resolve({code: 0, out: '', err: ''}); };
  s.freeMb = function () { return Promise.resolve(250); };
  return s;
}

function answer(minutes) {
  return {code: 0, out: '{"result":"success","errorCode":"200","errorMsg":"' + minutes + '"}', err: ''};
}

Promise.resolve()
  .then(function () {
    console.log('versions and updates');
    return ok('version comparison', function () {
      [['1.2.3', '1.2.2', true], ['1.2', '1.2.0', false], ['1.10', '1.9', true], ['2.0.6-beta', '2.0.5', true], ['1.2.0', '1.2.0-beta', true],
       ['1.2.0-beta', '1.2.0', false], ['21.90.901', '21.90.900', true], ['abc', '1.0', false], ['1.0', '', false], ['v1.1', '1.0.9', true]].forEach(function (t) {
        assert.strictEqual(isNewer(t[0], t[1]), t[2], t[0] + ' vs ' + t[1]);
      });
    });
  })
  .then(function () {
    return ok('only safe apps with a newer version are offered', function () {
      var s = fake([app('a.new', '2.0'), app('a.same', '1.0'), app('a.root', '3.0', {rootRequired: true}), app('youtube.leanback.v4', '0.6.0'),
                    app('com.open.hidden.menu', '9.0'), app('a.nohash', '5.0', {ipkHash: {}}), app('a.http', '5.0', {ipkUrl: 'http://example.com/x.ipk'}),
                    app('a.notinstalled', '9.9')],
                   [{id: 'a.new', version: '1.0'}, {id: 'a.same', version: '1.0'}, {id: 'a.root', version: '1.0'}, {id: 'youtube.leanback.v4', version: '0.5.3'},
                    {id: 'com.open.hidden.menu', version: '1.0'}, {id: 'a.nohash', version: '1.0'}, {id: 'a.http', version: '1.0'}, {id: 'a.local', version: '1.0'}]);
      return s.updates(null).then(function (r) {
        assert.deepStrictEqual(r.list.map(function (u) { return u.id; }), ['a.new', 'youtube.leanback.v4', 'com.open.hidden.menu']);
        assert.strictEqual(r.list[2].flag, 'sensitive');
        assert.strictEqual(r.list[1].flag, '');   // "delete the official first" only matters for the first install
        assert.strictEqual(r.installed['a.local'], '1.0');
      });
    });
  })
  .then(function () {
    return ok('update all leaves out what needs a confirmation, one at a time', function () {
      var s = fake([app('a.new', '2.0'), app('com.open.hidden.menu', '9.0'), app('b.new', '2.0')],
                   [{id: 'a.new', version: '1'}, {id: 'com.open.hidden.menu', version: '1'}, {id: 'b.new', version: '1'}]);
      var ran = [];
      s.run = function (id, flag, opts) {
        ran.push(id + ':' + (opts.inBatch ? 'batch' : ''));
        s.set({phase: 'done', id: id});
        return Promise.resolve();
      };
      assert.strictEqual(s.startUpdateAll().ok, true);
      assert.strictEqual(s.startUpdateAll().ok, false, 'a second batch while one runs');
      return new Promise(function (res) {
        var t = setInterval(function () { if (s.job.batch && s.job.batch.finished) { clearInterval(t); res(); } }, 10);
      }).then(function () {
        assert.deepStrictEqual(ran, ['a.new:batch', 'b.new:batch']);
        assert.strictEqual(s.job.batch.done, 2);
        assert.strictEqual(s.busy, false);
      });
    });
  })
  .then(function () {
    console.log('developer mode');
    return ok('time left is read from LG without the token leaving the command', function () {
      var s = fake([], []), seen = '';
      s.exec = function (conn, cmd) { seen = cmd; return Promise.resolve(answer('879:51:25')); };
      return s.devmodeLeft(null, 'check').then(function (r) {
        assert.strictEqual(r.ok, true);
        assert.ok(Math.abs(r.hours - 879.857) < 0.01);
        assert.ok(/devmode_enabled/.test(seen) && /\$T/.test(seen) && /<hidden>/.test(seen), 'token read and masked inside the command');
        assert.ok(!/[0-9a-f]{40}/i.test(seen), 'no token value in the command');
      });
    });
  })
  .then(function () {
    return ok('a renewal counts only when the countdown grew', function () {
      var answers = [answer('100:00:00'), answer('GNL'), answer('100:00:00')], n = 0, s = fake([], []);
      s.exec = function () { return Promise.resolve(answers[n++]); };
      return s.devmodeTick(336).then(function (r) {
        assert.strictEqual(r.ok, false, 'a generic success is not a renewal');
        assert.ok(/contador/.test(r.error));
      });
    });
  })
  .then(function () {
    return ok('a renewal that raised the countdown is confirmed', function () {
      var answers = [answer('100:00:00'), answer('GNL'), answer('999:59:56')], n = 0, s = fake([], []);
      s.exec = function () { return Promise.resolve(answers[n++]); };
      return s.devmodeTick(336).then(function (r) {
        assert.strictEqual(r.ok, true);
        assert.strictEqual(r.extended, true);
        assert.ok(r.after > 999);
      });
    });
  })
  .then(function () {
    return ok('nothing is renewed while plenty is left', function () {
      var s = fake([], []), calls = 0;
      s.exec = function () { calls++; return Promise.resolve(answer('900:00:00')); };
      return s.devmodeTick(336).then(function (r) {
        assert.strictEqual(r.extended, false);
        assert.strictEqual(calls, 1);
      });
    });
  })
  .then(function () {
    console.log('the home screen');
    return ok('every home script parses and every tr() has its three languages', function () {
      var dir = path.join(root, 'home'), bad = [];
      fs.readdirSync(dir).filter(function (f) { return /\.js$/.test(f); }).forEach(function (f) {
        try { new Function(fs.readFileSync(path.join(dir, f), 'utf8')); } catch (e) { bad.push(f + ': ' + e.message); }
      });
      assert.deepStrictEqual(bad, []);
      var home = fs.readFileSync(path.join(dir, 'home.js'), 'utf8'), empty = [], str = "'(?:[^'\\\\]|\\\\.)*'";
      (home.match(new RegExp('\\btr\\(' + str + ',\\s*' + str + ',\\s*' + str + '\\)', 'g')) || []).forEach(function (call) {
        if (/,\s*''\s*[,)]|tr\(''/.test(call)) empty.push(call.slice(0, 70));
      });
      assert.deepStrictEqual(empty, []);
    });
  })
  .then(function () {
    return ok('the TV shows FreeTV and this version while it starts', function () {
      var info = JSON.parse(fs.readFileSync(path.join(root, 'home', 'appinfo.json'), 'utf8'));
      assert.strictEqual(info.title, 'FreeTV');
      assert.strictEqual(info.splashBackground, 'splash.png');
      var png = fs.readFileSync(path.join(root, 'home', info.splashBackground)), at = 8, version = null;
      while (at < png.length) {   // the version tools/make_splash.py wrote in a tEXt chunk
        var len = png.readUInt32BE(at), type = png.toString('latin1', at + 4, at + 8);
        if (type === 'tEXt') {
          var kv = png.toString('latin1', at + 8, at + 8 + len).split('\0');
          if (kv[0] === 'version') version = kv[1];
        }
        at += 12 + len;
      }
      assert.strictEqual(version, info.version, 'run python3 tools/make_splash.py after changing the version');
    });
  })
  .then(function () {
    console.log('diagnostics and my list');
    var js = fs.readFileSync(path.join(root, 'home', 'home.js'), 'utf8'), svc = fs.readFileSync(path.join(root, 'store-service', 'service.js'), 'utf8');
    return ok('the diagnostics report and my list are registered, and the report carries no keys or names', function () {
      assert.ok(/INFO\.diag = infoDiag;/.test(js) && /INFO\.watchlist = infoWatchlist;/.test(js), 'both sheets are registered next to the table');
      assert.ok(/service\.register\('diagSave'/.test(svc), 'the service keeps the report');
      var report = /function diagReport\(\) \{[\s\S]*?\n  \}\n/.exec(js)[0];
      assert.ok(!/tmdbKey|userName|city|kidsPin|ssapKey|Key\b/.test(report.replace(/ssapKey/g, '')), 'nothing secret or personal in the report');
      assert.ok(/openPickMenu\(p\)/.test(js), 'holding OK on a pick opens its menu');
      assert.ok(/service\.register\('appDataProbe'/.test(svc) && /\^\[a-z0-9\]\[a-z0-9\.\\-\]\{2,60\}\$/.test(svc), 'the probe takes only an app id');
      assert.ok(!/cat |readFile|grep /.test(/service\.register\('appDataProbe'[\s\S]*?\n\}\);/.exec(svc)[0]), 'it lists names and permissions, never contents');
    });
  })
  .then(function () {
    console.log('the store without its main catalogue');
    return ok('when the main catalogue cannot be read the other sources still install, and with none it is an error as before', async function () {
      var other = {id: 'com.rezkatv.app', manifest: {id: 'com.rezkatv.app', version: '1.0.0', rootRequired: false}}, calls = [];
      var s = new Store({});
      s.exec = async function (c, cmd) {
        calls.push(cmd);
        if (/repo\.webosbrew\.org/.test(cmd)) return {code: 60, out: '', err: 'curl: (60) SSL certificate problem: self signed certificate'};
        if (/rezkatv/.test(cmd)) return {code: 0, out: JSON.stringify({packages: [other]}), err: ''};
        return {code: 22, out: '', err: 'x'};
      };
      var apps = await s.catalogue(null);
      assert.ok(apps.some(function (a) { return a.id === 'com.rezkatv.app'; }), 'the other source is offered');
      s.exec = async function () { return {code: 60, out: '', err: 'curl: (60) SSL certificate problem'}; };
      var failed = false;
      try { await s.catalogue(null); } catch (e) { failed = /No pude leer el catálogo/.test(e.message); }
      assert.ok(failed, 'with nothing reachable: the same error');
    });
  })
  .then(function () {
    console.log('apps from a GitHub link');
    return ok('a GitHub project is offered only with its .ipk and the hash its own release publishes for that file', async function () {
      assert.strictEqual(store.githubRepo('https://github.com/silirim/VodMax/releases/tag/v1'), 'silirim/VodMax');
      assert.strictEqual(store.githubRepo('github.com/a/b.git'), 'a/b');
      assert.strictEqual(store.githubRepo('a/b'), 'a/b');
      assert.strictEqual(store.githubMirror('https://github.com/PharmaJava/webos/releases/download/v1.2.4/tv.stremioorigin.app_1.2.4_arm.ipk'), 'https://pharmajava.github.io/webos/tv.stremioorigin.app_1.2.4_arm.ipk');
      assert.strictEqual(store.githubMirror('https://evil.com/PharmaJava/webos/releases/download/v1/x.ipk'), '');
      assert.strictEqual(store.githubMirror('https://github.com/a/b/releases/download/v1/x.tar.gz'), '');
      assert.strictEqual(store.githubRepo('https://evil.example/a/b'), '');
      var good = 'a'.repeat(64), rel = {assets: [
        {name: 'app.demo.client_1.2.3_all.ipk', size: 10, browser_download_url: 'https://github.com/o/r/releases/download/v1.2.3/app.demo.client_1.2.3_all.ipk'},
        {name: 'SHA256SUMS', browser_download_url: 'https://github.com/o/r/releases/download/v1.2.3/SHA256SUMS'}]};
      function fake(sums) {
        var s = new Store({});
        s.exec = async function (c, cmd) {
          if (/api\.github\.com/.test(cmd)) return {code: 0, out: JSON.stringify(rel), err: ''};
          if (/SHA256SUMS/.test(cmd)) return {code: 0, out: sums, err: ''};
          return {code: 22, out: '', err: ''};
        };
        return s;
      }
      var p = await fake(good + '  app.demo.client_1.2.3_all.ipk\n').githubPackage(null, 'o/r');
      assert.strictEqual(p.id, 'app.demo.client');
      assert.strictEqual(p.manifest.version, '1.2.3');
      assert.strictEqual(p.manifest.ipkHash.sha256, good);
      assert.strictEqual(p.github, true);
      var refused = false;
      try { await fake('b'.repeat(64) + '  another.ipk\n').githubPackage(null, 'o2/r2'); } catch (e) { refused = /no publica el hash/.test(e.message); }
      assert.ok(refused, 'no hash for that file: refused');
      // no SHA256SUMS at all (IPTVnator): the SHA-256 GitHub computed for the file (its "digest") is taken; a malformed one is not
      var dg = 'd'.repeat(64);
      rel = {assets: [{name: 'com.iptvnator.tv.prototype_0.1.25_all.ipk', size: 10, digest: 'sha256:' + dg,
        browser_download_url: 'https://github.com/o3/r3/releases/download/v0.25.0/com.iptvnator.tv.prototype_0.1.25_all.ipk'}]};
      var p2 = await fake('').githubPackage(null, 'o3/r3');
      assert.strictEqual(p2.id, 'com.iptvnator.tv.prototype');
      assert.strictEqual(p2.manifest.ipkHash.sha256, dg);
      rel.assets[0].digest = 'sha256:xyz';
      refused = false;
      try { await fake('').githubPackage(null, 'o4/r4'); } catch (e) { refused = /no publica el hash/.test(e.message); }
      assert.ok(refused, 'a malformed digest is no hash: refused');
    });
  })
  .then(function () {
    console.log('Jellyfin and Plex in Continue watching');
    var ms = require(path.join(root, 'store-service', 'mediaservers.js')), os2 = require('os');
    var mdir = fs.mkdtempSync(path.join(os2.tmpdir(), 'freetv-media-'));
    return ok('Jellyfin and Plex give started titles with the minutes left, and only tokens are kept (never the password)', async function () {
      var jf = ms.jfPick([
        {Id: 'a1', Type: 'Episode', Name: 'Pilot', SeriesName: 'Show', SeriesId: 's1', SeriesPrimaryImageTag: 'tg', ParentIndexNumber: 2, IndexNumber: 5, RunTimeTicks: 30000000000, UserData: {PlaybackPositionTicks: 12000000000, LastPlayedDate: '2026-11-09T10:00:00Z'}},
        {Id: 'a2', Type: 'Movie', Name: 'Done', RunTimeTicks: 1000000000, UserData: {PlaybackPositionTicks: 990000000}},
        {Id: 'a3', Type: 'Movie', Name: 'Fresh', RunTimeTicks: 1000000000, UserData: {PlaybackPositionTicks: 0}},
        {Id: 'a4', Type: 'Movie', Name: 'Film', ImageTags: {Primary: 'pt'}, RunTimeTicks: 6000000000, UserData: {PlaybackPositionTicks: 3000000000, LastPlayedDate: '2026-11-10T10:00:00Z'}}], 'http://nas:8096');
      assert.strictEqual(jf.length, 2, 'finished and not started are left out');
      assert.strictEqual(jf[0].name, 'Film');
      assert.strictEqual(jf[1].ep, 'T2 · E5');
      assert.strictEqual(jf[1].pct, 40);
      assert.strictEqual(jf[1].left, 30, '30 minutes left');
      assert.ok(/^http:\/\/nas:8096\/Items\/s1\/Images\/Primary/.test(jf[1].poster), 'an episode shows its series poster');
      var px = ms.plexPick([
        {ratingKey: '9', type: 'episode', title: 'E', grandparentTitle: 'Plex Show', parentIndex: 1, index: 3, viewOffset: 600000, duration: 2400000, lastViewedAt: 1790000000, grandparentThumb: '/library/metadata/1/thumb/1'},
        {ratingKey: '8', type: 'episode', title: 'Up next', grandparentTitle: 'X', duration: 100000}], {uri: 'http://nas:32400', serverToken: 'T'});
      assert.strictEqual(px.length, 1, 'an unstarted up-next episode is not "continue"');
      assert.strictEqual(px[0].left, 30);
      assert.strictEqual(px[0].pct, 25);
      var srv = ms.plexServer([{name: 'Cloud', provides: 'player', connections: []}, {name: 'Home', provides: 'server', accessToken: 'S', connections: [{uri: 'https://x.plex.direct:32400', protocol: 'https', local: false}, {uri: 'http://192.168.1.5:32400', protocol: 'http', local: true}]}], 'A');
      assert.strictEqual(srv.uri, 'http://192.168.1.5:32400');
      assert.strictEqual(srv.serverToken, 'S');
      assert.strictEqual(ms.jfServer('192.168.1.5:8096'), 'http://192.168.1.5:8096');
      assert.strictEqual(ms.jfServer('x y'), '');
      var calls = [];
      ms.setRequest(function (method, url, headers, body, done) {
        calls.push({url: url, body: body});
        if (body && body.Pw === 'good') done(null, {status: 200, json: {AccessToken: 'TOKEN123', User: {Id: 'u1'}}});
        else done(null, {status: 401, json: null});
      });
      var bad = await new Promise(function (r) { ms.jellyfinLogin(mdir, 'nas:8096', 'me', 'wrong', function (e) { r(e); }); });
      assert.ok(bad && bad.message === 'refused');
      assert.ok(!fs.existsSync(path.join(mdir, 'jellyfin.json')), 'a wrong password keeps nothing');
      var okk = await new Promise(function (r) { ms.jellyfinLogin(mdir, 'nas:8096', 'me', 'good', function (e) { r(e); }); });
      assert.strictEqual(okk, null);
      var kept = fs.readFileSync(path.join(mdir, 'jellyfin.json'), 'utf8');
      assert.ok(/TOKEN123/.test(kept) && !/good/.test(kept), 'the token is kept, the password is not');
      ms.logout(mdir, 'jellyfin');
      assert.ok(!fs.existsSync(path.join(mdir, 'jellyfin.json')), 'signing out forgets it');
      var js = fs.readFileSync(path.join(root, 'home', 'home.js'), 'utf8');
      assert.ok(/svcCall\('mediaLoginJellyfin'/.test(js) && /password = '';/.test(js), 'the page clears the password');
      assert.ok(/local: 'media'/.test(js) && /watchMeta\(it\)/.test(js), 'Continue watching merges them');
    });
  })
  .then(function () {
    console.log('picks open in Stremio Origin');
    return ok('a pick can open Stremio Origin with its title and year in front of the person (the app reads no title address)', function () {
      var js = fs.readFileSync(path.join(root, 'home', 'home.js'), 'utf8'), data = fs.readFileSync(path.join(root, 'home', 'data.js'), 'utf8');
      assert.ok(/choice === 'apps' && pickStremio\(\) && p\.kind\) \{ openInStremio\(p\)/.test(js), 'OK on a pick goes there');
      assert.ok(/function pickStremio\(\) \{ return openChoice\(\) === 'apps' && !!findApp\(STREMIO_APP\); \}/.test(js) && !/out\.push\('service'\)/.test(js), 'always, when the app is on the TV (only Nuvio or Litefin, picked by the person, go before it)');
      assert.ok(!/cycle\('pickOpen'/.test(js), 'no setting can send them elsewhere');
      var svc = fs.readFileSync(path.join(root, 'store-service', 'service.js'), 'utf8');
      assert.ok(/!\/\^\(movie\|series\)\$\/\.test\(type\) \|\| !\/\^tt\\d\{5,10\}\$\/\.test\(id\)/.test(svc), 'the note takes only movie/series and an IMDb id');
      assert.ok(/tmdb\.key \] \|\|/.test(svc), 'the key is given only when the app has none');
      assert.ok(/year: String\(o\.release_date \|\| o\.first_air_date/.test(data), 'a pick knows its year');
    });
  })
  .then(function () {
    console.log('Stremio Claude on Samsung');
    return ok('the web version ships in the Samsung package only; the TV lists it as Stremio Claude and opens it', function () {
      var cp = require('child_process'), vm = require('vm');
      function names(flag) {
        return JSON.parse(cp.execFileSync(PYTHON, ['-c', 'import sys,json; sys.path.insert(0,"tools"); import build_home as b; ' +
          'c=b.read_config("config.example.properties"); f=b.files(c' + flag + '); print(json.dumps(sorted(f)))'], {cwd: root, encoding: 'utf8'}));
      }
      var tizen = names(', tizen=True'), lg = names(''), android = names(', android=True');
      ['stremio/index.html', 'stremio/app.js', 'stremio/app.css'].forEach(function (n) {
        assert.ok(tizen.indexOf(n) >= 0, n + ' is in the Samsung package');
        assert.ok(lg.indexOf(n) < 0 && android.indexOf(n) < 0, n + ' is not in the LG or Android TV builds');
      });
      var app = fs.readFileSync(path.join(root, 'home', 'stremio', 'app.js'), 'utf8');
      new vm.Script(app);   // it compiles
      assert.ok(!/=>|\blet |\bconst |`/.test(app.replace(/'[^'\n]*'|"[^"\n]*"/g, '')), 'plain ES5 (the TV may run Chrome 56)');
      assert.ok(/link\.stremio\.com\/api\//.test(app) && /addonCollectionGet/.test(app) && /datastorePut/.test(app), 'the account is linked as the native app does');
      var tv = fs.readFileSync(path.join(root, 'home', 'tv.js'), 'utf8');
      assert.ok(/if \(samsung\) \{[^}]*id: 'tv\.stremioorigin\.app', title: 'Stremio Claude'/.test(tv.replace(/\n/g, ' ')), 'Samsung lists it with the native app\'s id');
      assert.ok(/id === 'tv\.stremioorigin\.app'\) \{ samsungStremio\('', ''\)/.test(tv), 'launching it opens the page');
      assert.ok(/'stremio\/index\.html' \+ open/.test(tv), 'a title opens on its own page');
      assert.ok(!/stremio\//.test(fs.readFileSync(path.join(root, 'android', 'build.sh'), 'utf8')), 'the Android TV build does not touch it');
      var mod = JSON.parse(fs.readFileSync(path.join(root, 'tizenbrew-torrent', 'package.json'), 'utf8'));
      assert.ok(mod.packageType === 'app' && mod.serviceFile === 'service.js' && mod.appPath === 'index.html' && mod.appName, 'a TizenBrew service module');
      ['service.js', 'index.html', 'src/service.js'].forEach(function (n) { assert.ok(fs.existsSync(path.join(root, 'tizenbrew-torrent', n)), n); });
      var ref = /var MODULE = '(gh\/PharmaJava\/FreeTV@v(\d+\.\d+\.\d+)\/tizenbrew-torrent)'/.exec(app);
      assert.ok(ref, 'the page names the module by a release tag');
      var svc = fs.readFileSync(path.join(root, 'tizenbrew-torrent', 'service.js'), 'utf8');
      new vm.Script(svc);
      assert.ok(/Array\.isArray\(announce\)/.test(svc), 'the bundle has its parse-torrent-file fix');
      assert.ok(/ModuleAction: 10/.test(app) && /StartService: 6/.test(app) && /GetModules: 4/.test(app), 'TizenBrew\'s events');
      assert.ok(!/autolaunchService/.test(app), 'the person\'s own auto-started services are never replaced');
    });
  })
  .then(function () {
    console.log('Android TV');
    return ok('the Android TV home: the host bridge lists and opens apps, Back and the colour keys arrive as LG codes, Stremio Origin is offered from GitHub, no LG-only files', function () {
      var vm = require('vm'), launched = [], keys = [];
      var doc = {activeElement: null, body: {dispatchEvent: function (e) { keys.push([e.type, e.keyCode]); }}, createEvent: function () { return {initEvent: function (t) { this.type = t; }}; }};
      var host = {apps: function () { return JSON.stringify([{id: 'com.netflix.ninja', title: 'Netflix', icon: 'https://freetv.local/icon/com.netflix.ninja'}, {id: 'io.freemytv', title: 'FreeTV'}]); },
        inputs: function () { return JSON.stringify([{id: 'live', label: 'Live TV'}, {id: 'input:x/HW1', label: 'PS5', connected: true}]); },
        launch: function (id, uri) { launched.push([id, uri]); return true; }, canInstall: function (p) { return p === 'tv.stremioorigin.app'; },
        zone: function () { return 'Europe/Madrid'; }};
      var win = {FreeTVHost: host, localStorage: {getItem: function () { return null; }, setItem: function () {}}};
      var ctx = {window: win, document: doc, localStorage: win.localStorage, setTimeout: function (f) { f(); }, JSON: JSON, Intl: Intl, navigator: {userAgent: ''}, tr: function (a, b) { return b; }, console: console};
      win.window = win; vm.createContext(ctx);
      vm.runInContext(fs.readFileSync(path.join(root, 'home', 'tv.js'), 'utf8') + '\nwindow.TV = TV;', ctx);
      var TV = win.TV;
      assert.strictEqual(TV.name, 'android');
      var apps = null; TV.apps(function (l) { apps = l; });
      assert.deepStrictEqual(apps.map(function (a) { return a.id; }), ['com.netflix.ninja', 'freetv.get:tv.stremioorigin.app', 'freetv.store'], 'FreeTV itself is hidden; Stremio Claude can be installed; the Store is there');
      var ins = null; TV.inputs(function (l) { ins = l; });
      assert.strictEqual(ins[0].key, 'live'); assert.strictEqual(ins[1].label, 'PS5');
      TV.launch('com.google.android.youtube.tv', {contentTarget: 'v=abc_12'}, function () {});
      assert.deepStrictEqual(launched[0], ['com.google.android.youtube.tv', 'https://www.youtube.com/watch?v=abc_12'], 'a channel video opens by its address');
      win.FreeTVHostKey('keydown', 461);
      assert.deepStrictEqual(keys[0], ['keydown', 461], 'Back reaches the page as LG\'s Back');
      assert.strictEqual(TV.keys.back, 461);
      var build = require('child_process').execFileSync(PYTHON, ['-c', 'import sys,json; sys.path.insert(0,"tools"); import build_home as b; ' +
        'c=b.read_config("config.example.properties"); f=b.files(c, android=True); print(json.dumps(sorted(f)))'], {cwd: root, encoding: 'utf8'});
      var names = JSON.parse(build);
      ['extras.js', 'renewal.js', 'helper-control.js', 'native-bootstrap.js', 'apps.js'].forEach(function (n) { assert.ok(names.indexOf(n) < 0, n + ' is LG only'); });
      var java = fs.readFileSync(path.join(root, 'android', 'app', 'src', 'io', 'freemytv', 'WebHome.java'), 'utf8');
      assert.ok(/SHA256SUMS/.test(java) && /does not match/.test(java), 'an APK is checked against its release\'s SHA256SUMS');
      assert.ok(/startsWith\("https:\/\/github\.com\/" \+ repo \+ "\/releases\/download\/"\)/.test(java), 'only github.com downloads of that project');
      var home = fs.readFileSync(path.join(root, 'home', 'home.js'), 'utf8');
      assert.ok(/SHELF\[s\]\[0\] === 'play' && TV\.name !== 'android'\) continue;/.test(home) && /SHELF\[s\]\[0\] === 'stremio' && TV\.name !== 'android' && TV\.name !== 'tizen'\) continue;/.test(home), 'Google Play is Android TV only; Stremio Claude is on Android TV and Samsung (LG unchanged)');
      assert.ok(/if \(TV\.name === 'android' && stremioHere && !Prefs\.opt\('stremioOffered'/.test(home), 'added to a saved shelf on Android TV only');
      assert.ok(/if \(TV\.name === 'android' \|\| TV\.name === 'tizen'\) \{ if \(!TV\.openStremio\(type, id\)/.test(home), 'Android and Samsung open a title themselves; LG keeps its store service');
      assert.ok(/id\.matches\("tt\\\\d\{5,10\}"\)/.test(java), 'only an IMDb id goes in the intent');
    });
  })
  .then(function () {
    console.log('Android TV Store');
    return ok('the catalogue pins each APK: only the package the source names, from its own project, its SHA-256 kept; the TV checks every entry; LG\'s Store is untouched', function () {
      var out = require('child_process').execFileSync(PYTHON, ['-c', [
        'import sys, json, hashlib; sys.path.insert(0, "tools"); import android_catalog as c',
        'src = {"id": "a.b.c", "title": "T", "desc": ["x", "y", "z"], "repo": "o/r", "asset": "[.]apk$", "prefer": ["armeabi-v7a"]}',
        'rels = [{"tag_name": "v2", "prerelease": True, "assets": []}, {"tag_name": "v1", "assets": [',
        '  {"name": "app-arm64-v8a.apk", "browser_download_url": "https://github.com/o/r/releases/download/v1/app-arm64-v8a.apk"},',
        '  {"name": "app-armeabi-v7a.apk", "browser_download_url": "https://github.com/o/r/releases/download/v1/app-armeabi-v7a.apk"},',
        '  {"name": "evil.apk", "browser_download_url": "https://example.com/evil.apk"}]}]',
        'e = c.entry_for(src, rels, fetch=lambda u: b"APK" + u.encode(), read=lambda p: ("a.b.c", "1.2", 12, 21))',
        'bad = None',
        'try: c.entry_for(src, rels, fetch=lambda u: b"APK", read=lambda p: ("other.app", "1", 1, 21))',
        'except ValueError as x: bad = str(x)',
        'print(json.dumps({"e": e, "bad": bad}))'].join('\n')], {cwd: root, encoding: 'utf8'});
      var r = JSON.parse(out);
      assert.strictEqual(r.e.tag, 'v1', 'a pre-release is skipped');
      assert.ok(/armeabi-v7a\.apk$/.test(r.e.url), 'the preferred build');
      assert.ok(r.e.url.indexOf('https://github.com/o/r/releases/download/') === 0, 'only its own project');
      assert.strictEqual(r.e.sha256, require('crypto').createHash('sha256').update('APK' + r.e.url).digest('hex'), 'the SHA-256 of that file');
      assert.ok(/is other\.app, not a\.b\.c/.test(r.bad), 'another app under that name is refused');
      var cat = JSON.parse(fs.readFileSync(path.join(root, 'android', 'catalog.json'), 'utf8'));
      assert.ok(Array.isArray(cat.apps));
      cat.apps.forEach(function (a) { assert.ok(/^[0-9a-f]{64}$/.test(a.sha256) && a.url.indexOf('https://github.com/' + a.repo + '/releases/download/') === 0, a.id); });
      var java = fs.readFileSync(path.join(root, 'android', 'app', 'src', 'io', 'freemytv', 'WebHome.java'), 'utf8');
      assert.ok(/if \(!got\.equals\(want\)\) \{ f\.delete\(\); throw new IOException\("SHA-256 does not match"\); \}/.test(java), 'the download must match the pinned SHA-256');
      assert.ok(/url\.startsWith\("https:\/\/github\.com\/" \+ repo \+ "\/releases\/download\/"\)/.test(java), 'the TV checks each entry too');
      var home = fs.readFileSync(path.join(root, 'home', 'home.js'), 'utf8');
      assert.ok(/if \(id === 'freetv\.store' && TV\.name === 'android'\) \{ openInfo\('astore'\); return; \}/.test(home), 'Android opens its own Store');
      assert.ok(/if \(id === 'freetv\.store'\) \{ openCommunity\(true\); return; \}/.test(home), 'LG and Samsung keep theirs');
      assert.ok(/document\.addEventListener\('freetvhost', function \(e\) \{\n    if \(TV\.name !== 'android'\) return;/.test(home), 'an app installed or removed on Android TV reloads the list (Android only)');
      assert.ok(/ACTION_PACKAGE_ADDED/.test(java) && /FreeTVHostEvent\('apps'\)/.test(java), 'the app watches installs and tells the page');
      assert.ok(/PLAY = "com\.android\.vending"/.test(java) && /openPlay\(\)/.test(java), 'Google Play is listed and opened even where the launcher hides it');
    });
  })
  .then(function () {
    console.log('two listings for one app id');
    return ok('the Cobalt YouTube is listed beside the catalogue one, under its own name, and installs with the real id', async function () {
      var cat = {packages: [{id: 'youtube.leanback.v4', title: 'old', manifest: {version: '0.5.3'}}]};
      var s = new Store({});
      var cobalt = {id: 'youtube.leanback.v4', title: 'Cobalt', manifest: {id: 'youtube.leanback.v4', version: '2.0.1', rootRequired: false, ipkUrl: 'https://github.com/RF1705/x/releases/download/v/y.ipk', ipkHash: {sha256: 'a'.repeat(64)}}};
      s.exec = async function (c, cmd) {
        if (/repo\.webosbrew\.org/.test(cmd)) return {code: 0, out: JSON.stringify(cat), err: ''};
        if (/RF1705/.test(cmd)) return {code: 0, out: JSON.stringify({packages: [cobalt, {id: 'youtube.leanback.v4.beta', title: 'beta', manifest: {}}]}), err: ''};
        return {code: 22, out: '', err: ''};
      };
      var apps = await s.catalogue(null);
      var plain = apps.filter(function (a) { return a.id === 'youtube.leanback.v4'; }), alt = apps.filter(function (a) { return a.id === 'youtube.leanback.v4.cobalt'; });
      assert.strictEqual(plain.length, 1, 'the catalogue entry stays');
      assert.strictEqual(plain[0].title, 'old');
      assert.strictEqual(alt.length, 1, 'the Cobalt one is listed too');
      assert.strictEqual(alt[0].realId, 'youtube.leanback.v4');
      assert.ok(!apps.some(function (a) { return a.id === 'youtube.leanback.v4.beta'; }), 'only the listed id is taken');
      var js = fs.readFileSync(path.join(root, 'store-service', 'store.js'), 'utf8');
      assert.ok(/JSON\.stringify\(\{id: realId, ipkUrl: file/.test(js), 'the TV installs it under its real id');
    });
  })
  .then(function () {
    console.log('the screen guard');
    return ok('LG\'s screensaver is sent away only while a video moved in the last 75 seconds, and the guard never prompts or keeps a key', function () {
      var g = require(path.join(root, 'store-service', 'screenguard.js')), now = Date.parse('2026-11-11T22:57:30Z');
      assert.strictEqual(g.playing('2026-11-11T22:57:20.078Z [video] ev {"currentTime":{"currentTime":1}}\n', now), true, 'playing');
      assert.strictEqual(g.playing('2026-11-11T22:50:20.078Z [video] ev {"currentTime":{"currentTime":1}}\n', now), false, 'paused for minutes: LG\'s screensaver may come');
      assert.strictEqual(g.playing('2026-11-11T22:57:20.078Z [frame] 300 drawn\n', now), false, 'the menus are not a video');
      assert.ok(g.saverComing({processing: 'Request Screen Saver'}) && g.saverComing({state: 'Screen Saver'}) && !g.saverComing({state: 'Active'}));
      var r = g.parse(Buffer.concat([Buffer.from([0x81, 5]), Buffer.from('hello'), Buffer.from([0x81, 126, 0, 200]), Buffer.alloc(200, 97), Buffer.from([0x81, 9])]));
      assert.strictEqual(r.frames.length, 2);
      assert.strictEqual(r.frames[1].text.length, 200);
      assert.strictEqual(r.rest.length, 2, 'half a frame waits for the rest');
      var f = g.frame('{"a":1}');
      assert.strictEqual(f[1] & 0x80, 0x80, 'what the client sends is masked');
      var src = fs.readFileSync(path.join(root, 'store-service', 'screenguard.js'), 'utf8'), svc = fs.readFileSync(path.join(root, 'store-service', 'service.js'), 'utf8');
      assert.ok(/8 \* 3600000/.test(src) && /180000/.test(src), 'it ends by itself');
      assert.ok(/m\.id === 'register' && m\.type === 'error'\) \{[^}]*process\.exit\(0\)/.test(src), 'a refused key ends it: no prompt from the background');
      assert.ok(!/writeFile[^\n]*KEY|writeJson[^\n]*key/.test(src + svc.slice(svc.indexOf("'guardStart'"), svc.indexOf("'companionStart'"))), 'the key is written nowhere');
    });
  })
  .then(function () {
    console.log('Stremio Claude from our repository');
    return ok('the Store offers Stremio Claude from PharmaJava/webos releases, by that name, and no longer reads stremio-origin\'s feed', async function () {
      var rel = {assets: [
        {name: 'tv.stremioorigin.app_1.0.1_arm.ipk', size: 5379900, browser_download_url: 'https://github.com/PharmaJava/webos/releases/download/v1.0.1/tv.stremioorigin.app_1.0.1_arm.ipk'},
        {name: 'SHA256SUMS', browser_download_url: 'https://github.com/PharmaJava/webos/releases/download/v1.0.1/SHA256SUMS'}]};
      var s = new Store({}), asked = [];
      s.exec = async function (c, cmd) {
        asked.push(cmd);
        if (/api\.github\.com\/repos\/PharmaJava\/webos/.test(cmd)) return {code: 0, out: JSON.stringify(rel), err: ''};
        if (/PharmaJava\/webos\/releases\/download\/v1\.0\.1\/SHA256SUMS/.test(cmd)) return {code: 0, out: 'b'.repeat(64) + '  tv.stremioorigin.app_1.0.1_arm.ipk\n', err: ''};
        return {code: 22, out: '', err: ''};
      };
      var p = await s.githubPackage(null, 'PharmaJava/webos');
      assert.strictEqual(p.id, 'tv.stremioorigin.app');
      assert.strictEqual(p.title, 'Stremio Claude');
      assert.strictEqual(p.manifest.version, '1.0.1');
      var src = fs.readFileSync(path.join(root, 'store-service', 'store.js'), 'utf8') + fs.readFileSync(path.join(root, 'home', 'home.js'), 'utf8');
      assert.ok(!/stremio-origin\.github\.io/.test(src), 'stremio-origin\'s feed is not read');
      // its updates need no second yes, go with "Update all", and come by themselves once a day only while the home is on screen
      assert.ok(/flag: OWN_IDS\.indexOf\(dev\[i\]\.id\) >= 0 \? '' :/.test(src), 'no confirmation flag on our own app\'s update');
      assert.ok(/need === 'official-removed' \|\| OWN_IDS\.indexOf\(realId\) >= 0\) need = ''/.test(src), 'its update installs without the warning');
      assert.ok(/function ownUpdate\(\) \{\n\s*if \(TV\.name !== 'webos' \|\| document\.hidden/.test(src), 'never while another app is in front');
      assert.ok(/function autoUpdate\(\) \{\n\s*ownUpdate\(\);/.test(src), 'checked with the other updates');
    });
  })
  .then(function () {
    console.log('Stremio Claude when api.github.com cannot be read (older TVs)');
    return ok('the Store takes it from the project\'s Pages feed, only our id, only a package on that site, only with its SHA-256', async function () {
      function feed(pkgs) {
        var s = new Store({}), asked = [];
        s.exec = async function (c, cmd) {
          asked.push(cmd);
          if (/api\.github\.com/.test(cmd)) return {code: 60, out: '', err: 'curl: (60) SSL certificate problem'};
          if (/pharmajava\.github\.io\/webos\/apps\.json/.test(cmd)) return {code: 0, out: JSON.stringify({packages: pkgs}), err: ''};
          return {code: 22, out: '', err: ''};
        };
        s.asked = asked;
        return s;
      }
      function entry(over) {
        var m = {id: 'tv.stremioorigin.app', version: '1.6.3', rootRequired: false, ipkUrl: 'https://pharmajava.github.io/webos/tv.stremioorigin.app_1.6.3_arm.ipk', ipkHash: {sha256: 'c'.repeat(64)}};
        for (var k in over) m[k] = over[k];
        return {id: m.id, manifest: m};
      }
      var cache = require(path.join(root, 'store-service', 'store.js')).GH_CACHE, before = {};
      Object.keys(cache).forEach(function (k) { before[k] = cache[k]; });
      delete cache['PharmaJava/webos'];
      var s = feed([{id: 'other.app', manifest: {id: 'other.app', version: '9.9.9', ipkUrl: 'https://pharmajava.github.io/webos/o.ipk', ipkHash: {sha256: 'd'.repeat(64)}}}, entry({})]);
      var p = await s.githubPackage(null, 'PharmaJava/webos');
      assert.strictEqual(p.id, 'tv.stremioorigin.app');
      assert.strictEqual(p.title, 'Stremio Claude');
      assert.strictEqual(p.manifest.version, '1.6.3');
      assert.strictEqual(p.manifest.ipkHash.sha256, 'c'.repeat(64));
      assert.ok(p.own, 'still our own project');
      function fresh() { Object.keys(cache).forEach(function (k) { delete cache[k]; }); }
      async function refused(over, repo) {
        fresh();
        try { await feed([entry(over)]).githubPackage(null, repo || 'PharmaJava/webos'); } catch (e) { return true; }
        return false;
      }
      assert.ok(await refused({ipkUrl: 'https://evil.example.com/tv.stremioorigin.app_1.6.3_arm.ipk'}), 'a package on another site');
      assert.ok(await refused({ipkUrl: 'https://pharmajava.github.io/other/tv.stremioorigin.app_1.6.3_arm.ipk'}), 'a package on another project\'s site');
      assert.ok(await refused({ipkHash: {}}), 'no SHA-256');
      assert.ok(await refused({rootRequired: true}), 'root');
      assert.ok(await refused({id: 'other.app'}), 'an id that is not ours');
      assert.ok(!(await refused({})), 'the good one passes');
      assert.ok(await refused({}, 'someone/else'), 'a project without a Pages feed gets no fallback');
      fresh();
      Object.keys(before).forEach(function (k) { cache[k] = before[k]; });   // the next checks lean on what was cached before
    });
  })
  .then(function () {
    console.log('our Stremio over the catalogue\'s');
    return ok('Stremio Claude from PharmaJava/webos replaces the original Stremio Origin the webOS Homebrew catalogue lists under the same id; a repository the person added never replaces an entry', async function () {
      var sha = 'b'.repeat(64);
      function mk(github) {
        var s = new Store({});
        s.github = github || [];
        s.exec = async function (c, cmd) {
          if (/repo\.webosbrew\.org/.test(cmd)) return {code: 0, out: JSON.stringify({packages: [
            {id: 'tv.stremioorigin.app', title: 'Stremio Origin', manifest: {version: '1.0.0', sourceUrl: 'https://github.com/stremio-origin/webos'}},
            {id: 'com.other.app', title: 'Other', manifest: {version: '2.0.0'}}]}), err: ''};
          if (/api\.github\.com\/repos\/PharmaJava\/webos\/releases\/latest/.test(cmd)) return {code: 0, out: JSON.stringify({assets: [
            {name: 'tv.stremioorigin.app_1.0.6_arm.ipk', size: 5000000, browser_download_url: 'https://github.com/PharmaJava/webos/releases/download/v1.0.6/tv.stremioorigin.app_1.0.6_arm.ipk'},
            {name: 'SHA256SUMS', browser_download_url: 'https://github.com/PharmaJava/webos/releases/download/v1.0.6/SHA256SUMS'}]}), err: ''};
          if (/repos\/someone\/other\/releases/.test(cmd)) return {code: 0, out: JSON.stringify({assets: [
            {name: 'com.other.app_9.0.0_all.ipk', size: 1, browser_download_url: 'https://github.com/someone/other/releases/download/v9/com.other.app_9.0.0_all.ipk'},
            {name: 'SHA256SUMS', browser_download_url: 'https://github.com/someone/other/releases/download/v9/SHA256SUMS'}]}), err: ''};
          if (/PharmaJava\/webos\/releases\/download\/v1\.0\.6\/SHA256SUMS/.test(cmd)) return {code: 0, out: sha + '  tv.stremioorigin.app_1.0.6_arm.ipk\n', err: ''};
          if (/someone\/other\/releases\/download\/v9\/SHA256SUMS/.test(cmd)) return {code: 0, out: sha + '  com.other.app_9.0.0_all.ipk\n', err: ''};
          return {code: 22, out: '', err: ''};
        };
        return s;
      }
      var apps = await mk(['someone/other']).catalogue(null);
      var so = apps.filter(function (a) { return a.id === 'tv.stremioorigin.app'; });
      assert.strictEqual(so.length, 1, 'one entry');
      assert.strictEqual(so[0].title, 'Stremio Claude');
      assert.notStrictEqual(so[0].manifest.version, '1.0.0', 'our release, not the original\'s (the exact version may come from the ten-minute cache)');
      assert.ok(so[0].github && so[0].own, 'from our GitHub project');
      assert.strictEqual(so[0].manifest.sourceUrl, 'https://github.com/PharmaJava/webos', 'our repository, not stremio-origin');
      var other = apps.filter(function (a) { return a.id === 'com.other.app'; });
      assert.strictEqual(other.length, 1);
      assert.strictEqual(other[0].manifest.version, '2.0.0', 'a repository the person added does not replace the catalogue entry');
      var home = fs.readFileSync(path.join(root, 'home', 'home.js'), 'utf8');
      assert.ok(/var own = p\.own \|\| p\.repo === 'github\.com\/PharmaJava\/webos'/.test(home), 'the page keeps ours too');
      // our project not answering: the original is not offered in its place
      assert.ok(/OWN_IDS = \['tv\.stremioorigin\.app'\]/.test(fs.readFileSync(path.join(root, 'store-service', 'store.js'), 'utf8')));
      assert.ok(/OWN_IDS\.indexOf\(p\.id\) < 0/.test(home), 'the page drops the catalogue\'s entry for our id');
      var css = fs.readFileSync(path.join(root, 'home', 'home.css'), 'utf8');
      assert.ok(/#community \.box\.detail \{[^}]*max-height: 980px; overflow: hidden;/.test(css) && /function commDetailScroll\(\)/.test(home), 'a long app page stays on the screen and follows the focus');
    });
  })
  .then(function () {
    console.log('a release without a webOS package');
    return ok('the newest release with an .ipk is taken when the newest one has none (PharmaJava/webos publishes Android TV APKs too)', async function () {
      var sha = 'c'.repeat(64), s = new Store({});
      s.exec = async function (c, cmd) {
        if (/repos\/acme\/tvapp\/releases\?per_page/.test(cmd)) return {code: 0, out: JSON.stringify([
          {tag_name: 'android-tv-v2.0.0', assets: [{name: 'App-AndroidTV-2.0.0.apk', browser_download_url: 'https://github.com/acme/tvapp/releases/download/android-tv-v2.0.0/App-AndroidTV-2.0.0.apk'}]},
          {tag_name: 'v1.9.0', prerelease: true, assets: [{name: 'com.acme.tvapp_1.9.0_arm.ipk', browser_download_url: 'https://github.com/acme/tvapp/releases/download/v1.9.0/com.acme.tvapp_1.9.0_arm.ipk'}]},
          {tag_name: 'v1.8.0', assets: [{name: 'com.acme.tvapp_1.8.0_arm.ipk', size: 1, browser_download_url: 'https://github.com/acme/tvapp/releases/download/v1.8.0/com.acme.tvapp_1.8.0_arm.ipk'},
            {name: 'SHA256SUMS', browser_download_url: 'https://github.com/acme/tvapp/releases/download/v1.8.0/SHA256SUMS'}]}]), err: ''};
        if (/v1\.8\.0\/SHA256SUMS/.test(cmd)) return {code: 0, out: sha + '  com.acme.tvapp_1.8.0_arm.ipk\n', err: ''};
        return {code: 22, out: '', err: ''};
      };
      var p = await s.githubPackage(null, 'acme/tvapp');
      assert.strictEqual(p.manifest.version, '1.8.0', 'the Android release and the pre-release are skipped');
      assert.strictEqual(p.manifest.ipkHash.sha256, sha);
    });
  })
  .then(function () {
    console.log('companion');
    var comp = fs.readFileSync(path.join(root, 'store-service', 'companion.js'), 'utf8');
    return ok('the companion server only takes its own fields, only with the token, and the inbox only from the TV itself', function () {
      assert.ok(/FIELDS = \{name: 24, note: 140, news: 300, city: 60, tmdb: 400, trakt: 100, watchmode: 100\}/.test(comp), 'its fields, with a length each');
      assert.ok(/d\.f === 'news' && !\/\^https:\\\/\\\//.test(comp), 'the news address must be https');
      assert.ok(/p === '\/inbox' && local/.test(comp) && /p === '\/bye' && local/.test(comp), 'the inbox and bye answer only 127.0.0.1');
      assert.ok(/if \(!ok\(req, query\)\) \{ res\.writeHead\(403\)/.test(comp), 'every other path needs the token');
      assert.ok(/idleMs/.test(comp) && /process\.exit\(0\)/.test(comp), 'it ends by itself');
    });
  })
  .then(function () {
    var QRsrc = fs.readFileSync(path.join(root, 'home', 'qr.js'), 'utf8'), win = {};
    new Function('window', QRsrc)(win);
    return ok('the QR maker builds a square for an address and refuses what does not fit', function () {
      var m = win.QR.make('http://192.168.1.140:8089/?t=0123456789ab');
      assert.ok(m && m.length === m[0].length && m.length >= 25, 'a square matrix');
      assert.strictEqual(win.QR.make(new Array(200).join('x')), null);
    });
  })
  .then(function () {
    console.log('the pointer and the screensaver');
    var css = fs.readFileSync(path.join(root, 'home', 'home.css'), 'utf8');
    return ok('the closed drawer does not take the pointer from the shelf (the Magic Remote could not reach the apps)', function () {
      assert.ok(/^#drawer \{ pointer-events: none; \}/m.test(css), 'a full-screen layer left under the shelf, clear but still there, takes the pointer');
      assert.ok(/^\.drawer-open #drawer \{ pointer-events: auto; \}/m.test(css), 'and it takes it back when it is open');
    });
  })
  .then(function () {
    var css = fs.readFileSync(path.join(root, 'home', 'home.css'), 'utf8');
    return ok('the screensaver is solid in every theme: never transparent, never a fade over the home', function () {
      assert.ok(/^#saver \{[^}]*background: #000;[^}]*opacity: 1;[^}]*transition: none;/m.test(css), 'opaque and instant');
      assert.ok(!/#saver\.dim/.test(css), 'night dimming is a layer inside it (.dimmer), not its opacity');
    });
  })
  .then(function () {
    var home = fs.readFileSync(path.join(root, 'home', 'home.js'), 'utf8');
    return ok('a pointer that did not move cannot move the focus (a scrolling list would run away under it)', function () {
      assert.ok(/pointerRecord/.test(home) && /pointer\.real = moved/.test(home) && /if \(!pointer\.real\) return false;/.test(home));
    });
  })
  .then(function () {
    console.log('FreeTV updating itself');
    var update = require(path.join(root, 'store-service', 'update.js'));
    var base = 'https://github.com/PharmaJava/FreeTV/releases/download/v9.9.0/';
    function release(extra) {
      var r = {tag_name: 'v9.9.0', draft: false, prerelease: false, body: 'Notes', published_at: '2026-11-03T10:00:00Z', assets: [
        {name: 'FreeTV-webos-9.9.0.ipk', browser_download_url: base + 'FreeTV-webos-9.9.0.ipk', size: 1700000},
        {name: 'SHA256SUMS', browser_download_url: base + 'SHA256SUMS', size: 90}]};
      for (var k in extra) r[k] = extra[k];
      return r;
    }
    return ok('a release is read, and only what comes from the repository itself', function () {
      var d = update.describe(release(), 'PharmaJava/FreeTV');
      assert.strictEqual(d.version, '9.9.0');
      assert.strictEqual(d.ipkName, 'FreeTV-webos-9.9.0.ipk');
      assert.strictEqual(update.describe(release({prerelease: true}), 'PharmaJava/FreeTV'), null);
      assert.strictEqual(update.describe(release({draft: true}), 'PharmaJava/FreeTV'), null);
      assert.strictEqual(update.describe(release({tag_name: 'nightly'}), 'PharmaJava/FreeTV'), null);
      assert.strictEqual(update.describe(release({assets: release().assets.slice(0, 1)}), 'PharmaJava/FreeTV'), null, 'no SHA256SUMS: not offered');
      assert.strictEqual(update.describe(release(), 'someone/else'), null, 'assets of another repository');
      var evil = release();
      evil.assets[0].browser_download_url = 'https://evil.example/FreeTV-webos-9.9.0.ipk';
      assert.strictEqual(update.describe(evil, 'PharmaJava/FreeTV'), null);
    });
  })
  .then(function () {
    var update = require(path.join(root, 'store-service', 'update.js'));
    return ok('when GitHub\'s API says no (its hourly limit), the tag from the release page gives the same package and sums', function () {
      var t = update.fromTag('v9.9.0', 'PharmaJava/FreeTV');
      assert.strictEqual(t.version, '9.9.0');
      assert.strictEqual(t.ipkUrl, 'https://github.com/PharmaJava/FreeTV/releases/download/v9.9.0/FreeTV-webos-9.9.0.ipk');
      assert.strictEqual(t.sumsUrl, 'https://github.com/PharmaJava/FreeTV/releases/download/v9.9.0/SHA256SUMS');
      assert.strictEqual(update.fromTag('nightly', 'PharmaJava/FreeTV'), null);
      assert.strictEqual(update.fromTag('v1.0/../x', 'PharmaJava/FreeTV'), null);
    });
  })
  .then(function () {
    var update = require(path.join(root, 'store-service', 'update.js'));
    return ok('versions: 2.10 is newer than 2.9, equal is not newer', function () {
      assert.ok(update.isNewer('2.10.0', '2.9.5'));
      assert.ok(update.isNewer('2.2.1', '2.2'));
      assert.ok(!update.isNewer('2.2.0', '2.2'));
      assert.ok(!update.isNewer('2.1.9', '2.2.0'));
    });
  })
  .then(function () {
    function selfFake(sumsText, hashOut) {
      var s = new Store({}), ran = [];
      s.connect = function () { return Promise.resolve({end: function () {}}); };
      s.freeMb = function () { return Promise.resolve(250); };
      s.exec = function (conn, cmd) {
        ran.push(cmd);
        if (/curl(\.sh)?\S* .*65536/.test(cmd)) return Promise.resolve({code: 0, out: sumsText, err: ''});
        if (/^sha256sum/.test(cmd)) return Promise.resolve({code: 0, out: hashOut + '  /media/developer/temp/freetv-self-update.ipk\n', err: ''});
        return Promise.resolve({code: 0, out: '', err: ''});
      };
      s.ran = ran;
      return s;
    }
    var info = {version: '9.9.0', ipkName: 'FreeTV-webos-9.9.0.ipk', size: 1700000,
      ipkUrl: 'https://github.com/PharmaJava/FreeTV/releases/download/v9.9.0/FreeTV-webos-9.9.0.ipk', sumsUrl: 'https://github.com/PharmaJava/FreeTV/releases/download/v9.9.0/SHA256SUMS'};
    var good = new Array(65).join('b');
    return ok('a package whose hash does not match is deleted, not installed', function () {
      var s = selfFake(good + '  FreeTV-webos-9.9.0.ipk\n', new Array(65).join('c'));
      return s.selfUpdate(info).then(function () {
        assert.strictEqual(s.job.phase, 'failed');
        assert.ok(/NO coincide/.test(s.job.message));
        assert.ok(!s.ran.some(function (c) { return /dev\/install/.test(c); }), 'nothing was installed');
        assert.ok(s.ran.some(function (c) { return /rm -f/.test(c); }), 'the package was removed');
      });
    }).then(function () {
      return ok('a release without its hash line is not installed', function () {
        var s = selfFake('', good);
        return s.selfUpdate(info).then(function () {
          assert.strictEqual(s.job.phase, 'failed');
          assert.ok(!s.ran.some(function (c) { return /dev\/install/.test(c); }));
        });
      });
    }).then(function () {
      return ok('a checked package is installed apart from the service, and FreeTV is opened again', function () {
        var s = selfFake(good + '  FreeTV-webos-9.9.0.ipk\n', good);
        return s.selfUpdate(info).then(function () {
          assert.strictEqual(s.job.phase, 'done');
          var script = s.ran.filter(function (c) { return /base64 -d/.test(c); })[0] || '', run = s.ran.filter(function (c) { return /^nohup \/bin\/sh /.test(c); })[0] || '';
          var text = Buffer.from((/echo (\S+) \|/.exec(script) || [])[1] || '', 'base64').toString();
          assert.ok(/dev\/install/.test(text) && /applicationManager\/launch/.test(text) && /com\.gathin\.tvhome/.test(text), 'installs, then opens FreeTV');
          assert.ok(/ &$/.test(run) && /< \/dev\/null/.test(run), 'runs apart from the session');
          assert.strictEqual(s.busy, false);
        });
      });
    });
  })
  .then(function () {
    return ok('a bad address is refused before anything is downloaded', function () {
      var s = new Store({});
      s.connect = function () { throw new Error('should not connect'); };
      return s.selfUpdate({version: '9', ipkName: 'x.ipk', ipkUrl: 'http://x/y; rm -rf /', sumsUrl: 'https://a/b'}).then(function () {
        assert.strictEqual(s.job.phase, 'failed');
      });
    });
  })
  .then(function () {
    console.log('Stremio in Continue watching');
    var z = require(path.join(root, 'store-service', 'stremio.js')), os = require('os');
    var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'freetv-stremio-')), sent = [];
    var lib = [
      {_id: 'tt1', name: 'Film A', type: 'movie', poster: 'https://img/a.jpg', state: {timeOffset: 600000, duration: 6000000, lastWatched: '2026-11-10T20:00:00Z'}, _mtime: '2026-11-10T20:00:00Z'},
      {_id: 'tt2', name: 'Show B', type: 'series', poster: 'https://img/b.jpg', state: {timeOffset: 900000, duration: 2400000, lastWatched: '2026-11-10T21:00:00Z', video_id: 'tt2:2:5'}, _mtime: '2026-11-10T21:00:00Z'},
      {_id: 'tt3', name: 'Saved only', type: 'movie', state: {timeOffset: 0}, _mtime: '2026-11-10T22:00:00Z'},
      {_id: 'tt4', name: 'Finished', type: 'movie', state: {timeOffset: 5900000, duration: 6000000, lastWatched: '2026-11-10T19:00:00Z'}},
      {_id: 'tt5', name: 'Removed', type: 'movie', removed: true, state: {timeOffset: 1000, duration: 9000, lastWatched: '2026-11-10T23:00:00Z'}},
      {_id: 'tt6', name: 'Channel', type: 'tv', state: {timeOffset: 1000, duration: 9000, lastWatched: '2026-11-10T23:00:00Z'}},
      {_id: 'tt7', name: 'Bad poster', type: 'movie', poster: 'javascript:alert(1)', state: {timeOffset: 1000, duration: 9000, lastWatched: '2026-11-09T10:00:00Z'}}];
    z.setPost(function (method, body, done) {
      sent.push([method, body]);
      if (method === 'login') {
        if (body.password === 'good') done(null, {result: {authKey: 'KEY123', user: {}}}); else done(null, {error: {message: 'Wrong passphrase', code: 2}});
      } else if (body.authKey === 'KEY123') done(null, {result: lib}); else done(null, {error: {message: 'Session does not exist', code: 1}});
    });
    return ok('the Stremio library is read as the Continue watching list: started, not finished, newest first, with an episode and a percentage', function () {
      var items = z.pick(lib);
      assert.deepStrictEqual(items.map(function (x) { return x.id; }), ['tt2', 'tt1', 'tt7'], 'only what was started and not finished, newest first');
      assert.strictEqual(items[0].ep, 'T2 · E5');
      assert.strictEqual(items[0].pct, 38);
      assert.strictEqual(items[0].left, 25, 'minutes left: (2400000 - 900000) ms');
      assert.strictEqual(items[2].poster, '', 'a poster that is not https is dropped');
      assert.strictEqual(z.pick([{_id: 'tt9', name: 'Watched without adding', type: 'movie', temp: true, removed: true, state: {timeOffset: 1000, duration: 9000, lastWatched: '2026-11-10T20:00:00Z'}}]).length, 1, 'a temp title (watched, not in the library) is in Continue watching, as in Stremio');
    }).then(function () {
      return ok('signing in keeps only the session key (mode 640), never the password, and a wrong password keeps nothing', function () {
        return new Promise(function (resolve) {
          z.login(dir, 'a@b.co', 'bad', function (err) {
            assert.ok(err && /Wrong passphrase/.test(err.message) && !z.loggedIn(dir), 'refused');
            z.login(dir, 'a@b.co', 'good', function (err2) {
              assert.ok(!err2 && z.loggedIn(dir));
              var f = path.join(dir, 'stremio.json'), text = fs.readFileSync(f, 'utf8');
              assert.ok(text.indexOf('KEY123') > 0 && text.indexOf('good') < 0 && text.indexOf('a@b.co') < 0, 'the key only');
              if (process.platform !== 'win32') assert.strictEqual((fs.statSync(f).mode & 0o777).toString(8), '640');   // NTFS keeps no Unix modes
              resolve();
            });
          });
        });
      });
    }).then(function () {
      return ok('an expired session is forgotten and said so; the email and password are checked before anything is sent', function () {
        return new Promise(function (resolve) {
          z.list(dir, function (err, r) {
            assert.ok(!err && r.items.length === 3 && !r.expired);
            fs.writeFileSync(path.join(dir, 'stremio.json'), JSON.stringify({authKey: 'OLD'}));
            z.list(dir, function (err2, r2) {
              assert.ok(!err2 && r2.expired && !z.loggedIn(dir), 'expired: forgotten');
              var before = sent.length;
              z.login(dir, 'not an email', 'x', function (e1) {
                z.login(dir, 'a@b.co', '', function (e2) {
                  assert.ok(e1 && e2 && sent.length === before, 'nothing sent');
                  resolve();
                });
              });
            });
          });
        });
      });
    }).then(function () {
      return ok('the page keeps no password and Continue watching merges Stremio with what was opened', function () {
        var js = fs.readFileSync(path.join(root, 'home', 'home.js'), 'utf8');
        assert.ok(/svcCall\('stremioLogin', \{email: email, password: password\}/.test(js) && /password = '';/.test(js), 'the password goes to the service and is dropped');
        assert.ok(!/localStorage\.setItem\([^)]*password/i.test(js) && !/Prefs\.set\('[^']*',\s*password/.test(js), 'it is never stored by the page');
        assert.ok(/local: 'stremio'/.test(js) && /p\.local === 'stremio'/.test(js), 'a card for each title, opening Stremio');
      });
    });
  })
  .then(function () {
    console.log('the first paint');
    return ok('the page sets its background before the styles load, and the text does not wait for the font', function () {
      var page = fs.readFileSync(path.join(root, 'home', 'index.html'), 'utf8'), css = fs.readFileSync(path.join(root, 'home', 'home.css'), 'utf8');
      assert.ok(page.indexOf('fmtv.boot') > 0 && page.indexOf('fmtv.boot') < page.indexOf('rel="stylesheet"'), 'the boot script comes first');
      assert.ok(/html\.boot-night[^{]*\{[^}]*background/.test(css), 'a night background for it');
      assert.ok(/font-display:\s*swap/.test(css), 'font-display: swap');
    });
  })
  .then(function () {
    return ok('the home is drawn from the saved list of apps, and again only when the TV answers something else', function () {
      var js = fs.readFileSync(path.join(root, 'home', 'home.js'), 'utf8');
      assert.ok(/function appsFromCache\(\)/.test(js) && /if \(drawnFromCache\) \{ renderAll\(\)/.test(js), 'drawn from the cache at the start');
      assert.ok(/if \(changed \|\| !drawnFromCache\) renderAll\(\)/.test(js), 'drawn again only on a change');
      assert.ok(!/loadApps\(function \(\) \{ renderShelf\(\); renderDrawer\(\); updateFocus\(\); Data\.refresh\(\)/.test(js), 'coming back does not rebuild the shelf every time');
    });
  })
  .then(function () {
    return ok('the RAM chip can be clicked: nothing hidden lies over it', function () {
      var css = fs.readFileSync(path.join(root, 'home', 'home.css'), 'utf8'), js = fs.readFileSync(path.join(root, 'home', 'home.js'), 'utf8');
      assert.ok(/\.round \.tip \{[^}]*pointer-events:\s*none/.test(css), 'the round buttons\' hidden names let the pointer through');
      assert.ok(/box\.onclick = function \(\) \{[^}]*openInfo\('memory'\)/.test(js), 'a click opens Memory');
      assert.ok(/st\.top >= TABS && st\.top < TABS \+ 3 && memShown\(\)/.test(js), 'down from the round buttons reaches it');
    });
  })
  .then(function () {
    console.log('root (Homebrew Channel)');
    return ok('with root the store runs its commands through Homebrew Channel, and without root nothing changes', async function () {
      var Root = require(path.join(root, 'store-service', 'root.js')).Root, asked = [];
      function svc(rooted) {
        return {
          call: function (uri, p, cb) { asked.push(uri); cb({payload: {returnValue: true, root: rooted}}); },
          subscribe: function (uri, p) {
            asked.push(uri + ' ' + p.command);
            var h = {};
            setTimeout(function () {
              h.response({payload: {returnValue: true, event: 'stdoutData', stdoutString: 'hello\n'}});
              h.response({payload: {returnValue: true, event: 'close', closeCode: 0}});
            }, 1);
            return {on: function (k, f) { h[k] = f; }, cancel: function () {}};
          }
        };
      }
      var r = new Root(svc(true));
      await new Promise(function (done) { r.config(done); });
      assert.ok(r.on(), 'root seen');
      var s = new Store({root: r}), conn = await s.connect();
      assert.ok(conn.root, 'a root session, no SSH');
      var out = await s.exec(conn, 'echo hello');
      assert.strictEqual(out.code, 0);
      assert.strictEqual(out.out, 'hello\n');
      assert.ok(asked.some(function (u) { return /hbchannel\.service\/spawn echo hello/.test(u); }), 'through spawn');
      var plain = new Root(svc(false));
      await new Promise(function (done) { plain.config(done); });
      assert.ok(!plain.on(), 'no root: off');
      var js = fs.readFileSync(path.join(root, 'home', 'home.js'), 'utf8');
      var sh = fs.readFileSync(path.join(root, 'store-service', 'root', 'freetv-home.sh'), 'utf8');
      var svcjs = fs.readFileSync(path.join(root, 'store-service', 'service.js'), 'utf8');
      sh += fs.readFileSync(path.join(root, 'store-service', 'root', 'freetv-keys.sh'), 'utf8');
      assert.ok(/"reason":"hotKey"/.test(sh), 'remote buttons: only launches made by their button are changed');
      assert.ok(/if \(rootOn\(\)\) cats\.push\(\{id: 'root'/.test(js), 'the Root section only with root');
      assert.ok(/com\.local\.nativehome \] && exit 0/.test(sh), 'the watcher steps aside for the Home helper');
      assert.ok(!/p(grep|kill) -f "[^"[]*"/.test(svcjs + sh), 'pgrep/pkill patterns cannot match their own shell');
    });
  })
  .then(function () {
    console.log('older TVs and today\'s certificates');
    return ok('every download of the Store goes through curl.sh, which tries Mozilla\'s list when the TV\'s own certificates cannot check a site', function () {
      var js = fs.readFileSync(path.join(root, 'store-service', 'store.js'), 'utf8');
      var calls = js.split('\n').filter(function (l) { return /curl -|curl'/.test(l) && !/^\s*(\*|\/\/)/.test(l) && !/echo curl/.test(l); });
      assert.deepStrictEqual(calls, [], 'a plain curl in store.js: ' + calls.join(' | '));
      var sh = fs.readFileSync(path.join(root, 'store-service', 'curl.sh'), 'utf8');
      assert.ok(/case "\$c" in\n\s+35\|51\|53\|54\|58\|59\|60\|66\|77\|80\|82\|83\|90\|91\)/.test(sh), 'retries only on certificate and TLS errors');
      assert.ok(/exec curl --cacert "\$D\/cacert\.pem" "\$@"/.test(sh), 'the second try uses FreeTV\'s list and the same arguments');
      var pem = fs.readFileSync(path.join(root, 'store-service', 'cacert.pem'), 'utf8');
      var n = (pem.match(/-----BEGIN CERTIFICATE-----/g) || []).length;
      assert.ok(n >= 100, 'cacert.pem holds Mozilla\'s list (' + n + ')');
      var made = /, (\d{4}-\d\d-\d\d), /.exec(pem);
      assert.ok(made && Date.now() - Date.parse(made[1]) < 400 * 86400000, 'cacert.pem is less than a year old: run node tools/make_cacert.js');
      var helper = fs.readFileSync(path.join(root, 'tools', 'patch_helper.py'), 'utf8');
      assert.ok(/store-service/.test(helper), 'the whole store-service folder goes in FreeTV\'s package');
    });
  })
  .then(function () {
    return ok('when nobody answers on 127.0.0.1:9922 the Store says why in plain words, and Homebrew Channel without root is told apart', async function () {
      var Root = require(path.join(root, 'store-service', 'root.js')).Root;
      var lost = new Root({call: function (u, p, cb) { cb({payload: {returnValue: true, root: false}}); }});
      await new Promise(function (done) { lost.config(done); });
      assert.ok(!lost.on() && lost.lost(), 'installed, no root: lost');
      var none = new Root({call: function (u, p, cb) { cb({payload: {returnValue: false, errorText: 'Unknown service'}}); }});
      await new Promise(function (done) { none.config(done); });
      assert.ok(!none.on() && !none.lost(), 'not installed: neither');
      var pem = require('crypto').generateKeyPairSync('rsa', {modulusLength: 1024, publicKeyEncoding: {type: 'pkcs1', format: 'pem'}, privateKeyEncoding: {type: 'pkcs1', format: 'pem'}}).privateKey;
      var s = new Store({host: '127.0.0.1', port: 1, key: pem, noShell: function () { return 'reinicia la tele'; }});
      var e = await s.connect().then(function () { return null; }, function (x) { return x; });
      assert.ok(e && /reinicia la tele/.test(e.message), 'the plain message, not ECONNREFUSED: ' + (e && e.message));
    });
  })
  .then(function () {
    console.log('BusyBox old and new');
    return ok('`timeout` works with BusyBox before 1.36 (`-t SECONDS`) and from 1.36 (`SECONDS`): the Store picks it on the TV', function () {
      if (process.platform === 'win32') return;
      var js = fs.readFileSync(path.join(root, 'store-service', 'store.js'), 'utf8') + fs.readFileSync(path.join(root, 'store-service', 'service.js'), 'utf8') +
        fs.readFileSync(path.join(root, 'tools', 'root_install.sh'), 'utf8');
      assert.ok(!/timeout -t \d\d/.test(js), 'no fixed `timeout -t N` left');
      var pick = /var TMO = '(.*)';/.exec(fs.readFileSync(path.join(root, 'store-service', 'store.js'), 'utf8'))[1];
      var cp = require('child_process'), os = require('os');
      [['old', 'case "$1" in -t) shift; shift; exec "$@";; *) echo "timeout: can\'t execute \'$1\'" >&2; exit 127;; esac', 'timeout -t'],
       ['new', 'case "$1" in -t) echo "timeout: invalid option -- \'t\'" >&2; exit 1;; *) shift; exec "$@";; esac', 'timeout']].forEach(function (c) {
        var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'freetv-bb-'));
        fs.writeFileSync(path.join(dir, 'timeout'), '#!/bin/sh\n' + c[1] + '\n', {mode: 0o755});
        var out = cp.execFileSync('/bin/sh', ['-c', 'echo "' + pick.trim().replace(/"/g, '\\"') + '"; ' + pick + ' 5 echo ran'],
          {env: {PATH: dir + ':/usr/bin:/bin'}}).toString().trim().split('\n');
        fs.rmSync(dir, {recursive: true, force: true});
        assert.strictEqual(out[out.length - 1], 'ran', c[0] + ' BusyBox runs the command');
      });
    });
  })
  .then(function () {
    console.log('2.22: the picks, the city and the prices set up on the TV');
    var vm = require('vm');
    /** home/data.js with a made-up internet: `net(url)` → [status, body]. */
    function data(config, prefs, net) {
      var kept = {'fmtv.prefs': JSON.stringify(prefs || {})}, asked = [];
      var storage = {getItem: function (k) { return k in kept ? kept[k] : null; }, setItem: function (k, v) { kept[k] = String(v); }, removeItem: function (k) { delete kept[k]; }};
      function X() {}
      X.prototype = {open: function (m, u) { this.u = u; }, setRequestHeader: function () {}, send: function () {
        asked.push(this.u);
        var r = net(this.u);
        if (!r) { this.onerror(); return; }
        this.readyState = 4; this.status = r[0]; this.responseText = JSON.stringify(r[1]); this.onreadystatechange();
      }};
      var win = {CONFIG: config, localStorage: storage, addEventListener: function () {}};
      var ctx = {window: win, CONFIG: config, localStorage: storage, navigator: {language: 'es-ES', userAgent: ''}, XMLHttpRequest: X, console: console, Intl: Intl,
        setTimeout: function () { return 1; }, clearTimeout: function () {}, setInterval: function () {}, clearInterval: function () {}, document: {addEventListener: function () {}, hidden: false},
        TV: {name: 'webos', zone: function () { return 'Europe/Madrid'; }, takesTitle: function () { return false; }}};
      vm.createContext(ctx);
      ['strings.js', 'coins.js', 'zones.js', 'data.js', 'sha256.js', 'trakt.js'].forEach(function (f) { vm.runInContext(fs.readFileSync(path.join(root, 'home', f), 'utf8'), ctx, {filename: f}); });
      vm.runInContext('window.D = Data; window.P = Prefs;', ctx);
      return {D: win.D, P: win.P, asked: asked, kept: kept};
    }
    var none = function () { return null; };
    return ok('a photo of one\'s own stays as the background, and a shelf saved with repeats comes back once', function () {
      var t = data({}, {wallpaper: 'url', shelf: ['a', 'b', 'a', 7]}, none);
      assert.strictEqual(t.P.wallpaper(), 'url');
      assert.deepStrictEqual(Array.from(t.P.shelf()), ['a', 'b']);
    }).then(function () {
      return ok('the city typed on the TV wins, is looked up by name, and the weather is asked for there (over http when an old TV cannot do https)', function () {
        var t = data({}, {}, function (u) {
          return /^http:.*geocoding/.test(u) ? [200, {results: [{name: 'Sevilla', latitude: 37.3891, longitude: -5.9845, admin1: 'Andalucía', country: 'España'}]}] : null;
        }), found = null;
        t.D.findCity('Sevilla', function (e, l) { found = l; });
        assert.strictEqual(found[0].label, 'Sevilla, Andalucía, España');
        t.D.setPlace(found[0]);
        assert.strictEqual(t.D.city, 'Sevilla');
        assert.ok(t.asked.some(function (u) { return /^http:\/\/api\.open-meteo\.com.*latitude=37\.3891&longitude=-5\.9845/.test(u); }), 'its weather');
        assert.strictEqual(data({}, JSON.parse(t.kept['fmtv.prefs']), none).D.city, 'Sevilla', 'kept');
      });
    }).then(function () {
      return ok('without a TMDB key nobody is asked for picks until the person switches them on; a key typed on the TV wins over the file\'s', function () {
        var t = data({}, {}, none);
        t.D.setApps([{id: 'netflix', title: 'Netflix'}]);
        t.D.refresh();
        assert.ok(!t.asked.some(function (u) { return /tmdb|tvmaze/.test(u); }), 'neither TMDB nor TVmaze');
        assert.strictEqual(t.D.hasKey(), false);
        t.P.set('keylessPicks', true);
        t.D.keyChanged();
        assert.ok(t.asked.some(function (u) { return /tvmaze/.test(u); }), 'TVmaze, once switched on');
        assert.ok(!t.asked.some(function (u) { return /themoviedb|tmdb\.org/.test(u); }));
        assert.strictEqual(data({tmdbKey: 'file'}, {tmdbKey: 'typed'}, none).P.tmdbKey(), 'typed');
        assert.strictEqual(data({tmdbKey: 'file'}, {}, none).P.tmdbKey(), 'file');
      });
    }).then(function () {
      return ok('a currency Binance has no pairs in is converted from dollars, and a second refusal ends in dollars', function () {
        var now = Date.now();
        function net(fx) {
          return function (u) {
            if (!/ticker/.test(u)) return null;
            var s = JSON.parse(decodeURIComponent(/symbols=([^&]+)/.exec(u)[1]));
            if (s.some(function (x) { return /MXN$/.test(x) && x !== 'USDTMXN'; }) || (!fx && s.indexOf('USDTMXN') >= 0)) return [400, {}];
            return [200, s.map(function (x) { return x === 'USDTMXN' ? {symbol: x, lastPrice: '20', openPrice: '10', closeTime: now} : {symbol: x, lastPrice: '100', openPrice: '50', closeTime: now}; })];
          };
        }
        var c = data({currency: 'MXN', showCrypto: true}, {}, net(true));
        c.D.refresh();
        assert.strictEqual(c.D.currency, 'MXN');
        assert.strictEqual(c.D.prices[0], 2000, 'a coin in pesos');
        assert.strictEqual(c.D.prices[3], 20, 'the dollar');
        var d = data({currency: 'MXN', showCrypto: true}, {}, net(false));
        d.D.refresh();
        assert.strictEqual(d.D.currency, 'USD');
        assert.strictEqual(d.D.prices[0], 100);
      });
    });
  })
  .then(function () {
    return ok('a key is checked before it is kept, and none is in the report', function () {
      var js = fs.readFileSync(path.join(root, 'home', 'home.js'), 'utf8'), svc = fs.readFileSync(path.join(root, 'store-service', 'service.js'), 'utf8');
      assert.ok(/k\.check\(v, function \(err\) \{\s+if \(err\) \{[^}]*return;/.test(js), 'a refused key is not kept');
      var at = js.search(/function \w*[rR]eport\w*\(/);
      assert.ok(at > 0 && !/(tmdbKey|watchmodeKey|rpdbKey|traktId|traktClientId)/.test(js.slice(at, js.indexOf('\n  }\n', at))), 'no key in the report the page makes');
      assert.ok(/returnwatch/.test(svc) && /jellyfinLibrary/.test(svc));
    });
  })
  .then(function () {
    return ok('Jellyfin\'s library comes with TMDB\'s numbers only, and what is under way comes before what is next', async function () {
      var http = require('http'), os = require('os'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'freetv-jf-'));
      var srv = http.createServer(function (q, r) {
        var items = /Resume/.test(q.url) ? [{Id: 'm1', Type: 'Movie', ProviderIds: {Tmdb: '603'}}] : /NextUp/.test(q.url) ? [{Id: 'e1', Type: 'Episode', SeriesId: 's1', ParentIndexNumber: 2, IndexNumber: 5}]
          : [{Id: 'a', Type: 'Movie', ProviderIds: {Tmdb: '603'}}, {Id: 'b', Type: 'Series', ProviderIds: {Tmdb: '1399'}}, {Id: 'c', Type: 'Movie', ProviderIds: {Tmdb: 'x/../'}}];
        r.writeHead(200, {'Content-Type': 'application/json'});
        r.end(JSON.stringify({Items: items}));
      });
      await new Promise(function (d) { srv.listen(0, '127.0.0.1', d); });
      try {
        delete require.cache[require.resolve(path.join(root, 'store-service', 'mediaservers.js'))];   // without the mock of the tests above
        var m = require(path.join(root, 'store-service', 'mediaservers.js'));
        fs.writeFileSync(path.join(dir, 'jellyfin.json'), JSON.stringify({server: 'http://127.0.0.1:' + srv.address().port, token: 't', userId: 'u', deviceId: 'd'}));
        var lib = await new Promise(function (d) { m.jellyfinLibrary(dir, function (e, l) { d(e || l); }); });
        assert.deepStrictEqual(lib, [{kind: 'movie', id: 603, item: 'a'}, {kind: 'tv', id: 1399, item: 'b'}]);
        var go = await new Promise(function (d) { m.jellyfinContinuing(dir, function (e, l) { d(e || l); }); });
        assert.deepStrictEqual(go, [{item: 'm1', movie: 603, paused: true}, {item: 'e1', series: 's1', season: 2, episode: 5, paused: false}]);
      } finally {
        srv.close();
        fs.rmSync(dir, {recursive: true, force: true});
      }
    });
  })
  .then(function () {
    return ok('YouTube channels: a video a week old, no Shorts, live streams or premieres; settings kept over a public update', async function () {
      var https = require('https'), real = https.get, asked = [], empty = false;
      function entry(id, days, title, views, short) {
        return '<entry><yt:videoId>' + id + '</yt:videoId><title>' + title + '</title><link href="https://www.youtube.com/' + (short ? 'shorts/' : 'watch?v=') + id + '"/><published>' +
          new Date(Date.now() - days * 864e5).toISOString() + '</published><media:statistics views="' + views + '"/></entry>';
      }
      var xml = '<feed>' + entry('premiere001', 0, 'Soon', 0) + entry('newest00001', 1, 'New', 9) + entry('short000001', 8, 'Short', 9, true) + entry('live0000001', 8, '\uD83D\uDD34 Live', 9) +
        entry('weekold0001', 9, 'Old', 9) + entry('older000001', 20, 'Older', 9) + '</feed>', only = '<feed>' + entry('newest00001', 1, 'New', 9) + entry('threedays01', 3, 'Three', 9) + '</feed>';
      https.get = function (o, cb) {
        var E = require('events'), res = new E(), body = /UULF/.test(o.path) && empty ? '<feed></feed>' : empty ? only : xml;
        asked.push(o.path); res.statusCode = 200; res.headers = {}; res.resume = function () {};
        setTimeout(function () { cb(res); res.emit('data', Buffer.from(body)); res.emit('end'); }, 1);
        var q = new E(); q.setTimeout = function () {}; return q;
      };
      try {
        var y = require(path.join(root, 'store-service', 'youtube.js')), id = 'UC' + 'a'.repeat(22);
        assert.strictEqual(await new Promise(function (d) { y.latest(id, d); }), 'weekold0001');
        assert.ok(/playlist_id=UULFa/.test(asked[0]), 'the plain videos first');
        empty = true;
        assert.strictEqual(await new Promise(function (d) { y.latest(id, d); }), 'threedays01', 'nothing a week old: the oldest there is');
        assert.ok(/channel_id=UCa/.test(asked[2]), 'then the whole channel');
      } finally { https.get = real; }
      assert.ok(/'traktClientId', 'channels'\]/.test(fs.readFileSync(path.join(root, 'home', 'data.js'), 'utf8')), 'the channels are kept too');
    });
  })
  .then(function () {
    console.log('\n' + passed + ' checks passed' + (process.exitCode ? ', some FAILED' : ''));
  });
