#!/bin/sh
# Usage: feed.sh <dir>     Writes the opkg index for the packages in <dir>.
set -eu
cd "$1"

for ipk in *.ipk; do
	tar -xzOf "$ipk" ./control.tar.gz | tar -xzOf - ./control >control.tmp
	sed '/^Description:/,$d' control.tmp
	echo "Filename: $ipk"
	echo "Size: $(wc -c <"$ipk" | tr -d ' ')"
	echo "SHA256sum: $(sha256sum "$ipk" | cut -d' ' -f1)"
	sed -n '/^Description:/,$p' control.tmp
	echo
	rm control.tmp
done >Packages
gzip -9nc Packages >Packages.gz
