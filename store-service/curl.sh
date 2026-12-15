#!/bin/sh
# FreeTV's curl for the Store: first with the TV's own certificates; when they cannot check the site (an older TV that does not know
# today's roots: GitHub's Sectigo ECC, Let's Encrypt's ISRG Root X1), once more with Mozilla's list that FreeTV carries (cacert.pem,
# beside this script, made by tools/make_cacert.js). The site's certificate is still checked, only against an up-to-date list; the
# package is checked against its SHA-256 afterwards as always.
D=$(dirname "$0")
curl "$@"
c=$?
case "$c" in
  35|51|53|54|58|59|60|66|77|80|82|83|90|91) [ -f "$D/cacert.pem" ] && exec curl --cacert "$D/cacert.pem" "$@" ;;
esac
exit "$c"
