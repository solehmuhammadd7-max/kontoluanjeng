(function () {
  "use strict";

  var KEY_TEMA = "nexotis-tema-v2";
  try { localStorage.removeItem("nexotis-tema"); } catch (e) {}
  var KEY_PREF = "nexotis-pref";
  var BAWAAN = "lspd";
  var root = document.documentElement;

  var NAMA_VAR = [
    "--bg", "--card", "--ink", "--on-ink", "--text", "--muted", "--faint",
    "--border", "--border-strong", "--red", "--red-light", "--rose-deep", "--on-red",
    "--pink-soft", "--paper", "--tint", "--tint-2", "--line-strong", "--grid",
    "--sb-strong", "--sb-bg", "--sb-text", "--sb-dim", "--sb-line", "--sb-hover", "--sb-active",
    "--green", "--amber", "--blue", "--danger"
  ];

  function hex2rgb(h) {
    h = String(h).replace("#", "");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function rgb2hex(c) {
    return "#" + c.map(function (v) {
      v = Math.max(0, Math.min(255, Math.round(v)));
      return (v < 16 ? "0" : "") + v.toString(16);
    }).join("");
  }
  function campur(a, b, t) {
    var x = hex2rgb(a), y = hex2rgb(b);
    return rgb2hex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
  }
  function terang(h) {
    var c = hex2rgb(h).map(function (v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }

  function turunkan(aksen, latar, sisi) {
    var gelap = terang(latar) < 0.18;
    var sisiGelap = terang(sisi) < 0.35;
    var v = {};
    v["--bg"] = latar;
    v["--card"] = gelap ? campur(latar, "#ffffff", 0.07) : campur(latar, "#ffffff", 0.78);
    v["--ink"] = gelap ? "#f3ecee" : campur(aksen, "#000000", 0.78);
    v["--on-ink"] = gelap ? "#1a1215" : "#ffffff";
    v["--text"] = gelap ? "#e9dfe2" : campur(aksen, "#000000", 0.8);
    v["--muted"] = gelap ? "#b3a3a9" : campur(v["--text"], latar, 0.42);
    v["--faint"] = gelap ? "#86787e" : campur(v["--text"], latar, 0.62);
    v["--border"] = gelap ? campur(latar, "#ffffff", 0.16) : campur(latar, "#000000", 0.13);
    v["--border-strong"] = v["--ink"];
    v["--red"] = aksen;
    v["--red-light"] = campur(aksen, "#ffffff", 0.38);
    v["--rose-deep"] = campur(aksen, "#000000", 0.25);
    v["--on-red"] = terang(aksen) > 0.5 ? "#1a1215" : "#ffffff";
    v["--pink-soft"] = campur(latar, aksen, 0.14);
    v["--paper"] = gelap ? campur(latar, "#ffffff", 0.04) : campur(latar, "#ffffff", 0.55);
    v["--tint"] = gelap ? campur(latar, "#ffffff", 0.1) : campur(latar, aksen, 0.14);
    v["--tint-2"] = gelap ? campur(latar, "#ffffff", 0.2) : campur(latar, aksen, 0.28);
    v["--line-strong"] = gelap ? campur(latar, "#ffffff", 0.28) : campur(latar, "#000000", 0.22);
    v["--grid"] = gelap ? campur(latar, "#ffffff", 0.045) : campur(latar, "#000000", 0.05);
    v["--sb-bg"] = sisi;
    v["--sb-strong"] = sisiGelap ? "#ffffff" : "#1a1215";
    v["--sb-text"] = sisiGelap ? campur(sisi, "#ffffff", 0.82) : campur(sisi, "#000000", 0.8);
    v["--sb-dim"] = sisiGelap ? campur(sisi, "#ffffff", 0.52) : campur(sisi, "#000000", 0.5);
    v["--sb-line"] = sisiGelap ? "rgba(255,255,255,.1)" : "rgba(0,0,0,.14)";
    v["--sb-hover"] = sisiGelap ? "rgba(255,255,255,.08)" : "rgba(0,0,0,.07)";
    v["--sb-active"] = sisiGelap ? "rgba(255,255,255,.13)" : "rgba(0,0,0,.12)";
    if (gelap) {
      v["--green"] = "#5ccf99";
      v["--amber"] = "#f0a94d";
      v["--blue"] = "#86aaff";
      v["--danger"] = "#ff7385";
    }
    return v;
  }

  var PRESET = {
    lspd: {
      nama: "Style Adli koncet", aksen: "#1f5fd6", latar: "#e9eef6", sisi: "#0a1f4a",
      tangan: {
        "--bg": "#e9eef6", "--card": "#ffffff", "--ink": "#0a1c3d", "--on-ink": "#ffffff",
        "--text": "#18243a", "--muted": "#56647c", "--faint": "#8794ab",
        "--border": "#cfd8e6", "--border-strong": "#0a1c3d",
        "--red": "#1f5fd6", "--red-light": "#6f9bf0", "--rose-deep": "#1646a8", "--on-red": "#ffffff",
        "--pink-soft": "#e3ebf8", "--paper": "#f4f7fc", "--tint": "#e1e8f4", "--tint-2": "#c6d3ea",
        "--line-strong": "#aebbd3", "--grid": "#e9eef6",
        "--sb-bg": "#0a1f4a", "--sb-text": "#c9d5ec", "--sb-dim": "#7d8fb3", "--sb-strong": "#ffffff"
      }
    },
    nexotis: { nama: "Pink", aksen: "#e0467c", latar: "#fff1f6", sisi: "#2b1220", tangan: {} },
    natal: {
      nama: "Natal", aksen: "#b3262e", latar: "#fbf4e6", sisi: "#2a1712",
      tangan: {
        "--bg": "#fbf4e6", "--ink": "#2b1a14", "--border": "#e4d3b3", "--border-strong": "#2b1a14",
        "--red": "#b3262e", "--red-light": "#d9534f", "--rose-deep": "#8e1c24", "--pink-soft": "#f6e3d2",
        "--text": "#33241c", "--muted": "#7a6454", "--faint": "#a89683", "--green": "#1e5a3c",
        "--paper": "#fffaf0", "--tint": "#f1e4cb", "--tint-2": "#dfc9a2", "--line-strong": "#cdb58c",
        "--grid": "#f2e8d2", "--sb-bg": "#2a1712", "--sb-text": "#eadcc3", "--sb-dim": "#a8957c"
      }
    },
    malam: { nama: "Night", aksen: "#e0467c", latar: "#16111a", sisi: "#0c070e" },
    biru: { nama: "Biru biru janda", aksen: "#1d4ed8", latar: "#eef3fb", sisi: "#0f1f3d" },
    hijau: { nama: "Hijau jomblo", aksen: "#15803d", latar: "#eff6f0", sisi: "#10281a" }
  };

  function valid(h) { return /^#[0-9a-fA-F]{6}$/.test(String(h || "")); }

  function variabel(t) {
    var k = t && t.preset;
    if (k === "custom") {
      var a = valid(t.aksen) ? t.aksen : "#e0467c";
      var l = valid(t.latar) ? t.latar : "#fff1f6";
      var s = valid(t.sisi) ? t.sisi : "#2b1220";
      return turunkan(a, l, s);
    }
    var p = PRESET[k] || PRESET[BAWAAN];
    if (p.tangan) return p.tangan;
    return turunkan(p.aksen, p.latar, p.sisi);
  }

  function terapkan(t) {
    NAMA_VAR.forEach(function (n) { root.style.removeProperty(n); });
    var v = variabel(t || { preset: BAWAAN });
    for (var n in v) root.style.setProperty(n, v[n]);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta && v["--red"]) meta.setAttribute("content", v["--red"]);
  }

  function baca() {
    try {
      var t = JSON.parse(localStorage.getItem(KEY_TEMA) || "null");
      if (t && typeof t === "object") return t;
    } catch (e) {}
    return { preset: BAWAAN };
  }
  function simpan(t) {
    t.v = 2;
    try { localStorage.setItem(KEY_TEMA, JSON.stringify(t)); } catch (e) {}
    terapkan(t);
  }

  var PREF_BAWAAN = { musik: true, countdown: true, detik: true, hias: true };
  function pref() {
    var p = {};
    try { p = JSON.parse(localStorage.getItem(KEY_PREF) || "{}") || {}; } catch (e) {}
    var out = {};
    for (var k in PREF_BAWAAN) out[k] = typeof p[k] === "boolean" ? p[k] : PREF_BAWAAN[k];
    return out;
  }
  function setPref(ubah) {
    var p = pref();
    for (var k in ubah) if (k in PREF_BAWAAN) p[k] = !!ubah[k];
    try { localStorage.setItem(KEY_PREF, JSON.stringify(p)); } catch (e) {}
    window.dispatchEvent(new CustomEvent("nexotis:pref", { detail: p }));
    return p;
  }

  window.Tema = {
    PRESET: PRESET, BAWAAN: BAWAAN, turunkan: turunkan, variabel: variabel,
    terapkan: terapkan, baca: baca, simpan: simpan, pref: pref, setPref: setPref
  };

  terapkan(baca());
})();
