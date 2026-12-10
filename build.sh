#!/bin/sh
# Builds dist/gl-wakeonlan_<version>_all.ipk
#
# The version is $VERSION, or else the newest release tag plus -$SUFFIX. (Tags are
# listed rather than `git describe`d so that rewriting main doesn't lose them.)
set -eu
cd "$(dirname "$0")"

base=$(git tag --list "v*" --sort=-v:refname | head -n1)
base=${base#v}
version=${VERSION:-${base:-0.0.0}-${SUFFIX:-dev}}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

cp -R files "$work/data"
cp -R control "$work/control"
sed -i "s/^Package:.*/&\nVersion: $version/" "$work/control/control"
gzip -9n "$work/data/www/views/"*.js # GL's nginx only looks for .js.gz views

# git only tracks the executable bit, so set modes explicitly.
find "$work/data" "$work/control" -type d -exec chmod 755 {} +
find "$work/data" "$work/control" -type f -exec chmod 644 {} +
chmod 755 "$work/data/usr/libexec/gl-wakeonlan" "$work/control/postinst" "$work/control/postrm"

pack() { tar --format=gnu --owner=0 --group=0 --numeric-owner --sort=name -czf "$@"; }
echo 2.0 >"$work/debian-binary"
pack "$work/control.tar.gz" -C "$work/control" .
pack "$work/data.tar.gz" -C "$work/data" .

mkdir -p dist
ipk=dist/gl-wakeonlan_${version}_all.ipk
pack "$ipk" -C "$work" ./debian-binary ./control.tar.gz ./data.tar.gz
echo "$ipk"
