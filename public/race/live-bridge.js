/* Cầu nối WebSocket & HTTP giả lập trong iframe /race/live.html, chuyển tiếp sang bộ điều phối Firebase RTDB của cửa sổ cha (window.parent.__TTC_RACE_BRIDGE).
   Giữ nguyên 100% logic của live.js mà không cần máy chủ Node riêng. */
(function () {
  'use strict';
  try {
    var NativeWS = window.WebSocket;
    var nativeFetch = window.fetch ? window.fetch.bind(window) : null;

    function getBridge() {
      try {
        if (window.parent && window.parent !== window && window.parent.__TTC_RACE_BRIDGE) {
          return window.parent.__TTC_RACE_BRIDGE;
        }
      } catch (e) {}
      return window.__TTC_RACE_BRIDGE || null;
    }

    var activeSockets = [];

    function FakeRaceSocket(url) {
      var self = this;
      self.url = String(url || '');
      self.readyState = 0; // CONNECTING
      self.bufferedAmount = 0;
      self.onopen = null;
      self.onmessage = null;
      self.onerror = null;
      self.onclose = null;
      self._closed = false;
      activeSockets.push(self);

      self._deliver = function (msgObj) {
        if (self._closed || self.readyState !== 1) return;
        try {
          if (typeof self.onmessage === 'function') {
            self.onmessage({ data: typeof msgObj === 'string' ? msgObj : JSON.stringify(msgObj) });
          }
        } catch (e) {}
      };

      self._forceClose = function (code, reason) {
        if (self._closed) return;
        self._closed = true;
        self.readyState = 3;
        try {
          if (typeof self.onclose === 'function') {
            self.onclose({ code: code || 1000, reason: reason || '', wasClean: true });
          }
        } catch (e) {}
      };

      setTimeout(function () {
        if (self._closed) return;
        var bridge = getBridge();
        if (!bridge) {
          self._forceClose(1011, 'No bridge');
          return;
        }
        self.readyState = 1; // OPEN
        try {
          if (typeof self.onopen === 'function') self.onopen({});
        } catch (e) {}
        try {
          bridge.attachSocket(self);
        } catch (e) {}
      }, 40);
    }

    FakeRaceSocket.CONNECTING = 0;
    FakeRaceSocket.OPEN = 1;
    FakeRaceSocket.CLOSING = 2;
    FakeRaceSocket.CLOSED = 3;

    FakeRaceSocket.prototype.send = function (data) {
      if (this._closed || this.readyState !== 1) return;
      var bridge = getBridge();
      if (!bridge) return;
      try {
        var parsed = typeof data === 'string' ? JSON.parse(data) : data;
        bridge.onSocketClientMsg(this, parsed);
      } catch (e) {}
    };

    FakeRaceSocket.prototype.close = function (code, reason) {
      if (this._closed) return;
      this._closed = true;
      this.readyState = 3;
      var bridge = getBridge();
      if (bridge) {
        try {
          bridge.detachSocket(this);
        } catch (e) {}
      }
      var self = this;
      setTimeout(function () {
        try {
          if (typeof self.onclose === 'function') {
            self.onclose({ code: code || 1000, reason: reason || '', wasClean: true });
          }
        } catch (e) {}
      }, 10);
    };

    var cleanupSockets = function () {
      var bridge = getBridge();
      for (var i = 0; i < activeSockets.length; i++) {
        var sock = activeSockets[i];
        if (!sock._closed) {
          sock._closed = true;
          sock.readyState = 3;
          if (bridge) {
            try {
              bridge.detachSocket(sock);
            } catch (e) {}
          }
        }
      }
      activeSockets.length = 0;
    };
    window.addEventListener('pagehide', cleanupSockets);
    window.addEventListener('beforeunload', cleanupSockets);

    var WrappedWS = function (url, protocols) {
      var u = String(url || '');
      if (u.indexOf('/api/race/socket') >= 0) {
        return new FakeRaceSocket(u);
      }
      return protocols !== undefined ? new NativeWS(url, protocols) : new NativeWS(url);
    };
    WrappedWS.CONNECTING = 0;
    WrappedWS.OPEN = 1;
    WrappedWS.CLOSING = 2;
    WrappedWS.CLOSED = 3;
    window.__RACE_WS = WrappedWS;

    try {
      Object.defineProperty(window, 'WebSocket', {
        value: WrappedWS,
        configurable: true,
        writable: true,
      });
    } catch (e) {
      try {
        window.WebSocket = WrappedWS;
      } catch (_) {}
    }

    var wrappedFetch = function (input, init) {
      var url = typeof input === 'string' ? input : input && input.url ? input.url : '';
      if (url.indexOf('/api/race/') >= 0) {
        var bridge = getBridge();
        if (bridge && typeof bridge.handleFetch === 'function') {
          return bridge.handleFetch(url, init);
        }
      }
      return nativeFetch ? nativeFetch(input, init) : Promise.reject(new Error('no fetch'));
    };
    window.__RACE_FETCH = wrappedFetch;

    if (nativeFetch) {
      try {
        Object.defineProperty(window, 'fetch', {
          value: wrappedFetch,
          configurable: true,
          writable: true,
        });
      } catch (e) {
        try {
          window.fetch = wrappedFetch;
        } catch (_) {}
      }
    }
    window.__RACE_NOW = function () {
      try {
        var bridge = getBridge();
        if (bridge && typeof bridge.getServerNow === 'function') {
          var t = bridge.getServerNow();
          if (typeof t === 'number' && t > 1704067200000) return t;
        }
      } catch (e) {}
      return Date.now();
    };
  } catch (e) {
    try {
      console.warn('[race-bridge]', e);
    } catch (_) {}
  }
})();
