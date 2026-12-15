#!/usr/bin/env node
'use strict';
/*
 * store-service/cacert.pem: Mozilla's list of trusted root certificates, as this computer's Node carries it (tls.rootCertificates).
 * The TV's Store downloads with the TV's own curl; an older TV does not know today's roots (GitHub's Sectigo ECC, Let's Encrypt's
 * ISRG Root X1), so store-service/curl.sh tries again with this list when the TV's own cannot check a site. Run it now and then
 * (tests/run.js says when the list is over a year old):   node tools/make_cacert.js
 */
var fs = require('fs'), path = require('path'), tls = require('tls');
var certs = tls.rootCertificates;
if (!certs || certs.length < 100) { console.error('This Node has no list of root certificates.'); process.exit(1); }
var out = '# Mozilla\'s trusted root certificates (Node ' + process.versions.node + ', ' + new Date().toISOString().slice(0, 10) + ', ' +
  certs.length + ' certificates), made by tools/make_cacert.js for store-service/curl.sh.\n' + certs.join('\n') + '\n';
fs.writeFileSync(path.join(__dirname, '..', 'store-service', 'cacert.pem'), out);
console.log('store-service/cacert.pem: ' + certs.length + ' certificates, ' + Math.round(out.length / 1024) + ' KB');
