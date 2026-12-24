/* ============================================================
   Live viewer. Two modes:
   - live:    /w/<id>  — teaser + code unlock via the API
   - preview: view.html?preview=1 — renders the creator's own
              entered content from sessionStorage (no server)
   ============================================================ */
(function () {
  "use strict";
  document.documentElement.classList.remove("no-js");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGSAP = typeof window.gsap !== "undefined";
  if (hasGSAP && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function setSlots(name, value) {
    $$('[data-slot="' + name + '"]').forEach(function (el) { el.textContent = value; });
  }
  function labelsFor(rel) {
    return { albumTitle: "Our Little Album", albumEyebrow: "turn the pages of us",
      momentsTitle: "Moments With You", finalSign: "with love" };
  }

  /* ---------- Mode detection ---------- */
  var CFG = (function () {
    var params = new URLSearchParams(location.search);
    if (params.get("preview") === "1") {
      var raw = null;
      try { raw = JSON.parse(sessionStorage.getItem("bsPreview") || "null"); } catch (e) {}
      return { mode: "preview", data: raw && raw.data, code: raw && raw.code };
    }
    var parts = location.pathname.split("/").filter(Boolean);
    return { mode: "live", id: parts[parts.length - 1] };
  })();

  var boot = $("#boot"), bootMsg = $("#boot-msg"), viewer = $("#viewer");
  function fail(msg) { bootMsg.textContent = msg; }
  function showViewer() { boot.hidden = true; boot.style.display = "none"; viewer.hidden = false; }

  /* ---------- Boot ---------- */
  if (CFG.mode === "preview") {
    if (!CFG.data) { fail("Preview data wasn't found. Go back and press Preview again."); return; }
    fillLock(CFG.data);
    showViewer();
    renderAfter(CFG.data);
    startLock(function (code) {
      return Promise.resolve(code === String(CFG.code) ? { status: "ok" } : { status: "wrong" });
    });
  } else {
    if (!CFG.id) { fail("This surprise could not be found."); return; }
    fetch("/api/wishes/" + encodeURIComponent(CFG.id) + "/teaser")
      .then(function (r) { if (!r.ok) throw new Error("nf"); return r.json(); })
      .then(function (t) {
        fillLock({ name: t.name, hero: t.hero, relationship: t.relationship });
        showViewer();
        startLock(function (code) {
          return fetch("/api/wishes/" + encodeURIComponent(CFG.id) + "/unlock", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code: code }),
          }).then(function (r) { return r.json().then(function (b) { b._http = r.status; return b; }); })
            .then(function (b) {
              if (b.status === "ok") renderAfter(b.wish);
              return b;
            });
        });
      })
      .catch(function () { fail("This surprise could not be found."); });
  }

  /* ---------- Fill the lock screen ---------- */
  function fillLock(d) {
    setSlots("name", d.name || "");
    var img = $("#lock-photo");
    if (d.hero) { img.src = d.hero; img.alt = "A photo of " + (d.name || "the birthday person"); }
    else { img.remove(); }
  }

  /* ============================================================
     Lock screen keypad (verify is injected per mode)
     ============================================================ */
  function startLock(verify) {
    var entry = "", locked = false, busy = false;
    var dotsEls = $$("#dots span"), dots = $("#dots");
    var pad = $("#keypad"), polaroid = $("#lock-polaroid");
    var lockedMsg = $("#locked-msg");

    function render() {
      dotsEls.forEach(function (d, i) { d.classList.toggle("filled", i < entry.length); });
      dots.setAttribute("aria-label", "Code entry, " + entry.length + " of 4 digits");
    }
    function shakeClear(msg) {
      polaroid.classList.add("shake"); dots.classList.add("shake");
      setTimeout(function () { polaroid.classList.remove("shake"); dots.classList.remove("shake"); }, 450);
      entry = ""; render();
      lockedMsg.textContent = msg || "";
    }
    function submit() {
      busy = true;
      verify(entry).then(function (res) {
        busy = false;
        if (res.status === "ok") { entry = ""; unlock(); }
        else if (res.status === "locked") { locked = true; shakeClear("Please wait 15 minutes and try again."); }
        else if (res.status === "notfound") { shakeClear("This surprise could not be found."); }
        else { shakeClear(res.remaining != null && res.remaining <= 2 ? "Not quite — " + res.remaining + " tries left." : ""); }
      }).catch(function () { busy = false; shakeClear("Please try again in a moment."); });
    }
    function push(k) {
      if (locked || busy) return;
      if (k === "back") { entry = entry.slice(0, -1); render(); return; }
      if (entry.length >= 4) return;
      entry += k; render();
      if (entry.length === 4) setTimeout(submit, 140);
    }
    pad.addEventListener("click", function (e) {
      var b = e.target.closest("[data-k]"); if (b) push(b.getAttribute("data-k"));
    });
    document.addEventListener("keydown", function (e) {
      if ($("#screen-lock").style.display === "none") return;
      if (e.key >= "0" && e.key <= "9") push(e.key);
      else if (e.key === "Backspace") { e.preventDefault(); push("back"); }
    });
    render();

    function unlock() {
      $("#after-lock").hidden = false;
      initAfterLock();
      var lockEl = $("#screen-lock");
      function settle() {
        lockEl.style.display = "none";
        window.scrollTo(0, 0);
        if (hasGSAP && window.ScrollTrigger) ScrollTrigger.refresh();
        $$("#screen-greet .reveal").forEach(function (el) {
          el.classList.add("revealed");
          if (hasGSAP) gsap.set(el, { opacity: 1, y: 0, clearProps: "transform" });
        });
        $("#screen-greet").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
      }
      if (hasGSAP && !reduceMotion) gsap.to(lockEl, { autoAlpha: 0, duration: .5, onComplete: settle });
      else settle();
    }
  }

  /* ============================================================
     Render screens 2–7 from data
     ============================================================ */
  var DATA = null;
  function renderAfter(d) {
    DATA = d;
    var labels = d.labels || labelsFor(d.relationship);
    setSlots("name", d.name || "");
    setSlots("momentsTitle", labels.momentsTitle);
    setSlots("albumTitle", labels.albumTitle);
    setSlots("albumEyebrow", labels.albumEyebrow);
    setSlots("finalSign", labels.finalSign);
    setSlots("salut", "Dear " + (d.name || "you") + ",");

    var g = $('[data-slot="greeting"]');
    if (d.greeting && d.greeting.trim()) { g.textContent = d.greeting; g.hidden = false; } else { g.hidden = true; }
    $('[data-slot="letter"]').textContent = d.letter || "";
    var fm = $('[data-slot="finalMessage"]');
    if (d.finalMessage && d.finalMessage.trim()) { fm.textContent = d.finalMessage; fm.hidden = false; } else { fm.hidden = true; }
  }

  /* ---------- after-lock wiring (once) ---------- */
  var afterInit = false;
  function initAfterLock() {
    if (afterInit) return; afterInit = true;
    setupReveals(); setupCake();
    setupStack(DATA.moments || []);
    setupAlbum(DATA.album || []);
    setupLetter();
    setupFinal(DATA.candleCount || 5);
    if (hasGSAP && window.ScrollTrigger) ScrollTrigger.refresh();
  }

  function setupReveals() {
    var items = $$(".reveal");
    if (!hasGSAP || reduceMotion) { items.forEach(function (el) { el.classList.add("revealed"); }); return; }
    items.forEach(function (el) {
      gsap.to(el, { opacity: 1, y: 0, duration: .8, ease: "power2.out",
        scrollTrigger: { trigger: el, start: "top 85%" } });
    });
  }

  function setupCake() {
    if (!hasGSAP || reduceMotion) return;
    gsap.set(["#scroll-cake .ck-l1", "#scroll-cake .ck-l2", "#scroll-cake .ck-l3", "#scroll-cake .ck-drip"],
      { transformOrigin: "center bottom" });
    gsap.timeline({ scrollTrigger: { trigger: "#screen-cake", start: "top 70%" } })
      .from("#scroll-cake .ck-plate", { scaleX: 0, duration: .4, ease: "back.out(1.6)", transformOrigin: "center" })
      .from("#scroll-cake .ck-l1", { scaleY: 0, opacity: 0, duration: .45, ease: "back.out(1.4)" })
      .from("#scroll-cake .ck-l2", { scaleY: 0, opacity: 0, duration: .45, ease: "back.out(1.4)" })
      .from("#scroll-cake .ck-l3", { scaleY: 0, opacity: 0, duration: .45, ease: "back.out(1.4)" })
      .from("#scroll-cake .ck-drip", { scaleY: 0, opacity: 0, duration: .35 }, "-=.1")
      .from("#scroll-cake .ck-cherry", { y: -60, opacity: 0, duration: .5, ease: "bounce.out" });
  }

  /* ---------- Moments stack ---------- */
  function setupStack(moments) {
    var stack = $("#stack"), dotsWrap = $("#stack-dots"), nextBtn = $("#stack-next");
    if (!moments.length) { $("#screen-moments").hidden = true; return; }
    var order = moments.map(function (_, i) { return i; });
    var useCount = moments.length > 8;
    function markDots() {
      if (useCount) { dotsWrap.innerHTML = '<span class="count-badge">' + (order[0] + 1) + " / " + moments.length + "</span>"; return; }
      $$("#stack-dots span").forEach(function (s, i) { s.classList.toggle("on", i === order[0]); });
    }
    function build() {
      if (!useCount) dotsWrap.innerHTML = moments.map(function () { return "<span></span>"; }).join("");
    }
    function render() {
      stack.innerHTML = "";
      for (var i = order.length - 1; i >= 0; i--) {
        var m = moments[order[i]], depth = i;
        var card = document.createElement("div");
        card.className = "card";
        card.style.transform = "rotate(" + (depth % 2 ? 3 : -3) * (depth ? 1 : 0) + "deg) translateY(" + depth * 3 + "px) scale(" + (1 - depth * 0.03) + ")";
        card.style.zIndex = String(order.length - depth);
        var img = document.createElement("img");
        img.src = m.url; img.alt = "A favourite moment" + (m.caption ? ": " + m.caption : "");
        img.onerror = function () { this.style.visibility = "hidden"; };
        var cap = document.createElement("span"); cap.className = "cap"; cap.textContent = m.caption || "";
        card.appendChild(img); card.appendChild(cap);
        stack.appendChild(card);
      }
      markDots(); attachTop();
    }
    function cycle() { order.push(order.shift()); render(); }
    function attachTop() {
      var top = stack.lastElementChild; if (!top) return;
      var startX = 0, dx = 0, dragging = false;
      top.addEventListener("pointerdown", function (e) { dragging = true; startX = e.clientX; dx = 0; top.style.transition = "none"; top.setPointerCapture(e.pointerId); });
      top.addEventListener("pointermove", function (e) { if (!dragging) return; dx = e.clientX - startX; top.style.transform = "translateX(" + dx + "px) rotate(" + dx / 18 + "deg)"; });
      function end() {
        if (!dragging) return; dragging = false; top.style.transition = "transform .4s ease";
        if (Math.abs(dx) > 70) { top.style.transform = "translateX(" + (dx > 0 ? 500 : -500) + "px) rotate(" + (dx > 0 ? 40 : -40) + "deg)"; setTimeout(cycle, 260); }
        else top.style.transform = "";
      }
      top.addEventListener("pointerup", end);
      top.addEventListener("pointercancel", end);
      top.addEventListener("click", function () { if (Math.abs(dx) < 6) cycle(); });
    }
    nextBtn.addEventListener("click", cycle);
    build(); render();
  }

  /* ---------- Album ---------- */
  function setupAlbum(album) {
    var book = $("#book"), count = $("#page-count"), prev = $("#page-prev"), next = $("#page-next");
    if (!album.length) { $("#screen-album").hidden = true; return; }
    var pages = [];
    album.forEach(function (p, i) {
      var el = document.createElement("div");
      el.className = "book__page"; el.style.zIndex = String(album.length - i);
      var img = document.createElement("img"); img.src = p.url; img.alt = "Album photo" + (p.caption ? ": " + p.caption : "");
      img.onerror = function () { this.style.visibility = "hidden"; };
      var cap = document.createElement("span"); cap.className = "cap"; cap.textContent = p.caption || "";
      el.appendChild(img); el.appendChild(cap); book.appendChild(el); pages.push(el);
    });
    var idx = 0;
    function update() {
      pages.forEach(function (el, i) { el.classList.toggle("flipped", i < idx); el.style.zIndex = i < idx ? String(i) : String(album.length - i); });
      count.textContent = Math.min(idx + 1, album.length) + " / " + album.length;
      prev.disabled = idx === 0; next.disabled = idx >= album.length - 1;
    }
    next.addEventListener("click", function () { if (idx < album.length - 1) { idx++; update(); } });
    prev.addEventListener("click", function () { if (idx > 0) { idx--; update(); } });
    var sx = 0, active = false;
    book.addEventListener("pointerdown", function (e) { active = true; sx = e.clientX; });
    book.addEventListener("pointerup", function (e) { if (!active) return; active = false; var d = e.clientX - sx; if (d < -50 && idx < album.length - 1) { idx++; update(); } else if (d > 50 && idx > 0) { idx--; update(); } });
    book.addEventListener("pointercancel", function () { active = false; });
    update();
  }

  /* ---------- Letter ---------- */
  function setupLetter() {
    var env = $("#envelope"), hint = $("#seal-hint"); if (!env) return;
    var opened = false;
    function open() { if (opened) return; opened = true; env.classList.add("open"); hint.textContent = ""; env.setAttribute("aria-label", "Letter opened."); }
    env.addEventListener("click", open);
    env.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  }

  /* ---------- Final: heart, candles, message ---------- */
  function setupFinal(CANDLES) {
    var heart = $("#big-heart"), stageHeart = $("#stage-heart"), stageCake = $("#stage-cake"),
        stageMsg = $("#stage-message"), candleCake = $("#candle-cake"), candlesLeft = $("#candles-left"),
        heartHint = $("#heart-hint");
    if (!heart) return;
    var done = false;
    function tapHeart() {
      if (done) return; done = true; heartHint.textContent = "";
      if (reduceMotion) { showCake(); return; }
      heart.classList.add("beat");
      setTimeout(function () {
        burstPetals(heart);
        if (hasGSAP) gsap.to(stageHeart, { autoAlpha: 0, scale: .6, duration: .4, onComplete: showCake });
        else showCake();
      }, 1100);
    }
    heart.addEventListener("click", tapHeart);
    heart.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tapHeart(); } });

    function showCake() { stageHeart.classList.add("hidden"); stageCake.classList.remove("hidden"); buildCandleCake(); }
    var lit = CANDLES;
    function updateLeft() { candlesLeft.textContent = lit + (lit === 1 ? " candle left" : " candles left"); }
    function buildCandleCake() {
      var w = 320, candleW = 10, gap = 14;
      var totalW = CANDLES * candleW + (CANDLES - 1) * gap, startX = (w - totalW) / 2;
      var candleHTML = "", flameHTML = "";
      for (var i = 0; i < CANDLES; i++) {
        var cx = startX + i * (candleW + gap), topY = 60;
        candleHTML += '<rect x="' + cx + '" y="' + topY + '" width="' + candleW + '" height="46" rx="3" fill="' + (i % 2 ? "#e79ad0" : "#f3b63c") + '"/>';
        var fx = cx + candleW / 2;
        flameHTML += '<g class="flame lit" data-i="' + i + '" tabindex="0" role="button" aria-label="Lit candle ' + (i + 1) + '. Tap to blow out." transform="translate(' + fx + ',' + (topY - 2) + ')">' +
          '<ellipse class="fire" cx="0" cy="-8" rx="5" ry="10" fill="#ffb21e"/>' +
          '<ellipse class="fire" cx="0" cy="-8" rx="2.4" ry="6" fill="#ffe08a"/>' +
          '<path class="smoke" d="M0 -14c6 -6 -6 -12 0 -20" stroke="#bbb" stroke-width="2" fill="none"/></g>';
      }
      candleCake.innerHTML = '<svg viewBox="0 0 320 260" aria-hidden="true">' +
        '<ellipse cx="160" cy="232" rx="130" ry="18" fill="#e7dccf"/>' +
        '<rect x="48" y="150" width="224" height="78" rx="12" fill="#f3ead7"/>' +
        '<rect x="66" y="104" width="188" height="56" rx="12" fill="#fff6e8"/>' + candleHTML +
        '<path d="M66 112c16 0 16 14 31 14s15-14 31-14 16 14 31 14 15-14 31-14 16 14 31 14v-14H66Z" fill="#fff" opacity=".9"/>' +
        '<g><circle cx="160" cy="150" r="10" fill="#c4083a"/><path d="M160 140c3-8 9-9 14-7" stroke="#6e8f5a" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>' +
        flameHTML + '</svg>';
      updateLeft();
      $$(".flame", candleCake).forEach(function (fl) {
        function blow() { if (fl.classList.contains("out")) return; fl.classList.remove("lit"); fl.classList.add("out"); lit--; updateLeft(); if (lit <= 0) setTimeout(finish, 500); }
        fl.addEventListener("click", blow);
        fl.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); blow(); } });
      });
    }
    function finish() {
      confettiBurst();
      stageMsg.classList.remove("hidden");
      if (hasGSAP && !reduceMotion) gsap.from(stageMsg, { opacity: 0, y: 24, duration: .8 });
    }
  }

  /* ---------- Particles ---------- */
  var fx = $("#fx");
  var FX = ["#C4083A", "#E79AD0", "#E6B54A", "#9E0029", "#fff", "#f0a6b4"];
  function confettiBurst() {
    if (reduceMotion || !hasGSAP) return;
    for (var i = 0; i < 90; i++) (function () {
      var b = document.createElement("i"); b.className = "confetti-bit";
      b.style.background = FX[Math.floor(Math.random() * FX.length)];
      b.style.left = (Math.random() * window.innerWidth) + "px"; b.style.top = "-20px";
      fx.appendChild(b);
      gsap.to(b, { x: (Math.random() - .5) * 240, y: window.innerHeight + 60, rotation: Math.random() * 720 - 360,
        duration: 2.4 + Math.random() * 1.6, ease: "power1.in", onComplete: function () { b.remove(); } });
    })();
  }
  function burstPetals(fromEl) {
    if (reduceMotion || !hasGSAP) return;
    var r = fromEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (var i = 0; i < 26; i++) (function () {
      var p = document.createElement("i"); p.className = "petal-bit";
      p.style.left = cx + "px"; p.style.top = cy + "px"; fx.appendChild(p);
      var ang = Math.random() * Math.PI * 2, dist = 120 + Math.random() * 180;
      gsap.to(p, { x: Math.cos(ang) * dist, y: Math.sin(ang) * dist + 120, rotation: Math.random() * 360,
        opacity: 0, duration: 1.6 + Math.random(), ease: "power1.out", onComplete: function () { p.remove(); } });
    })();
  }
})();
