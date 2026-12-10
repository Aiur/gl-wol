// Wake on LAN page. GL's loader eval()s this file and uses the value as a Vue 2
// component. The panel's Vue has no template compiler, hence render().
module.exports = (function () {
  var MAC = /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/i;
  var POLL_MS = 5000;

  var CSS =
    '.wol-page table{width:100%;table-layout:auto;border-collapse:collapse;font-size:14px;color:var(--text-regular)}' +
    '.wol-page th{text-align:left;font-weight:500;color:var(--text-weak);padding:10px 6px;border-bottom:1px solid var(--divider)}' +
    '.wol-page td{padding:10px 6px;border-bottom:1px solid var(--divider)}' +
    '.wol-page td.wol-name{overflow-wrap:anywhere}' +
    '.wol-page .wol-sub{display:block;font-size:12px;color:var(--text-weak)}' +
    '.wol-page .gl-card-wrapper{margin-bottom:20px}' +
    '.wol-page .wol-action{width:1%;white-space:nowrap}' +
    '.wol-page .wol-dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:8px;background:var(--icon-disabled)}' +
    '.wol-page .wol-dot.is-online{background:var(--success)}' +
    '.wol-page .wol-empty{padding:24px;text-align:center;color:var(--text-weak)}' +
    '.wol-page .wol-manual{display:flex;gap:12px;align-items:center;max-width:420px}';

  function normalizeMac(s) {
    var hex = s.trim().replace(/[^0-9a-z]/gi, '');
    return (hex.match(/.{1,2}/g) || []).join(':').toUpperCase();
  }

  return {
    name: 'wakeonlan',

    data: function () {
      return { clients: null, manualMac: '' };
    },

    computed: {
      rows: function () {
        return (this.clients || [])
          .filter(function (c) { return c.type !== 5 && c.type !== 6; }) // hidden on the Clients page too
          .map(function (c) {
            return {
              mac: c.mac.toUpperCase(),
              name: c.alias || c.name || 'Unknown',
              ip: c.ip || '',
              online: !!c.online
            };
          })
          .sort(function (a, b) { // offline first: those are the ones to wake
            return a.online - b.online || a.name.localeCompare(b.name);
          });
      }
    },

    created: function () { this.poll(); },

    destroyed: function () {
      this.dead = true;
      clearTimeout(this.timer);
    },

    methods: {
      poll: function () {
        var vm = this;
        window.$rpcRequest('call', ['sid', 'clients', 'get_list', {}], { isCancel: false })
          .then(function (res) { vm.clients = res.clients || []; })
          .catch(function () { /* $rpcRequest already showed the error */ })
          .then(function () {
            if (!vm.dead) vm.timer = setTimeout(vm.poll, POLL_MS);
          });
      },

      wake: function (mac, name) {
        var vm = this;
        window.$rpcRequest('call', ['sid', 'wakeonlan', 'wake', { mac: mac }],
          { isCancel: false, errTips: { keep: true } })
          .then(function () {
            vm.$message.closeAll();
            vm.$message.success('Magic packet sent to ' + name);
          })
          .catch(function () { /* $rpcRequest already showed the error */ });
      },

      wakeManual: function () {
        var mac = normalizeMac(this.manualMac);
        if (MAC.test(mac)) return this.wake(mac, mac);
        this.$message.closeAll();
        this.$message.error('Enter a MAC address like AA:BB:CC:DD:EE:FF');
      }
    },

    render: function (h) {
      var vm = this;

      function row(c) {
        return h('tr', { key: c.mac }, [
          h('td', { staticClass: 'wol-name' }, [
            h('span', { staticClass: 'wol-dot', class: { 'is-online': c.online }, attrs: { title: c.online ? 'Online' : 'Offline' } }),
            c.name
          ]),
          h('td', [c.ip, h('span', { staticClass: 'wol-sub' }, c.mac)]),
          h('td', { staticClass: 'wol-action' }, [
            h('gl-button', {
              props: { type: c.online ? 'default' : 'primary' },
              on: { click: function () { vm.wake(c.mac, c.name); } }
            }, 'Wake')
          ])
        ]);
      }

      var list = vm.rows.length
        ? h('table', [
          h('thead', [h('tr', [h('th', 'Name'), h('th', 'IP + MAC'), h('th')])]),
          h('tbody', vm.rows.map(row))
        ])
        : h('div', { staticClass: 'wol-empty' }, vm.clients ? 'No clients' : 'Loading…');

      return h('div', { staticClass: 'wol-page' }, [
        h('style', CSS),
        h('gl-title', { props: { title: 'Wake on LAN', capitalize: false } }),
        h('gl-card', { props: { title: 'Clients' } }, [list]),
        h('gl-card', { props: { title: 'Other device' } }, [
          h('div', { staticClass: 'wol-manual' }, [
            h('el-input', {
              props: { value: vm.manualMac },
              attrs: { placeholder: 'MAC address', 'aria-label': 'MAC address' },
              on: { input: function (v) { vm.manualMac = v; } },
              nativeOn: { keyup: function (e) { if (e.key === 'Enter') vm.wakeManual(); } }
            }),
            h('gl-button', { props: { type: 'primary' }, on: { click: vm.wakeManual } }, 'Wake')
          ])
        ])
      ]);
    }
  };
})();
