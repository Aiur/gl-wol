# gl-wakeonlan

Wake on LAN for the GL.iNet 4.x admin panel (built for the Flint 3):

- **Wake on LAN** in the main menu: lists all clients (offline first), plus a box for any MAC address.
- **Clients** page: a power button on offline clients, and *Wake* in every client's `…` menu.

## Install

### From the admin panel

1. Once per router, trust the feed's signing key (`feed.pub`) over SSH:

       wget -O /tmp/feed.pub https://aiur.github.io/gl-wol/feed.pub && opkg-key add /tmp/feed.pub

   Without it, the Plug-ins page silently ignores the feed.
2. Go to **Applications > Plug-ins > Manage Sources**, add a custom software source, and click **Apply**:
   - Name: `gl_wol`
   - URL: `https://aiur.github.io/gl-wol`
3. Refresh the list (**Update**), search for `gl-wakeonlan`, and install it.
4. Reload the admin panel.

### Over SSH

    ./install.sh root@192.168.8.1     # default host shown

Builds the package locally. Magic packets are sent with LuaSocket, which the firmware
already includes, so nothing else is installed.

Uninstall from the Plug-ins page, or with `opkg remove gl-wakeonlan`.

## Releasing

    git tag v1.2.3 && git push origin v1.2.3

GitHub Actions builds the tag as version 1.2.3, creates a GitHub release, and
updates the feed. Every push to `main` also replaces the **Latest (Unstable)**
release, which has its own feed at `https://aiur.github.io/gl-wol/unstable`.

## How it works

No GL.iNet file is modified.

| File (under `files/`) | Purpose |
|---|---|
| `usr/share/oui/menu.d/wakeonlan.json` | Menu entry |
| `www/views/gl-sdk4-ui-wakeonlan.common.js` | The page (Vue 2 render function; the panel has no template compiler) |
| `usr/lib/oui-httpd/rpc/wakeonlan` | `/rpc` backend; GL's handler enforces admin login |
| `usr/libexec/gl-wakeonlan` | Sends the packet on every LAN bridge; also usable over SSH |
| `etc/nginx/gl-conf.d/wakeonlan.conf` | Serves `clients.js` in place of the stock Clients page |
| `usr/share/gl-wakeonlan/clients.js` | Loads the stock Clients page and adds the Wake actions |
| `lib/upgrade/keep.d/gl-wakeonlan` | Keeps the files across firmware upgrades that keep settings |

The menu page uses the same mechanism as GL's own pages. The Clients integration
depends on that page's internals (a `ClientItem` component whose rows render
`gl-dropdown` with `dropdownKey=<mac>`). If a firmware update changes them, the
Wake actions disappear and the stock page works as usual. To disable just that
part, delete `/etc/nginx/gl-conf.d/wakeonlan.conf` and run `nginx -s reload`.
