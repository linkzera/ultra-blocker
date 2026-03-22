// ==UserScript==
// @name         Ultra Blocker Bloom AUTO
// @namespace    insane.blocker
// @version      3.0
// @match        *://*/*
// @run-at       document-start
// @grant        GM_xmlhttpRequest
// @connect      raw.githubusercontent.com
// ==/UserScript==

(function () {
  'use strict';

  const BLOOM_URL = "https://raw.githubusercontent.com/linkzera/ultra-blocker/main/bloom.json";

  let bloom = null;
  let stats = {
    blocked: 0
  };

  class BloomFilter {
    constructor(data) {
      this._size = data._size;
      this._nbHashes = data._nbHashes;
      this._filter = new Uint8Array(data._filter.data);
    }

    _hashes(str) {
      const hashes = [];
      let h1 = 0xdeadbeef ^ str.length;
      let h2 = 0x41c6ce57 ^ str.length;

      for (let i = 0; i < str.length; i++) {
        h1 = Math.imul(h1 ^ str.charCodeAt(i), 2654435761);
        h2 = Math.imul(h2 ^ str.charCodeAt(i), 1597334677);
      }

      for (let i = 0; i < this._nbHashes; i++) {
        hashes.push(Math.abs((h1 + i * h2) % this._size));
      }

      return hashes;
    }

    has(str) {
      const hashes = this._hashes(str);
      for (const h of hashes) {
        if (this._filter[h] === 0) return false;
      }
      return true;
    }
  }

  function loadBloom() {
    GM_xmlhttpRequest({
      method: "GET",
      url: BLOOM_URL,
      onload: function (res) {
        const data = JSON.parse(res.responseText);
        bloom = new BloomFilter(data);
        console.log("🔥 Bloom filter carregado!");
      }
    });
  }

  function isBlocked(url) {
    if (!bloom) return false;

    try {
      const hostname = new URL(url).hostname;
      const parts = hostname.split(".");

      for (let i = 0; i < parts.length; i++) {
        const sub = parts.slice(i).join(".");
        if (bloom.has(sub)) {
          stats.blocked++;
          return true;
        }
      }

      return false;
    } catch {
      return false;
    }
  }

  // intercept fetch
  const origFetch = window.fetch;
  window.fetch = function (...args) {
    if (isBlocked(args[0])) {
      console.warn("🚫 Blocked fetch:", args[0]);
      return new Promise(() => { });
    }
    return origFetch.apply(this, args);
  };

  // intercept XHR
  const origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    if (isBlocked(url)) {
      console.warn("🚫 Blocked XHR:", url);
      return;
    }
    return origOpen.apply(this, arguments);
  };

  // debug stats
  setInterval(() => {
    console.log("📊 Bloqueados:", stats.blocked);
  }, 10000);

  loadBloom();

})();
