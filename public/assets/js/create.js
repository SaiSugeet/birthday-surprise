/* ============================================================
   Create form (live). Flow:
   login -> process photos in the browser -> create draft + get
   signed upload URLs -> upload each photo -> publish -> show links.
   Nothing typed is lost if an upload fails; a Retry re-runs it.
   ============================================================ */
(function () {
  "use strict";
  document.documentElement.classList.remove("no-js");

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var token = null;                 // creator session token
  var store = { hero: [], moments: [], album: [] };
  var idSeq = 0;
  var created = null;               // { id, editKey, uploads } after draft is made

  /* ---------- Gate ---------- */
  var gate = $("#gate"), form = $("#form");
  function showForm() { gate.style.display = "none"; form.hidden = false; form.scrollIntoView({ behavior: "smooth" }); }

  function login() {
    var pass = $("#gate-pass").value;
    var err = $("#gate-err"); err.textContent = "";
    var btn = $("#gate-go"); btn.disabled = true; btn.textContent = "Checking…";
    fetch("/api/creator-login", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pass }),
    }).then(function (r) { return r.json().then(function (b) { b._http = r.status; return b; }); })
      .then(function (b) {
        btn.disabled = false; btn.textContent = "Start";
        if (b.token) { token = b.token; showForm(); }
        else if (b._http === 429) err.textContent = b.message || "Too many tries. Please wait 15 minutes.";
        else err.textContent = b.message || "That password doesn't match. Try again.";
      })
      .catch(function () { btn.disabled = false; btn.textContent = "Start"; err.textContent = "Please try again in a moment."; });
  }
  $("#gate-go").addEventListener("click", login);
  $("#gate-pass").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); login(); } });

  /* ---------- Photos ---------- */
  var OK_TYPES = ["image/png", "image/jpeg", "image/heic", "image/heif"];
  function typeOk(file) { return OK_TYPES.indexOf(file.type) !== -1 || /\.(png|jpe?g|heic|heif)$/i.test(file.name); }
  function human(b) { return b < 1048576 ? (b / 1024).toFixed(0) + " KB" : (b / 1048576).toFixed(1) + " MB"; }
  function totalBytes() { var t = 0; ["hero", "moments", "album"].forEach(function (k) { store[k].forEach(function (p) { t += p.file.size; }); }); return t; }
  function updateTotal() {
    $("#total-size").textContent = "Total photo size: " + human(totalBytes()) +
      " — tip: open the share link the day before the birthday.";
  }

  function addFiles(target, fileList) {
    Array.prototype.slice.call(fileList).forEach(function (file) {
      if (!typeOk(file)) { setError("f-" + target, "That file type isn't supported. Use PNG, JPG or HEIC."); return; }
      if (target === "hero") store.hero = [];
      store[target].push({ id: ++idSeq, file: file, url: URL.createObjectURL(file), caption: "" });
    });
    renderThumbs(target); updateTotal(); clearFieldError("f-" + target);
  }

  function renderThumbs(target) {
    var box = $('[data-thumbs="' + target + '"]');
    box.innerHTML = "";
    var withCaption = target !== "hero";
    store[target].forEach(function (p, i) {
      var wrap = document.createElement("div"); wrap.className = "thumb-wrap";
      var t = document.createElement("div");
      t.className = "thumb"; t.draggable = true; t.dataset.id = p.id;
      t.innerHTML = '<img src="' + p.url + '" alt="Selected photo ' + (i + 1) + '">' +
        '<span class="ord">' + (i + 1) + '</span>' +
        '<button type="button" class="rm" aria-label="Remove photo ' + (i + 1) + '">✕</button>';
      t.querySelector(".rm").addEventListener("click", function () {
        URL.revokeObjectURL(p.url);
        store[target] = store[target].filter(function (x) { return x.id !== p.id; });
        renderThumbs(target); updateTotal();
      });
      wrap.appendChild(t);
      if (withCaption) {
        var cap = document.createElement("input");
        cap.type = "text"; cap.className = "cap-in"; cap.maxLength = 80;
        cap.placeholder = "caption (optional)"; cap.value = p.caption || "";
        cap.setAttribute("aria-label", "Caption for photo " + (i + 1));
        cap.addEventListener("input", function () { p.caption = cap.value; });
        wrap.appendChild(cap);
      }
      box.appendChild(wrap);
    });
    enableReorder(target, box);
  }

  function enableReorder(target, box) {
    var dragEl = null;
    $$(".thumb", box).forEach(function (t) {
      var wrap = t.parentNode;
      t.addEventListener("dragstart", function () { dragEl = wrap; t.classList.add("dragging"); });
      t.addEventListener("dragend", function () {
        t.classList.remove("dragging"); dragEl = null;
        var ids = $$(".thumb", box).map(function (x) { return +x.dataset.id; });
        store[target].sort(function (a, b) { return ids.indexOf(a.id) - ids.indexOf(b.id); });
        renderThumbs(target);
      });
      t.addEventListener("dragover", function (e) {
        e.preventDefault(); if (!dragEl || dragEl === wrap) return;
        var r = wrap.getBoundingClientRect();
        box.insertBefore(dragEl, (e.clientY - r.top) / r.height > 0.5 ? wrap.nextSibling : wrap);
      });
    });
  }

  $$(".drop").forEach(function (drop) {
    var target = drop.dataset.target, input = $("input[type=file]", drop);
    drop.addEventListener("click", function () { input.click(); });
    drop.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
    input.addEventListener("change", function () { addFiles(target, input.files); input.value = ""; });
    drop.addEventListener("dragover", function (e) { e.preventDefault(); drop.classList.add("drag"); });
    drop.addEventListener("dragleave", function () { drop.classList.remove("drag"); });
    drop.addEventListener("drop", function (e) { e.preventDefault(); drop.classList.remove("drag"); if (e.dataTransfer.files.length) addFiles(target, e.dataTransfer.files); });
  });

  /* ---------- Errors / validation ---------- */
  function setError(fieldId, msg) { var f = $("#" + fieldId); f.classList.add("invalid"); var e = $(".err-text", f); if (e) e.textContent = msg; }
  function clearFieldError(fieldId) { var f = $("#" + fieldId); f.classList.remove("invalid"); var e = $(".err-text", f); if (e) e.textContent = ""; }

  ["name", "letter"].forEach(function (id) { $("#" + id).addEventListener("input", function () { clearFieldError("f-" + id); }); });
  $("#code").addEventListener("input", function () { this.value = this.value.replace(/\D/g, "").slice(0, 4); clearFieldError("f-code"); });
  $$('input[name="rel"]').forEach(function (r) { r.addEventListener("change", function () { clearFieldError("f-rel"); }); });

  function readForm() {
    return {
      name: $("#name").value.trim(),
      relationship: ($('input[name="rel"]:checked') || {}).value || "",
      code: $("#code").value.trim(),
      greeting: $("#greeting").value.trim(),
      letter: $("#letter").value,
      finalMessage: $("#final").value,
      candleCount: parseInt($("#candles").value, 10) || 5,
    };
  }

  function validate() {
    var ok = true, firstBad = null, v = readForm();
    function fail(id) { ok = false; if (!firstBad) firstBad = $("#" + id); }
    if (!v.name) { setError("f-name", "Please add their name."); fail("f-name"); }
    if (!v.relationship) { setError("f-rel", "Please choose one."); fail("f-rel"); }
    if (!/^\d{4}$/.test(v.code)) { setError("f-code", "The code must be exactly 4 digits."); fail("f-code"); }
    if (!v.letter.trim()) { setError("f-letter", "Please write a short letter."); fail("f-letter"); }
    if (v.candleCount < 1 || v.candleCount > 30) { setError("f-candles", "Choose a number from 1 to 30."); fail("f-candles"); }
    if (store.hero.length !== 1) { setError("f-hero", "Please add exactly one first-screen photo."); fail("f-hero"); }
    if (store.moments.length < 1) { setError("f-moments", "Add at least one moment photo."); fail("f-moments"); }
    if (store.album.length < 1) { setError("f-album", "Add at least one album photo."); fail("f-album"); }

    var top = $("#form-top-error");
    if (!ok) { top.hidden = false; top.style.background = ""; top.textContent = "A few things need a look — see the notes in red above."; if (firstBad) firstBad.scrollIntoView({ behavior: "smooth", block: "center" }); }
    else top.hidden = true;
    return ok;
  }

  /* ---------- Preview (local, no server) ---------- */
  $("#preview-btn").addEventListener("click", function () {
    if (!validate()) return;
    var v = readForm();
    var data = {
      name: v.name, relationship: v.relationship, greeting: v.greeting,
      letter: v.letter, finalMessage: v.finalMessage, candleCount: v.candleCount,
      hero: store.hero[0] ? store.hero[0].url : null,
      moments: store.moments.map(function (p) { return { url: p.url, caption: p.caption }; }),
      album: store.album.map(function (p) { return { url: p.url, caption: p.caption }; }),
    };
    try { sessionStorage.setItem("bsPreview", JSON.stringify({ data: data, code: v.code })); } catch (e) {}
    window.open("/view.html?preview=1", "_blank");
  });

  /* ---------- Create ---------- */
  var progress = $("#progress"), progText = $("#progress-text"), progBar = $("#progress-bar");
  function setProgress(pct, text) { progress.hidden = false; progBar.style.width = Math.round(pct) + "%"; if (text) progText.textContent = text; }
  function busy(on) { $("#create-btn").disabled = on; $("#preview-btn").disabled = on; }

  form.addEventListener("submit", function (e) { e.preventDefault(); if (validate()) run(); });

  async function processAll() {
    var all = [].concat(store.hero, store.moments, store.album);
    var done = 0;
    for (var i = 0; i < all.length; i++) {
      var p = all[i];
      if (!p.processed) p.processed = await window.BSPhoto.process(p.file);
      done++; setProgress((done / all.length) * 40, "Preparing photos (" + done + " of " + all.length + ")…");
    }
  }

  function manifestItem(p) { return { ext: p.processed.ext, type: p.processed.type, w: p.processed.w, h: p.processed.h, caption: p.caption || "" }; }

  async function run() {
    var top = $("#form-top-error"); top.hidden = true;
    busy(true);
    try {
      setProgress(4, "Getting things ready…");
      await processAll();

      if (!created) {
        var v = readForm();
        var payload = {
          name: v.name, relationship: v.relationship, code: v.code, greeting: v.greeting,
          letter: v.letter, finalMessage: v.finalMessage, candleCount: v.candleCount,
          hero: manifestItem(store.hero[0]),
          moments: store.moments.map(manifestItem),
          album: store.album.map(manifestItem),
        };
        setProgress(44, "Creating your surprise…");
        var cr = await fetch("/api/wishes", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
          body: JSON.stringify(payload),
        });
        var cb = await cr.json();
        if (cr.status === 401) { progress.hidden = true; busy(false); backToGate("Your session timed out. Please enter the password again."); return; }
        if (!cr.ok) { throw new Error((cb.problems && cb.problems.join(" ")) || "Could not create the surprise."); }
        created = { id: cb.id, editKey: cb.editKey, uploads: cb.uploads };
      }

      await uploadAll();

      setProgress(92, "Finishing…");
      var pub = await fetch("/api/wishes/" + created.id + "/publish", {
        method: "POST", headers: { "X-Edit-Key": created.editKey },
      });
      var pb = await pub.json();
      if (!pub.ok) { throw new Error((pb.problems && pb.problems.join(" ")) || "Could not finish publishing."); }

      setProgress(100, "Done!");
      showSuccess();
    } catch (err) {
      busy(false); progress.hidden = true;
      showTopError((err && err.message) || "Something went wrong. Your details are safe — press Create link to try again.");
    }
  }

  async function uploadAll() {
    var items = [];
    if (created.uploads.hero) items.push({ up: created.uploads.hero, blob: store.hero[0].processed.blob });
    created.uploads.moments.forEach(function (up, i) { items.push({ up: up, blob: store.moments[i].processed.blob }); });
    created.uploads.album.forEach(function (up, i) { items.push({ up: up, blob: store.album[i].processed.blob }); });

    var done = 0;
    for (var i = 0; i < items.length; i++) {
      await putWithRetry(items[i].up.signedUrl, items[i].blob);
      done++; setProgress(44 + (done / items.length) * 46, "Uploading photos (" + done + " of " + items.length + ")…");
    }
  }

  async function putWithRetry(url, blob, tries) {
    tries = tries || 0;
    try {
      var r = await fetch(url, { method: "PUT", headers: { "content-type": blob.type, "x-upsert": "true" }, body: blob });
      if (!r.ok) throw new Error("upload " + r.status);
    } catch (e) {
      if (tries < 2) { await new Promise(function (res) { setTimeout(res, 600 * (tries + 1)); }); return putWithRetry(url, blob, tries + 1); }
      throw new Error("A photo failed to upload. Press Create link to retry — nothing you typed is lost.");
    }
  }

  function showTopError(msg) { var top = $("#form-top-error"); top.hidden = false; top.style.background = "#fbe9ee"; top.textContent = msg; top.scrollIntoView({ behavior: "smooth", block: "center" }); }
  function backToGate(msg) { form.hidden = true; gate.style.display = ""; token = null; $("#gate-err").textContent = msg; gate.scrollIntoView({ behavior: "smooth" }); }

  function showSuccess() {
    var origin = location.origin;
    var shareUrl = origin + "/w/" + created.id;
    var editUrl = origin + "/edit/" + created.id + "#" + created.editKey;
    form.hidden = true;
    var s = $("#success"); s.hidden = false;
    $("#share-url").value = shareUrl;
    $("#share-code").value = $("#code").value;
    $("#edit-url").value = editUrl;
    $("#open-share").href = shareUrl;
    s.scrollIntoView({ behavior: "smooth" });
  }

  /* copy buttons */
  $$("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var inp = $("#" + btn.getAttribute("data-copy"));
      inp.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      if (navigator.clipboard) navigator.clipboard.writeText(inp.value).catch(function () {});
      btn.textContent = "Copied"; btn.classList.add("done");
      setTimeout(function () { btn.textContent = "Copy"; btn.classList.remove("done"); }, 1600);
    });
  });
})();
