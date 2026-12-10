#!/bin/sh
# Usage: ./install.sh [root@router]     Builds the package and installs it over SSH.
set -eu
cd "$(dirname "$0")"
host=${1:-root@192.168.8.1}

ipk=$(./build.sh)
# GL routers have no sftp server, so scp doesn't work.
ssh "$host" 'cat > /tmp/gl-wakeonlan.ipk && opkg install --force-reinstall --force-downgrade /tmp/gl-wakeonlan.ipk; rc=$?; rm -f /tmp/gl-wakeonlan.ipk; exit $rc' <"$ipk"
echo "Installed. Reload the admin panel in your browser."
