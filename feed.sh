#!/bin/sh
# Builds an opkg feed in dist/feed: the package plus the index opkg downloads.
set -eu
cd "$(dirname "$0")"

ipk=$(./build.sh)
feed=dist/feed
mkdir -p "$feed"
cp "$ipk" "$feed/"

{
	sed '/^Description:/,$d' control/control
	echo "Filename: $(basename "$ipk")"
	echo "Size: $(wc -c <"$ipk" | tr -d ' ')"
	echo "SHA256sum: $(sha256sum "$ipk" | cut -d' ' -f1)"
	sed -n '/^Description:/,$p' control/control
	echo
} >"$feed/Packages"
gzip -9nc "$feed/Packages" >"$feed/Packages.gz"
echo "$feed"
