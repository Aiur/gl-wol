// Wraps the stock Clients page to add Wake actions (see nginx wakeonlan.conf).
//
// GL's loader eval()s this file and uses the value as the route component, so it
// must be a single expression. A function is treated by vue-router as an async
// component, which lets us fetch the stock page first.
(function () {
  var MAC = /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/i;

  function wake(vm, mac) {
    var client = (vm.clientList || []).find(function (c) { return c.mac === mac; }) || {};
    window.$rpcRequest('call', ['sid', 'wakeonlan', 'wake', { mac: mac }],
      { isCancel: false, errTips: { keep: true } })
      .then(function () {
        vm.$message.closeAll();
        vm.$message.success('Magic packet sent to ' + (client.finallyName || mac));
      })
      .catch(function () { /* $rpcRequest already showed the error */ });
  }

  // Each client row renders <gl-dropdown dropdownKey="<mac>">. Hook element
  // creation in that component to extend the dropdown.
  function hookRows() {
    var vm = this, createElement = vm._c;
    vm._c = function (tag, data, children, normalize) {
      var mac = tag === 'gl-dropdown' && data && data.attrs && data.attrs.dropdownKey;
      if (!MAC.test(mac || '') || !Array.isArray(children)) {
        return createElement.apply(vm, arguments);
      }

      var onWake = function () { wake(vm, mac); };
      var items = children.slice();
      items.splice(1, 0, createElement('gl-dropdown-item', { attrs: { divided: '' }, on: { click: onWake } }, [
        createElement('span', { staticClass: 'iconfont icon-power-switch' }), vm._v(' Wake ')
      ]));
      var dropdown = createElement(tag, data, items, normalize);
      if (vm.isOnline) return dropdown;

      // Offline clients also get a one-click button next to the menu.
      return createElement('div', {
        staticStyle: { display: 'flex', 'align-items': 'center', 'justify-content': 'center' }
      }, [
        createElement('span', {
          staticClass: 'iconfont icon-power-switch btn-icon',
          staticStyle: { 'margin-right': '8px' },
          attrs: { role: 'button', tabindex: 0, title: 'Wake', 'aria-label': 'Wake' },
          on: {
            click: onWake,
            keyup: function (e) { if (e.key === 'Enter') onWake(); }
          }
        }),
        dropdown
      ]);
    };
  }

  function patch(page) {
    var row = page && page.components && page.components.ClientItem;
    if (row && typeof row === 'object') {
      row.beforeCreate = [].concat(hookRows, row.beforeCreate || []);
    } else {
      console.warn('gl-wakeonlan: Clients page layout changed; Wake buttons not added');
    }
    return page;
  }

  return function () {
    return fetch('/gl-wakeonlan/stock-clients.js?_t=' + Date.now())
      .then(function (res) {
        if (!res.ok) throw new Error('stock Clients page: HTTP ' + res.status);
        return res.text();
      })
      .then(function (src) {
        var module = { exports: {} }; // in scope for the eval below, as in GL's loader
        return patch(eval(src));
      });
  };
})()
