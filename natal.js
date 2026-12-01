(function () {
  "use strict";

  var CONFIG = {
    target: Date.UTC(2026, 11, 31, 17, 0, 0),
    tahun: 2027,
    musikUrl: "https://youtu.be/mzAwKKRGXSk?si=8XbAM9r7x6EFEWFJ",
    musikVolume: 50
  };

  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var LS = "natal-v1";
  var st = {};
  try { st = JSON.parse(localStorage.getItem(LS) || "{}"); } catch (e) {}
  function save() { try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) {} }

  function pref() {
    if (window.Tema && Tema.pref) return Tema.pref();
    return { musik: true, countdown: true, detik: true, hias: true };
  }

  var css = [
    ":root{--gold:#c79a2e}",
    ".nt-lights{position:fixed;top:0;left:0;right:0;height:26px;z-index:60;pointer-events:none;display:flex;justify-content:space-around;overflow:hidden}",
    ".nt-lights::before{content:'';position:absolute;left:-2%;right:-2%;top:-14px;height:24px;border-bottom:2px solid #39424f;border-radius:0 0 50% 50%/0 0 100% 100%}",
    ".nt-lights i{position:relative;top:6px;width:9px;height:13px;border-radius:50% 50% 55% 55%;background:var(--c);box-shadow:0 0 8px 1px var(--c);animation:ntb 1.8s ease-in-out infinite;animation-delay:var(--d)}",
    ".nt-lights i::before{content:'';position:absolute;left:2px;top:-4px;width:5px;height:5px;background:#39424f;border-radius:1px}",
    "@keyframes ntb{50%{opacity:.35;box-shadow:0 0 2px 0 var(--c)}}",
    "body.nt-on{padding-top:14px}",
    "body.nt-on .sidebar{padding-top:34px}",
    "@media(min-width:981px){body.has-sb .nt-cd{left:calc(var(--sb-w,268px) + 14px)}}",
    "#nt-snow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:70}",
    ".nt-cd{position:fixed;left:14px;bottom:14px;z-index:80;background:var(--sb-bg);color:var(--sb-strong);border:1px solid var(--red);border-radius:2px;padding:9px 12px 10px;font-family:var(--f-disp,sans-serif);box-shadow:0 4px 14px #0004;max-width:calc(100vw - 90px)}",
    ".nt-cd small{display:flex;justify-content:space-between;gap:12px;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--red-light);cursor:pointer;user-select:none}",
    ".nt-cd .t{display:flex;gap:10px;margin-top:4px}",
    ".nt-cd .t div{text-align:center;min-width:34px}",
    ".nt-cd b{display:block;font-size:26px;line-height:1;font-weight:700;font-variant-numeric:tabular-nums}",
    ".nt-cd em{font-style:normal;font-size:10px;letter-spacing:.1em;text-transform:uppercase;opacity:.7}",
    ".nt-cd.min .t{display:none}",
    ".nt-cd.no-s .ds{display:none}",
    ".nt-cd.done b{font-size:22px}",
    "#nt-yt{position:fixed;left:-9999px;top:0;width:200px;height:200px}",
    "@media(max-width:520px){.nt-cd{left:8px;bottom:8px;padding:7px 9px}.nt-cd b{font-size:20px}.nt-cd .t{gap:6px}}",
    "@media(prefers-reduced-motion:reduce){.nt-lights i{animation:none}}"
  ].join("\n");
  var s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }

  function init() {
    var lights = el("div", "nt-lights"); lights.setAttribute("aria-hidden", "true");
    var cols = ["#d9322f", "#e7b73a", "#2f9e5b", "#3b82c4"];
    var n = Math.max(10, Math.round(innerWidth / 70));
    for (var i = 0; i < n; i++) { var b = el("i"); b.style.setProperty("--c", cols[i % 4]); b.style.setProperty("--d", (i % 5) * 0.35 + "s"); lights.appendChild(b); }
    document.body.appendChild(lights);

    var cd = el("div", "nt-cd" + (st.cdMin ? " min" : ""));
    cd.innerHTML = "<small><span id=nt-lb>Menuju Tahun Baru " + CONFIG.tahun + "</span><span id=nt-tg>" + (st.cdMin ? "+" : "&minus;") + "</span></small>" +
      "<div class=t><div><b id=nt-d>0</b><em>hari</em></div><div><b id=nt-h>00</b><em>jam</em></div><div><b id=nt-m>00</b><em>menit</em></div><div class=ds><b id=nt-s>00</b><em>detik</em></div></div>";
    document.body.appendChild(cd);
    cd.querySelector("small").onclick = function () {
      cd.classList.toggle("min"); st.cdMin = cd.classList.contains("min"); cd.querySelector("#nt-tg").innerHTML = st.cdMin ? "+" : "&minus;"; save();
    };
    var $ = function (id) { return cd.querySelector("#nt-" + id); }, fired = false;
    function p2(x) { return x < 10 ? "0" + x : "" + x; }
    function tick() {
      var diff = CONFIG.target - Date.now();
      if (diff <= 0) {
        if (Date.now() - CONFIG.target > 36 * 3600e3) { cd.dataset.habis = "1"; cd.style.display = "none"; return; }
        cd.classList.add("done"); cd.querySelector(".t").innerHTML = "<b>Selamat Tahun Baru " + CONFIG.tahun + "!</b>";
        $("lb").textContent = "Happy New Year";
        if (!fired) { fired = true; if (!reduce && pref().hias) fireworks(); }
        return;
      }
      var t = Math.floor(diff / 1000);
      $("d").textContent = Math.floor(t / 86400); $("h").textContent = p2(Math.floor(t % 86400 / 3600));
      $("m").textContent = p2(Math.floor(t % 3600 / 60)); $("s").textContent = p2(t % 60);
    }
    tick(); setInterval(tick, 1000);

    var cv = el("canvas"); cv.id = "nt-snow"; cv.setAttribute("aria-hidden", "true"); document.body.appendChild(cv);
    var ctx = cv.getContext("2d"), W, H, flakes = [], sparks = [], raf = 0;
    function size() { W = cv.width = innerWidth; H = cv.height = innerHeight; }
    size(); addEventListener("resize", size);
    var count = innerWidth < 600 ? 28 : 55;
    for (var k = 0; k < count; k++) flakes.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2.2 + 0.8, v: Math.random() * 0.8 + 0.4, p: Math.random() * 6 });
    function frame() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "rgba(255,255,255,.92)";
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i]; f.y += f.v; f.p += 0.015; f.x += Math.sin(f.p) * 0.4;
        if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.3); ctx.fill();
      }
      for (var j = sparks.length - 1; j >= 0; j--) {
        var q = sparks[j]; q.x += q.vx; q.y += q.vy; q.vy += 0.04; q.a -= 0.012;
        if (q.a <= 0) { sparks.splice(j, 1); continue; }
        ctx.globalAlpha = q.a; ctx.fillStyle = q.c; ctx.fillRect(q.x, q.y, 2.5, 2.5);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    function fireworks() {
      var colors = ["#ffd35a", "#ff5d5d", "#62d98a", "#ffffff", "#6cb8ff"], bursts = 0;
      if (!raf && !reduce) frame();
      var iv = setInterval(function () {
        var cx = Math.random() * W * 0.8 + W * 0.1, cy = Math.random() * H * 0.4 + 40, c = colors[bursts % 5];
        for (var a = 0; a < 46; a++) { var ang = Math.random() * 6.28, sp = Math.random() * 3 + 1; sparks.push({ x: cx, y: cy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, a: 1, c: c }); }
        if (++bursts > 14) clearInterval(iv);
      }, 450);
    }
    function salju(on) {
      if (on && !reduce && !document.hidden) { if (!raf) frame(); }
      else { cancelAnimationFrame(raf); raf = 0; }
    }
    document.addEventListener("visibilitychange", function () { salju(pref().hias); });

    var URLM = CONFIG.musikUrl, VOL = Math.max(0, Math.min(100, CONFIG.musikVolume));
    var POSKEY = "natal-pos:" + URLM;
    var audio = new Audio(); audio.preload = "auto"; audio.loop = true;
    var yt = null, playing = false, started = false;

    function savedPos() { try { return Math.max(0, parseFloat(localStorage.getItem(POSKEY)) || 0); } catch (e) { return 0; } }
    function savePos(t) { try { if (t > 0 && isFinite(t)) localStorage.setItem(POSKEY, String(t)); } catch (e) {} }
    function curTime() {
      try { if (yt && yt.getCurrentTime) return yt.getCurrentTime(); } catch (e) {}
      return audio.currentTime || 0;
    }
    function ytId(u) {
      var m = u.match(/[?&]v=([\w-]{11})/) || u.match(/youtu\.be\/([\w-]{11})/) || u.match(/(?:embed|shorts|live)\/([\w-]{11})/);
      var l = u.match(/[?&]list=([\w-]+)/);
      return { v: m && m[1], l: l && l[1], is: /youtu\.?be/.test(u) };
    }
    function loadYT(cb) {
      if (window.YT && YT.Player) return cb();
      if (!document.getElementById("nt-ytapi")) { var t = document.createElement("script"); t.id = "nt-ytapi"; t.src = "https://www.youtube.com/iframe_api"; document.head.appendChild(t); }
      var old = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = function () { if (old) old(); cb(); };
    }
    function setVol() {
      audio.volume = VOL / 100; audio.muted = false;
      if (yt && yt.setVolume) try { yt.setVolume(VOL); yt.unMute(); } catch (e) {}
    }
    function state(on) { playing = on; }

    function start() {
      if (started || !URLM) return; started = true;
      var id = ytId(URLM), pos = savedPos();
      if (id.is) {
        if (!id.v && !id.l) return state(false);
        loadYT(function () {
          var h = document.getElementById("nt-yt") || document.body.appendChild(el("div")); h.id = "nt-yt"; h.innerHTML = "<div id=nt-ytp></div>";
          var pv = { autoplay: 1, playsinline: 1, controls: 0, start: Math.floor(pos) };
          if (id.l) { pv.listType = "playlist"; pv.list = id.l; pv.loop = 1; }
          yt = new YT.Player("nt-ytp", {
            width: 200, height: 200, videoId: id.v || undefined, playerVars: pv,
            events: {
              onReady: function (e) { setVol(); if (pref().musik) e.target.playVideo(); else e.target.pauseVideo(); },
              onStateChange: function (e) {
                if (e.data === 1) { state(true); if (!pref().musik) e.target.pauseVideo(); }
                else if (e.data === 2) state(false);
                else if (e.data === 0 && !id.l) { e.target.seekTo(0); if (pref().musik) e.target.playVideo(); }
              },
              onError: function () { state(false); }
            }
          });
        });
      } else {
        audio.src = URLM; setVol();
        audio.addEventListener("loadedmetadata", function () {
          if (pos > 0 && (!isFinite(audio.duration) || pos < audio.duration - 1)) { try { audio.currentTime = pos; } catch (e) {} }
        }, { once: true });
        audio.play().then(function () { state(true); }).catch(function () { state(false); });
      }
    }
    audio.onerror = function () { if (audio.src) state(false); };

    setInterval(function () { if (playing) savePos(curTime()); }, 1000);
    addEventListener("pagehide", function () { savePos(curTime()); });
    document.addEventListener("visibilitychange", function () { if (document.hidden) savePos(curTime()); });

    function lanjut() {
      if (!started) return start();
      if (playing) return;
      if (yt && yt.playVideo) { try { yt.playVideo(); } catch (e) {} }
      else if (audio.src) audio.play().then(function () { state(true); }).catch(function () {});
    }
    function jeda() {
      savePos(curTime());
      try { if (yt && yt.pauseVideo) yt.pauseVideo(); } catch (e) {}
      try { audio.pause(); } catch (e) {}
      state(false);
    }
    function musik(on) {
      if (!URLM) return;
      if (on) lanjut(); else jeda();
    }
    function bukaKunci() {
      document.removeEventListener("pointerdown", bukaKunci); document.removeEventListener("keydown", bukaKunci);
      if (pref().musik) lanjut();
    }
    document.addEventListener("pointerdown", bukaKunci); document.addEventListener("keydown", bukaKunci);

    function terapkan() {
      var p = pref();
      document.body.classList.toggle("nt-on", !!p.hias);
      lights.style.display = p.hias ? "" : "none";
      cv.style.display = p.hias ? "" : "none";
      salju(!!p.hias);
      cd.style.display = (p.countdown && !cd.dataset.habis) ? "" : "none";
      cd.classList.toggle("no-s", !p.detik);
      musik(!!p.musik);
    }
    window.addEventListener("nexotis:pref", terapkan);
    terapkan();
  }
  if (document.body) init(); else document.addEventListener("DOMContentLoaded", init);
})();
