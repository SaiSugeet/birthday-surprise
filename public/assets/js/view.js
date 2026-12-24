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

  // Declared up here (not lower down) so the preview boot, which calls
  // renderAfter() before the rest of this file runs, isn't reset to null.
  var DATA = null;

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
  function showDemoBanner(code) {
    var n = document.createElement("div");
    n.setAttribute("role", "note");
    n.style.cssText = "position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:80;background:rgba(59,35,40,.92);color:#fff;font:600 12.5px/1.3 system-ui,sans-serif;padding:7px 12px;border-radius:999px;box-shadow:0 6px 18px rgba(0,0,0,.25);white-space:nowrap";
    n.innerHTML = "Preview — secret code is <b>" + (code || "1234") + "</b>";
    var x = document.createElement("button");
    x.textContent = "\u2715"; x.setAttribute("aria-label", "Dismiss");
    x.style.cssText = "margin-left:6px;background:none;border:none;color:#f0b6e0;cursor:pointer;font-size:14px;vertical-align:middle";
    x.addEventListener("click", function () { n.remove(); });
    n.appendChild(x); document.body.appendChild(n);
  }

  /* ---------- Boot ---------- */
  if (CFG.mode === "preview") {
    if (!CFG.data) { fail("Preview data wasn't found. Go back and press Preview again."); return; }
    fillLock(CFG.data);
    showViewer();
    if (new URLSearchParams(location.search).get("demo") === "1") showDemoBanner(CFG.code);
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
      dots.classList.remove("checking");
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
      if (entry.length === 4) {
        busy = true;                        // instant feedback, lock further taps
        dots.classList.add("checking");
        lockedMsg.textContent = "Opening your surprise…";
        setTimeout(submit, 90);
      }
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
    if (!DATA) DATA = {};
    setupReveals(); setupCake();
    setupStack(DATA.moments || []);
    setupAlbum(DATA.album || []);
    setupLetter();
    setupFinal();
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
    gsap.set(["#scroll-cake .ck-l1", "#scroll-cake .ck-l2", "#scroll-cake .ck-l3", "#scroll-cake .ck-drip", "#scroll-cake .ck-drip2"],
      { transformOrigin: "center bottom" });
    gsap.set("#scroll-cake .ck-deco", { opacity: 0 });
    gsap.timeline({ scrollTrigger: { trigger: "#screen-cake", start: "top 70%" } })
      .from("#scroll-cake .ck-plate", { scaleX: 0, duration: .4, ease: "back.out(1.6)", transformOrigin: "center" })
      .from("#scroll-cake .ck-l1", { scaleY: 0, opacity: 0, duration: .42, ease: "back.out(1.4)" })
      .from("#scroll-cake .ck-l2", { scaleY: 0, opacity: 0, duration: .42, ease: "back.out(1.4)" })
      .from("#scroll-cake .ck-l3", { scaleY: 0, opacity: 0, duration: .42, ease: "back.out(1.4)" })
      .from("#scroll-cake .ck-drip", { scaleY: 0, opacity: 0, duration: .3 }, "-=.12")
      .from("#scroll-cake .ck-drip2", { scaleY: 0, opacity: 0, duration: .3 }, "-=.18")
      .to("#scroll-cake .ck-deco", { opacity: 1, duration: .4 }, "-=.1")
      .from("#scroll-cake .ck-cherry", { y: -60, opacity: 0, duration: .5, ease: "bounce.out" }, "-=.1");
    // party poppers when the Make-a-Wish screen arrives
    if (window.ScrollTrigger) {
      ScrollTrigger.create({ trigger: "#screen-cake", start: "top 62%", once: true, onEnter: partyPoppers });
    }
  }

  /* ---------- Moments stack ----------
     Each card is sized to its own photo's shape: thin borders, the photo
     filling ~90%, a ~10% caption strip. Nothing is cropped or stretched. */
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
    function baseTransform(depth) {
      var rot = depth ? (depth % 2 ? 3 : -3) : 0;
      return "translate(-50%,-50%) rotate(" + rot + "deg) translateY(" + depth * 4 + "px) scale(" + (1 - depth * 0.03) + ")";
    }
    // Fit a photo (pw×ph) into the stack box; return card + image pixel sizes.
    function fit(pw, ph) {
      var box = stack.getBoundingClientRect();
      var sideB = 7, topB = 7;
      var availW = box.width - sideB * 2;
      var availH = box.height * 0.86 - topB;   // leave room for the caption strip
      var ratio = (pw && ph) ? pw / ph : 1;
      var dispW = availW, dispH = dispW / ratio;
      if (dispH > availH) { dispH = availH; dispW = dispH * ratio; }
      var capH = Math.max(28, Math.round(dispH * 0.12));
      return { sideB: sideB, topB: topB, dispW: Math.round(dispW), dispH: Math.round(dispH), capH: capH,
        cardW: Math.round(dispW) + sideB * 2, cardH: Math.round(dispH) + topB + capH };
    }
    function sizeCard(card, img, cap, pw, ph) {
      var f = fit(pw, ph);
      card.style.width = f.cardW + "px"; card.style.height = f.cardH + "px";
      img.style.left = f.sideB + "px"; img.style.top = f.topB + "px";
      img.style.width = f.dispW + "px"; img.style.height = f.dispH + "px";
      cap.style.height = f.capH + "px";
    }
    function render() {
      stack.innerHTML = "";
      for (var i = order.length - 1; i >= 0; i--) {
        var m = moments[order[i]], depth = i;
        var card = document.createElement("div");
        card.className = "card";
        card._base = baseTransform(depth);
        card.style.transform = card._base;
        card.style.zIndex = String(order.length - depth);
        var img = document.createElement("img");
        img.loading = "lazy"; img.decoding = "async";
        img.alt = "A favourite moment" + (m.caption ? ": " + m.caption : "");
        var cap = document.createElement("span"); cap.className = "cap"; cap.textContent = m.caption || "";
        (function (c, im, cp, mm) {
          // size from stored dimensions if we have them, then confirm on load
          if (mm.w && mm.h) sizeCard(c, im, cp, mm.w, mm.h);
          im.onload = function () { sizeCard(c, im, cp, im.naturalWidth || mm.w, im.naturalHeight || mm.h); };
          im.onerror = function () { im.style.visibility = "hidden"; };
          im.src = mm.url;
        })(card, img, cap, m);
        card.appendChild(img); card.appendChild(cap);
        stack.appendChild(card);
      }
      markDots(); attachTop();
    }
    function cycle() { order.push(order.shift()); render(); }
    function attachTop() {
      var top = stack.lastElementChild; if (!top) return;
      var base = top._base, startX = 0, dx = 0, dragging = false;
      top.addEventListener("pointerdown", function (e) { dragging = true; startX = e.clientX; dx = 0; top.style.transition = "none"; top.setPointerCapture(e.pointerId); });
      top.addEventListener("pointermove", function (e) { if (!dragging) return; dx = e.clientX - startX; top.style.transform = "translate(-50%,-50%) translateX(" + dx + "px) rotate(" + dx / 18 + "deg)"; });
      function end() {
        if (!dragging) return; dragging = false; top.style.transition = "transform .4s ease";
        if (Math.abs(dx) > 70) { top.style.transform = "translate(-50%,-50%) translateX(" + (dx > 0 ? 520 : -520) + "px) rotate(" + (dx > 0 ? 40 : -40) + "deg)"; setTimeout(cycle, 260); }
        else top.style.transform = base;
      }
      top.addEventListener("pointerup", end);
      top.addEventListener("pointercancel", end);
      top.addEventListener("click", function () { if (Math.abs(dx) < 6) cycle(); });
    }
    nextBtn.addEventListener("click", cycle);
    var rz; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(render, 200); });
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
      var img = document.createElement("img");
      img.loading = "lazy"; img.decoding = "async";
      img.src = p.url; img.alt = "Album photo" + (p.caption ? ": " + p.caption : "");
      img.onerror = function () { this.style.visibility = "hidden"; };
      var cap = document.createElement("span"); cap.className = "cap"; cap.textContent = p.caption || "";
      el.appendChild(img); el.appendChild(cap); book.appendChild(el); pages.push(el);
    });
    var idx = 0;
    function update() {
      // Keep each page's stacking order fixed (highest for the first page). A
      // flipped page is invisible (its back face is hidden), so it never covers
      // the page behind it; this keeps the page being turned above the one it
      // reveals, so the flip animates on EVERY turn, forward and back.
      pages.forEach(function (el, i) { el.classList.toggle("flipped", i < idx); el.style.zIndex = String(album.length - i); });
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
    var area = $("#letter-area"), env = $("#envelope"), hint = $("#seal-hint"); if (!area || !env) return;
    var opened = false;
    function open() {
      if (opened) return; opened = true;
      area.classList.add("open");        // moves envelope down + slides the sheet out in front
      if (hint) hint.textContent = "";
      env.setAttribute("aria-label", "Letter opened.");
    }
    env.addEventListener("click", open);
    env.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  }

  /* ---------- Final: heart -> cake -> message (automatic) ---------- */
  function setupFinal() {
    var heart = $("#big-heart"), stageHeart = $("#stage-heart"), stageCake = $("#stage-cake"),
        stageMsg = $("#stage-message"), candleCake = $("#candle-cake"), heartHint = $("#heart-hint");
    if (!heart) return;
    var done = false;
    function tapHeart() {
      if (done) return; done = true; if (heartHint) heartHint.textContent = "";
      if (reduceMotion) { showCake(); return; }
      heart.classList.add("beat");                 // CSS "beat" pulses twice
      setTimeout(function () {
        burstPetals(heart);                        // the heart bursts
        if (hasGSAP) gsap.to(stageHeart, { autoAlpha: 0, scale: .6, duration: .45, onComplete: showCake });
        else showCake();
      }, 1150);
    }
    heart.addEventListener("click", tapHeart);
    heart.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tapHeart(); } });

    function showCake() {
      stageHeart.classList.add("hidden");
      stageCake.classList.remove("hidden");
      candleCake.innerHTML = cakeSVG();
      if (hasGSAP && !reduceMotion) {
        gsap.from("#candle-cake svg", { opacity: 0, y: 22, scale: .9, duration: .55, ease: "back.out(1.4)",
          transformOrigin: "center bottom" });
        setTimeout(finish, 1500);                  // then the message appears on its own
      } else {
        finish();
      }
    }
    function finish() {
      confettiBurst();
      stageMsg.classList.remove("hidden");
      if (hasGSAP && !reduceMotion) gsap.from(stageMsg, { opacity: 0, y: 24, duration: .8 });
    }
  }

  // A fixed, neat cake: a row of lit candles that fills (but doesn't exceed)
  // the top tier, with a cherry on top. No tapping.
  function cakeSVG() {
    var xs = [106, 126, 146, 174, 194, 214], baseY = 110, candleH = 36, candleW = 8;
    var cols = ["#C4083A", "#E79AD0", "#E6B54A"];
    var candles = "", flames = "";
    for (var i = 0; i < xs.length; i++) {
      var x = xs[i];
      candles += '<rect x="' + (x - candleW / 2) + '" y="' + (baseY - candleH) + '" width="' + candleW + '" height="' + candleH + '" rx="3" fill="' + cols[i % cols.length] + '"/>' +
        '<rect x="' + (x - candleW / 2) + '" y="' + (baseY - candleH) + '" width="' + candleW + '" height="6" rx="3" fill="#fff" opacity=".5"/>';
      flames += '<g class="flame lit" transform="translate(' + x + ',' + (baseY - candleH) + ')">' +
        '<ellipse class="fire" cx="0" cy="-9" rx="5" ry="11" fill="#ffb21e"/>' +
        '<ellipse class="fire" cx="0" cy="-9" rx="2.4" ry="6.5" fill="#ffe8a8"/></g>';
    }
    return '<svg viewBox="0 0 320 300" aria-hidden="true">' +
      candles +
      '<ellipse cx="160" cy="276" rx="132" ry="17" fill="#e7dccf"/>' +
      '<rect x="46" y="196" width="228" height="76" rx="14" fill="#f4d4a6"/>' +
      '<rect x="68" y="150" width="184" height="54" rx="13" fill="#fff6e8"/>' +
      '<rect x="92" y="110" width="136" height="48" rx="13" fill="#f6d2e0"/>' +
      '<path d="M46 204c15 0 15 16 30 16s15-16 30-16 15 16 30 16 15-16 30-16 15 16 30 16 15-16 30-16 15 16 28 16v-12H46Z" fill="#fff" opacity=".94"/>' +
      '<path d="M68 158c12 0 12 13 24 13s12-13 24-13 12 13 24 13 12-13 24-13 12 13 22 13v-10H68Z" fill="#fff" opacity=".94"/>' +
      flames +
      '<g><path d="M160 102c4-10 13-12 20-9" stroke="#6e8f5a" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<circle cx="160" cy="118" r="13.5" fill="#c4083a"/><circle cx="155.5" cy="113.5" r="3.6" fill="#fff" opacity=".65"/></g>' +
      '</svg>';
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

  // Party poppers: both bottom corners shoot confetti + curly streamers up and inward.
  function partyPoppers() {
    if (reduceMotion || !hasGSAP) return;
    var W = window.innerWidth, H = window.innerHeight;
    [{ x: 10, dir: 1 }, { x: W - 10, dir: -1 }].forEach(function (src) {
      for (var i = 0; i < 30; i++) (function () {
        var b = document.createElement("i"); b.className = "confetti-bit";
        b.style.background = FX[Math.floor(Math.random() * FX.length)];
        b.style.left = src.x + "px"; b.style.top = (H - 8) + "px"; fx.appendChild(b);
        gsap.to(b, { x: src.dir * (120 + Math.random() * 360), y: -(140 + Math.random() * 300),
          rotation: Math.random() * 720 - 360, duration: 1.1 + Math.random() * .7, ease: "power2.out",
          onComplete: function () {
            gsap.to(b, { y: "+=" + (H + 120), x: "+=" + (src.dir * 40), rotation: "+=180", opacity: 0,
              duration: 1.6 + Math.random(), ease: "power1.in", onComplete: function () { b.remove(); } });
          } });
      })();
      for (var j = 0; j < 10; j++) (function () {
        var s = document.createElement("i"); s.className = "streamer-bit";
        s.style.background = FX[Math.floor(Math.random() * FX.length)];
        s.style.left = src.x + "px"; s.style.top = (H - 8) + "px"; fx.appendChild(s);
        gsap.to(s, { x: src.dir * (90 + Math.random() * 300), y: -(120 + Math.random() * 240),
          rotation: Math.random() * 540 - 270, duration: 1 + Math.random() * .6, ease: "power2.out",
          onComplete: function () {
            gsap.to(s, { y: "+=" + (H + 100), rotation: "+=120", opacity: 0,
              duration: 1.8 + Math.random(), ease: "power1.in", onComplete: function () { s.remove(); } });
          } });
      })();
    });
  }
})();
