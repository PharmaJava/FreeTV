'use strict';
/*
 * A rooted LG (Homebrew Channel, rootmy.tv): its service runs shell commands as root for apps. FreeTV uses it in place of the
 * Developer Mode SSH session (127.0.0.1:9922), which a rooted TV no longer needs and often no longer has. store.js keeps its
 * own code: connect() gives a session marked `root` and exec() goes through spawn here, with the output as it comes.
 * Nothing here runs on a TV without root: getConfiguration answers root:false there, or Homebrew Channel isn't installed at all.
 */
var HB = 'luna://org.webosbrew.hbchannel.service/';

function Root(service) {
  this.service = service;
  this.info = null;    // Homebrew Channel's configuration, or {root: false}
  this.at = 0;
  this.waiting = null;
}

/** Homebrew Channel's configuration ({root, telnetDisabled, sshdEnabled, blockUpdates…}); asked at most once a minute. */
Root.prototype.config = function (done) {
  var self = this;
  if (self.info && Date.now() - self.at < 60000) { done(self.info); return; }
  if (self.waiting) { self.waiting.push(done); return; }
  self.waiting = [done];
  var over = false, timer = setTimeout(function () { finish({root: false}); }, 5000);
  function finish(info) {
    if (over) return;
    over = true;
    clearTimeout(timer);
    self.info = info;
    self.at = Date.now();
    var list = self.waiting; self.waiting = null;
    list.forEach(function (f) { f(info); });
  }
  try {
    self.service.call(HB + 'getConfiguration', {}, function (m) {
      var p = m && m.payload || {};
      // installed but not root: it lost its root (it happens after Homebrew Channel updates itself, until the TV restarts)
      finish(p.returnValue && p.root === true ? p : {root: false, homebrew: !!p.returnValue});
    });
  } catch (e) { finish({root: false}); }
};

Root.prototype.on = function () { return !!(this.info && this.info.root); };

/** Homebrew Channel is installed but has no root right now (a restart of the TV gives it back). */
Root.prototype.lost = function () { return !!(this.info && !this.info.root && this.info.homebrew); };

/** Runs a shell command as root. onData(text, all) sees stdout as it comes; returning true ends the wait early. */
Root.prototype.exec = function (command, onData) {
  var self = this;
  return new Promise(function (resolve) {
    var out = '', err = '', done = false, sub;
    function finish(code) {
      if (done) return;
      done = true;
      try { sub.cancel(); } catch (e) {}
      resolve({code: code, out: out, err: err});
    }
    try { sub = self.service.subscribe(HB + 'spawn', {command: command, subscribe: true}); }
    catch (e) { err = String(e && e.message || e); finish(1); return; }
    sub.on('response', function (m) {
      var p = m && m.payload || {};
      if (p.returnValue === false) { err += p.errorText || 'Homebrew Channel no pudo ejecutar la orden.'; finish(1); return; }
      if (p.event === 'stdoutData') {
        var text = p.stdoutString || '';
        out += text;
        if (out.length > 2000000) out = out.slice(-1000000);
        if (onData && onData(text, out) === true) finish(0);
      } else if (p.event === 'stderrData') {
        err += p.stderrString || '';
        if (err.length > 20000) err = err.slice(-10000);
      } else if (p.event === 'close') finish(typeof p.closeCode === 'number' ? p.closeCode : 0);
    });
    sub.on('cancel', function () { finish(1); });
  });
};

/** Homebrew Channel's own settings (telnetDisabled, sshdEnabled, blockUpdates). */
Root.prototype.setConfig = function (fields, done) {
  var self = this;
  try {
    self.service.call(HB + 'setConfiguration', fields, function (m) { self.at = 0; done(m && m.payload || {}); });
  } catch (e) { done({returnValue: false, errorText: String(e && e.message || e)}); }
};

module.exports = {Root: Root};
