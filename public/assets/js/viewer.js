/* ============================================================
   Birthday Surprise — viewer interactions (Phase 1 preview)
   Vanilla JS + GSAP ScrollTrigger. Degrades gracefully.
   ============================================================ */
(function () {
  "use strict";
  document.documentElement.classList.remove("no-js");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGSAP = typeof window.gsap !== "undefined";
  if (hasGSAP && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  /* ---------- Sample content (Phase 1 only) ---------- */
  var SECRET = "1234";
  var IMG = "assets/img/";
  var moments = [
    { src: IMG + "ph-portrait.svg", cap: "effortlessly you" },
    { src: IMG + "ph-cafe.svg",     cap: "our usual order" },
    { src: IMG + "ph-field.svg",    cap: "that spring afternoon" },
    { src: IMG + "ph-balloons.svg", cap: "you, mid-laugh" }
  ];
  var album = [
    { src: IMG + "ph-sunset.svg",  cap: "then there was us" },
    { src: IMG + "ph-garden.svg",  cap: "golden hour walks" },
    { src: IMG + "ph-field.svg",   cap: "no plans, best day" },
    { src: IMG + "ph-cafe.svg",    cap: "slow mornings" }
  ];
  var CANDLES = 5;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ============================================================
     SCREEN 1 — Secret code keypad
     ============================================================ */
  (function lockScreen() {
    var entry = "";
    var locked = false;
    var dotsEls = $$("#dots span");
    var dots = $("#dots");
    var pad = $("#keypad");
    var polaroid = $("#lock-polaroid");
    var lockedMsg = $("#locked-msg");
    var afterLock = $("#after-lock");
    var attempts = 0;

    function render() {
      dotsEls.forEach(function (d, i) { d.classList.toggle("filled", i < entry.length); });
      dots.setAttribute("aria-label", "Code entry, " + entry.length + " of 4 digits");
    }

    function wrong() {
      attempts++;
      polaroid.classList.add("shake");
      dots.classList.add("shake");
      setTimeout(function () { polaroid.classList.remove("shake"); dots.classList.remove("shake"); }, 450);
      entry = "";
      render();
      if (attempts >= 5) {
        locked = true;
        lockedMsg.textContent = "Please wait 15 minutes and try again.";
        // (Preview only — real lockout is enforced on the server in Phase 2.)
      } else {
        lockedMsg.textContent = "";
      }
    }

    function unlock() {
      // Reveal the rest of the surprise
      afterLock.hidden = false;
      initAfterLock();
      var lockEl = $("#screen-lock");

      function settle() {
        lockEl.style.display = "none";
        window.scrollTo(0, 0);
        // Layout just changed (lock removed) — recompute scroll positions,
        // then make sure the first screen is shown even if its trigger is stale.
        if (hasGSAP && window.ScrollTrigger) ScrollTrigger.refresh();
        revealGreeting();
        $("#screen-greet").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
      }

      if (hasGSAP && !reduceMotion) {
        gsap.to(lockEl, { autoAlpha: 0, duration: .5, onComplete: settle });
      } else {
        settle();
      }
    }

    function revealGreeting() {
      // The greeting is the landing view after unlock: reveal it directly
      // rather than wait for a scroll that may not come.
      $$("#screen-greet .reveal").forEach(function (el) {
        el.classList.add("revealed");
        if (hasGSAP) gsap.set(el, { opacity: 1, y: 0, clearProps: "transform" });
      });
    }

    function push(k) {
      if (locked) return;
      if (k === "back") { entry = entry.slice(0, -1); render(); return; }
      if (entry.length >= 4) return;
      entry += k;
      render();
      if (entry.length === 4) {
        if (entry === SECRET) { setTimeout(unlock, 180); }
        else { setTimeout(wrong, 120); }
      }
    }

    pad.addEventListener("click", function (e) {
      var b = e.target.closest("[data-k]");
      if (b) push(b.getAttribute("data-k"));
    });

    // Physical keyboard
    document.addEventListener("keydown", function (e) {
      if ($("#screen-lock").style.display === "none") return;
      if (e.key >= "0" && e.key <= "9") push(e.key);
      else if (e.key === "Backspace") { e.preventDefault(); push("back"); }
    });

    render();
  })();

  /* ============================================================
     After unlock — wire up screens 2–7 (runs once)
     ============================================================ */
  var afterInit = false;
  function initAfterLock() {
    if (afterInit) return; afterInit = true;
    setupReveals();
    setupCake();
    setupStack();
    setupAlbum();
    setupLetter();
    setupFinal();
    if (hasGSAP && window.ScrollTrigger) ScrollTrigger.refresh();
  }

  /* ---------- Scroll reveals ---------- */
  function setupReveals() {
    var items = $$(".reveal");
    if (!hasGSAP || reduceMotion) {
      items.forEach(function (el) { el.classList.add("revealed"); });
      return;
    }
    items.forEach(function (el) {
      gsap.to(el, {
        opacity: 1, y: 0, duration: .8, ease: "power2.out",
        scrollTrigger: { trigger: el, start: "top 85%" }
      });
    });
  }

  /* ---------- Screen 3: cake builds on scroll ---------- */
  function setupCake() {
    var cake = $("#scroll-cake");
    if (!cake) return;
    if (!hasGSAP || reduceMotion) return; // static cake is fine
    var tl = gsap.timeline({
      scrollTrigger: { trigger: "#screen-cake", start: "top 70%" }
    });
    gsap.set(["#scroll-cake .ck-l1", "#scroll-cake .ck-l2", "#scroll-cake .ck-l3", "#scroll-cake .ck-drip"],
      { transformOrigin: "center bottom" });
    tl.from("#scroll-cake .ck-plate", { scaleX: 0, duration: .4, ease: "back.out(1.6)", transformOrigin: "center" })
      .from("#scroll-cake .ck-l1", { scaleY: 0, opacity: 0, duration: .45, ease: "back.out(1.4)" })
      .from("#scroll-cake .ck-l2", { scaleY: 0, opacity: 0, duration: .45, ease: "back.out(1.4)" })
      .from("#scroll-cake .ck-l3", { scaleY: 0, opacity: 0, duration: .45, ease: "back.out(1.4)" })
      .from("#scroll-cake .ck-drip", { scaleY: 0, opacity: 0, duration: .35 }, "-=.1")
      .from("#scroll-cake .ck-cherry", { y: -60, opacity: 0, duration: .5, ease: "bounce.out" });
  }

  /* ---------- Screen 4: Moments polaroid stack ---------- */
  function setupStack() {
    var stack = $("#stack");
    var dotsWrap = $("#stack-dots");
    var nextBtn = $("#stack-next");
    if (!stack) return;
    var order = moments.map(function (_, i) { return i; });
    var useCount = moments.length > 8;

    function buildDots() {
      if (useCount) {
        dotsWrap.innerHTML = '<span class="count-badge">1 / ' + moments.length + "</span>";
        return;
      }
      dotsWrap.innerHTML = moments.map(function () { return "<span></span>"; }).join("");
    }
    function markDots() {
      if (useCount) {
        dotsWrap.innerHTML = '<span class="count-badge">' + (order[0] + 1) + " / " + moments.length + "</span>";
        return;
      }
      $$("#stack-dots span").forEach(function (s, i) { s.classList.toggle("on", i === order[0]); });
    }
    function render() {
      stack.innerHTML = "";
      // render back-to-front so order[0] is on top
      for (var i = order.length - 1; i >= 0; i--) {
        var m = moments[order[i]];
        var depth = i;
        var card = document.createElement("div");
        card.className = "card";
        card.style.transform = "rotate(" + (depth % 2 ? 3 : -3) * (depth ? 1 : 0) + "deg) translateY(" + depth * 3 + "px) scale(" + (1 - depth * 0.03) + ")";
        card.style.zIndex = String(order.length - depth);
        card.innerHTML = '<img src="' + m.src + '" alt="A favourite moment: ' + m.cap + '"><span class="cap">' + m.cap + "</span>";
        stack.appendChild(card);
      }
      markDots();
      attachTop();
    }
    function cycle() {
      order.push(order.shift());
      render();
    }
    function attachTop() {
      var top = stack.lastElementChild; // top = last in DOM (highest z)
      if (!top) return;
      var startX = 0, dx = 0, dragging = false;
      top.addEventListener("pointerdown", function (e) {
        dragging = true; startX = e.clientX; dx = 0;
        top.style.transition = "none"; top.setPointerCapture(e.pointerId);
      });
      top.addEventListener("pointermove", function (e) {
        if (!dragging) return;
        dx = e.clientX - startX;
        top.style.transform = "translateX(" + dx + "px) rotate(" + dx / 18 + "deg)";
      });
      function end() {
        if (!dragging) return; dragging = false;
        top.style.transition = "transform .4s ease";
        if (Math.abs(dx) > 70) {
          top.style.transform = "translateX(" + (dx > 0 ? 500 : -500) + "px) rotate(" + (dx > 0 ? 40 : -40) + "deg)";
          setTimeout(cycle, 260);
        } else {
          top.style.transform = "";
        }
      }
      top.addEventListener("pointerup", end);
      top.addEventListener("pointercancel", end);
      top.addEventListener("click", function () { if (Math.abs(dx) < 6) cycle(); });
    }
    nextBtn.addEventListener("click", cycle);
    buildDots();
    render();
  }

  /* ---------- Screen 5: Album page flip ---------- */
  function setupAlbum() {
    var book = $("#book");
    var count = $("#page-count");
    var prev = $("#page-prev");
    var next = $("#page-next");
    if (!book) return;
    var pages = [];
    album.forEach(function (p, i) {
      var el = document.createElement("div");
      el.className = "book__page";
      el.style.zIndex = String(album.length - i);
      el.innerHTML = '<img src="' + p.src + '" alt="Album photo: ' + p.cap + '"><span class="cap">' + p.cap + "</span>";
      book.appendChild(el);
      pages.push(el);
    });
    var idx = 0; // how many pages flipped
    function update() {
      pages.forEach(function (el, i) {
        el.classList.toggle("flipped", i < idx);
        el.style.zIndex = i < idx ? String(i) : String(album.length - i);
      });
      count.textContent = Math.min(idx + 1, album.length) + " / " + album.length;
      prev.disabled = idx === 0;
      next.disabled = idx >= album.length - 1;
    }
    next.addEventListener("click", function () { if (idx < album.length - 1) { idx++; update(); } });
    prev.addEventListener("click", function () { if (idx > 0) { idx--; update(); } });

    // swipe + corner drag
    var sx = 0, active = false;
    book.addEventListener("pointerdown", function (e) { active = true; sx = e.clientX; });
    book.addEventListener("pointerup", function (e) {
      if (!active) return; active = false;
      var d = e.clientX - sx;
      if (d < -50 && idx < album.length - 1) { idx++; update(); }
      else if (d > 50 && idx > 0) { idx--; update(); }
    });
    book.addEventListener("pointercancel", function () { active = false; });
    update();
  }

  /* ---------- Screen 6: Letter envelope ---------- */
  function setupLetter() {
    var env = $("#envelope");
    var hint = $("#seal-hint");
    if (!env) return;
    var opened = false;
    function open() {
      if (opened) return; opened = true;
      env.classList.add("open");
      hint.textContent = "";
      env.setAttribute("aria-label", "Letter opened.");
    }
    env.addEventListener("click", open);
    env.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
    });
  }

  /* ============================================================
     SCREEN 7 — heart, candles, final message
     ============================================================ */
  function setupFinal() {
    var heart = $("#big-heart");
    var stageHeart = $("#stage-heart");
    var stageCake = $("#stage-cake");
    var stageMsg = $("#stage-message");
    var candleCake = $("#candle-cake");
    var candlesLeft = $("#candles-left");
    var heartHint = $("#heart-hint");
    if (!heart) return;

    var done = false;
    function tapHeart() {
      if (done) return; done = true;
      heartHint.textContent = "";
      if (reduceMotion) { showCake(); return; }
      heart.classList.add("beat");
      setTimeout(function () {
        burstPetals(heart);
        if (hasGSAP) {
          gsap.to(stageHeart, { autoAlpha: 0, scale: .6, duration: .4, onComplete: showCake });
        } else { showCake(); }
      }, 1100);
    }
    heart.addEventListener("click", tapHeart);
    heart.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tapHeart(); }
    });

    function showCake() {
      stageHeart.classList.add("hidden");
      stageCake.classList.remove("hidden");
      buildCandleCake();
    }

    var lit = CANDLES;
    function updateLeft() {
      candlesLeft.textContent = lit + (lit === 1 ? " candle left" : " candles left");
    }

    function buildCandleCake() {
      // vanilla cake with cherry + N candles
      var w = 320, flames = [];
      var candleW = 10, gap = 14;
      var totalW = CANDLES * candleW + (CANDLES - 1) * gap;
      var startX = (w - totalW) / 2;
      var svg = ['<svg viewBox="0 0 320 260" aria-hidden="true">'];
      // candles (behind frosting top)
      var candleHTML = "", flameHTML = "";
      for (var i = 0; i < CANDLES; i++) {
        var cx = startX + i * (candleW + gap);
        var topY = 60;
        candleHTML += '<rect x="' + cx + '" y="' + topY + '" width="' + candleW + '" height="46" rx="3" fill="' +
          (i % 2 ? "#e79ad0" : "#f3b63c") + '"/>';
        var fx = cx + candleW / 2;
        flameHTML += '<g class="flame lit" data-i="' + i + '" tabindex="0" role="button" aria-label="Lit candle ' + (i + 1) + '. Tap to blow out." transform="translate(' + fx + ',' + (topY - 2) + ')">' +
          '<ellipse class="fire" cx="0" cy="-8" rx="5" ry="10" fill="#ffb21e"/>' +
          '<ellipse class="fire" cx="0" cy="-8" rx="2.4" ry="6" fill="#ffe08a"/>' +
          '<path class="smoke" d="M0 -14c6 -6 -6 -12 0 -20" stroke="#bbb" stroke-width="2" fill="none"/>' +
          '</g>';
      }
      svg.push('<ellipse cx="160" cy="232" rx="130" ry="18" fill="#e7dccf"/>');
      svg.push('<rect x="48" y="150" width="224" height="78" rx="12" fill="#f3ead7"/>');
      svg.push('<rect x="66" y="104" width="188" height="56" rx="12" fill="#fff6e8"/>');
      svg.push(candleHTML);
      svg.push('<path d="M66 112c16 0 16 14 31 14s15-14 31-14 16 14 31 14 15-14 31-14 16 14 31 14v-14H66Z" fill="#fff" opacity=".9"/>');
      svg.push('<g><circle cx="160" cy="150" r="10" fill="#c4083a"/><path d="M160 140c3-8 9-9 14-7" stroke="#6e8f5a" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>');
      svg.push(flameHTML);
      svg.push("</svg>");
      candleCake.innerHTML = svg.join("");
      updateLeft();

      $$(".flame", candleCake).forEach(function (fl) {
        function blow() {
          if (fl.classList.contains("out")) return;
          fl.classList.remove("lit"); fl.classList.add("out");
          lit--; updateLeft();
          if (lit <= 0) setTimeout(finish, 500);
        }
        fl.addEventListener("click", blow);
        fl.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); blow(); }
        });
      });
    }

    function finish() {
      confettiBurst();
      stageMsg.classList.remove("hidden");
      if (hasGSAP && !reduceMotion) {
        gsap.from(stageMsg, { opacity: 0, y: 24, duration: .8 });
      }
    }
  }

  /* ---------- Review helper: open the whole scroll directly ----------
     Only when the URL asks for it (?screens=1 or #screens). Lets the
     creator preview screens 2–7 without typing the code. */
  if (/[?&]screens=1/.test(location.search) || /^#screen/.test(location.hash)) {
    var al = $("#after-lock");
    if (al) {
      al.hidden = false;
      var ls = $("#screen-lock");
      if (ls) ls.style.display = "none";
      initAfterLock();
      // if a specific screen was requested in the hash, scroll to it now
      if (/^#screen-/.test(location.hash)) {
        var tgt = document.getElementById(location.hash.slice(1));
        if (tgt) setTimeout(function () { tgt.scrollIntoView(); }, 60);
      }
    }
  }

  /* ============================================================
     Particle effects — confetti & petals
     ============================================================ */
  var fx = $("#fx");
  var FX_COLORS = ["#C4083A", "#E79AD0", "#E6B54A", "#9E0029", "#fff", "#f0a6b4"];

  function confettiBurst() {
    if (reduceMotion) return;
    for (var i = 0; i < 90; i++) {
      (function () {
        var b = document.createElement("i");
        b.className = "confetti-bit";
        b.style.background = FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)];
        var x = Math.random() * window.innerWidth;
        b.style.left = x + "px";
        b.style.top = "-20px";
        fx.appendChild(b);
        var dx = (Math.random() - 0.5) * 240;
        var dy = window.innerHeight + 60;
        var rot = Math.random() * 720 - 360;
        if (hasGSAP) {
          gsap.to(b, {
            x: dx, y: dy, rotation: rot, duration: 2.4 + Math.random() * 1.6,
            ease: "power1.in", onComplete: function () { b.remove(); }
          });
        } else { b.remove(); }
      })();
    }
  }

  function burstPetals(fromEl) {
    if (reduceMotion) return;
    var r = fromEl.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (var i = 0; i < 26; i++) {
      (function () {
        var p = document.createElement("i");
        p.className = "petal-bit";
        p.style.left = cx + "px"; p.style.top = cy + "px";
        fx.appendChild(p);
        var ang = Math.random() * Math.PI * 2;
        var dist = 120 + Math.random() * 180;
        if (hasGSAP) {
          gsap.to(p, {
            x: Math.cos(ang) * dist, y: Math.sin(ang) * dist + 120,
            rotation: Math.random() * 360, opacity: 0, duration: 1.6 + Math.random(),
            ease: "power1.out", onComplete: function () { p.remove(); }
          });
        } else { p.remove(); }
      })();
    }
  }
})();
