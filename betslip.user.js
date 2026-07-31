// ==UserScript==
// @name         Auto Betslip Add ODDSTREAM
// @version      1.5
// @description  Pré-remplit automatiquement le betslip depuis un lien ?bet=<odd_id>
// @match        https://*.betclic.fr/*
// @match        https://*.betsson.fr/*
// @match        https://*.bwin.fr/*
// @match        https://www.pmu.fr/*
// @match        https://*.unibet.fr/*
// @match        https://*.vbet.fr/*
// @match        https://*.daznbet.fr/*
// @match        https://*.winamax.fr/*
// @connect      api.oddstream.io
// @grant        GM_xmlhttpRequest
// @run-at       document-start
// ==/UserScript==

(function () {
  'use strict';
  const API = "https://api.oddstream.io/v1/betslip/ops";
  const key = "TA CLÉ API A INSÉRER ICI";

  const oddId = new URLSearchParams(location.search).get("bet");
  console.log("[betslip] script chargé | oddId =", oddId);
  if (!oddId || !key) return;

  GM_xmlhttpRequest({
    method: "GET",
    url: API + "?odd_id=" + encodeURIComponent(oddId),
    headers: { "X-Api-Key": key },
    onload: (r) => {
      if (r.status !== 200) { console.warn("[betslip]", r.status, r.responseText); return; }
      let instr;
      try { instr = JSON.parse(r.responseText); } catch (e) { console.error("[betslip] JSON KO", e); return; }
      if (instr.host && location.host.indexOf(instr.host) === -1) { console.warn("[betslip] host mismatch"); return; }
      (instr.ops || []).forEach(op => OPS[op.type] && OPS[op.type](op));
    },
    onerror:   (e) => console.error("[betslip] onerror (host injoignable / @connect ?)", e),
    ontimeout: () => console.warn("[betslip] timeout"),
  });

  const OPS = {


    mergeLocalStorage: (op) => {
      let root = null;
      try { root = JSON.parse(localStorage.getItem(op.key) || "null"); } catch (e) {}
      if (root == null) root = op.defaultRoot;

      let arr;
      if (!op.path) {
        if (!Array.isArray(root)) root = [];
        arr = root;
      } else {
        const keys = op.path.split(".");
        let node = root;
        for (let i = 0; i < keys.length - 1; i++) {
          if (node[keys[i]] == null || typeof node[keys[i]] !== "object") node[keys[i]] = {};
          node = node[keys[i]];
        }
        const leaf = keys[keys.length - 1];
        if (!Array.isArray(node[leaf])) node[leaf] = [];
        arr = node[leaf];
      }

      const k = op.dedupeKey != null ? String(op.dedupeKey) : null;
      const dup = k && arr.some(x =>
        (x !== null && typeof x === "object") ? JSON.stringify(x).indexOf(k) !== -1 : String(x) === k
      );
      if (!dup) arr.push(op.value);
      localStorage.setItem(op.key, JSON.stringify(root));
    },

    mergeEncodedArray: (op) => {
      let root = null;
      try { root = JSON.parse(localStorage.getItem(op.key) || "null"); } catch (e) {}
      if (root == null) root = op.defaultRoot != null ? op.defaultRoot : {};
      let arr = [];
      try { arr = JSON.parse(root[op.field] || "[]"); } catch (e) {}
      if (!Array.isArray(arr)) arr = [];

      const get = (o, p) => p.split(".").reduce((x, k) => (x == null ? x : x[k]), o);
      const m = op.dedupeMatch || {};
      const dup = Object.keys(m).length &&
        arr.some(item => Object.keys(m).every(kk => get(item, kk) === m[kk]));
      if (!dup) arr.push(op.value);

      root[op.field] = JSON.stringify(arr);
      localStorage.setItem(op.key, JSON.stringify(root));
    },

    setMapKey: (op) => {
      let root = null;
      try { root = JSON.parse(localStorage.getItem(op.key) || "null"); } catch (e) {}
      if (root == null) root = op.defaultRoot != null ? op.defaultRoot : {};
      const keys = op.path ? op.path.split(".") : [];
      let node = root;
      for (const key of keys) {
        if (node[key] == null || typeof node[key] !== "object") node[key] = {};
        node = node[key];
      }
      node[String(op.mapKey)] = op.value;
      localStorage.setItem(op.key, JSON.stringify(root));
    },

    // set une valeur brute
    setLocalStorage: (op) => {
      localStorage.setItem(op.key, typeof op.value === "string" ? op.value : JSON.stringify(op.value));
    },

    click: (op) => { const el = document.querySelector(op.selector); if (el) el.click(); },

    reload: () => {
      const u = new URL(location.href);
      u.searchParams.delete("bet");
      location.replace(u.href);
    },
  };
})();