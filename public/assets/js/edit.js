/* ============================================================
   Edit page. Auth is the private edit key from the URL fragment
   (/edit/<id>#<editKey>). Loads current content, saves changes.
   Existing photos carry a `path`; new ones are processed + uploaded.
   ============================================================ */
(function () {
  "use strict";
  document.documentElement.classList.remove("no-js");

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var parts = location.pathname.split("/").filter(Boolean);
  var ID = parts[parts.length - 1];
  var EDIT_KEY = (location.hash || "").replace(/^#/, "");

  var store = { hero: [], moments: [], album: [] };
  var idSeq = 0;

  var statusBox = $("#status"), statusMsg = $("#status-msg"), form = $("#form");

  if (!ID || !EDIT_KEY) { statusMsg.textContent = "This edit link is incomplete. Please use the full private link you saved."; return; }

  /* ---------- Load current content ---------- */
  fetch("/api/wishes/" + encodeURIComponent(ID) + "/edit", { headers: { "X-Edit-Key": EDIT_KEY } })
    .then(function (r) { return r.json().then(function (b) { b._http = r.status; return b; }); })
    .then(function (b) {
      if (b._http === 403) { statusMsg.textContent = "This edit link isn't valid. Please use the private link you saved."; return; }
      if (b._http === 404) { statusMsg.textContent = "This surprise could not be found."; return; }
      if (b._http !== 200) { statusMsg.textContent = "Couldn't load it. Please try again in a moment."; return; }
      prefill(b);
      statusBox.style.display = "none"; form.hidden = false;
    })
    .catch(function () { statusMsg.textContent = "Couldn't load it. Please try again in a moment."; });

  function prefill(d) {
    $("#name").value = d.name || "";
    var rel = $('input[name="rel"][value="' + d.relationship + '"]'); if (rel) rel.checked = true;
    $("#greeting").value = d.greeting || "";
    $("#letter").value = d.letter || "";
    $("#final").value = d.finalMessage || "";
    $("#candles").value = d.candleCount || 5;
    $("#view-link").href = d.shareUrl || ("/w/" + ID);

    if (d.hero) store.hero = [{ id: ++idSeq, path: d.hero.path, url: d.hero.url, caption: "", existing: true }];
    store.moments = (d.moments || []).map(function (p) { return { id: ++idSeq, path: p.path, url: p.url, caption: p.caption || "", existing: true }; });
    store.album = (d.album || []).map(function (p) { return { id: ++idSeq, path: p.path, url: p.url, caption: p.caption || "", existing: true }; });
    renderThumbs("hero"); renderThumbs("moments"); renderThumbs("album");
  }

  /* ---------- Photos (existing + new) ---------- */
  var OK_TYPES = ["image/png", "image/jpeg", "image/heic", "image/heif"];
  function typeOk(file) { return OK_TYPES.indexOf(file.type) !== -1 || /\.(png|jpe?g|heic|heif)$/i.test(file.name); }

  function addFiles(target, fileList) {
    Array.prototype.slice.call(fileList).forEach(function (file) {
      if (!typeOk(file)) { setError("f-" + target, "That file type isn't supported. Use PNG, JPG or HEIC."); return; }
      if (target === "hero") { store.hero.forEach(freeNew); store.hero = []; }
      store[target].push({ id: ++idSeq, file: file, url: URL.createObjectURL(file), caption: "", existing: false });
    });
    renderThumbs(target); clearFieldError("f-" + target);
  }
  function freeNew(p) { if (!p.existing && p.url) URL.revokeObjectURL(p.url); }

  function renderThumbs(target) {
    var box = $('[data-thumbs="' + target + '"]'); box.innerHTML = "";
    var withCaption = target !== "hero";
    store[target].forEach(function (p, i) {
      var wrap = document.createElement("div"); wrap.className = "thumb-wrap";
      var t = document.createElement("div"); t.className = "thumb"; t.draggable = true; t.dataset.id = p.id;
      t.innerHTML = '<img src="' + p.url + '" alt="Photo ' + (i + 1) + '">' +
        '<span class="ord">' + (i + 1) + '</span>' +
        '<button type="button" class="rm" aria-label="Remove photo ' + (i + 1) + '">✕</button>';
      t.querySelector(".rm").addEventListener("click", function () {
        freeNew(p);
        store[target] = store[target].filter(function (x) { return x.id !== p.id; });
        renderThumbs(target);
      });
      wrap.appendChild(t);
      if (withCaption) {
        var cap = document.createElement("input");
        cap.type = "text"; cap.className = "cap-in"; cap.maxLength = 80; cap.placeholder = "caption (optional)"; cap.value = p.caption || "";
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
    if (v.code && !/^\d{4}$/.test(v.code)) { setError("f-code", "The code must be exactly 4 digits (or blank to keep)."); fail("f-code"); }
    if (!v.letter.trim()) { setError("f-letter", "Please write a short letter."); fail("f-letter"); }
    if (v.candleCount < 1 || v.candleCount > 30) { setError("f-candles", "Choose a number from 1 to 30."); fail("f-candles"); }
    if (store.hero.length !== 1) { setError("f-hero", "Please keep exactly one first-screen photo."); fail("f-hero"); }
    if (store.moments.length < 1) { setError("f-moments", "Keep at least one moment photo."); fail("f-moments"); }
    if (store.album.length < 1) { setError("f-album", "Keep at least one album photo."); fail("f-album"); }
    var top = $("#form-top-error");
    if (!ok) { top.hidden = false; top.style.background = ""; top.textContent = "A few things need a look — see the notes in red above."; if (firstBad) firstBad.scrollIntoView({ behavior: "smooth", block: "center" }); }
    else top.hidden = true;
    return ok;
  }

  /* ---------- Save ---------- */
  var progress = $("#progress"), progText = $("#progress-text"), progBar = $("#progress-bar");
  function setProgress(pct, text) { progress.hidden = false; progBar.style.width = Math.round(pct) + "%"; if (text) progText.textContent = text; }
  function busy(on) { $("#save-btn").disabled = on; }

  form.addEventListener("submit", function (e) { e.preventDefault(); if (validate()) save(); });

  async function processNew() {
    var all = [].concat(store.hero, store.moments, store.album).filter(function (p) { return !p.existing && !p.processed; });
    var done = 0;
    for (var i = 0; i < all.length; i++) { all[i].processed = await window.BSPhoto.process(all[i].file); done++; setProgress((done / Math.max(1, all.length)) * 35, "Preparing new photos (" + done + " of " + all.length + ")…"); }
  }
  function toItem(p) {
    if (p.existing) return { path: p.path, caption: p.caption || "" };
    return { ext: p.processed.ext, type: p.processed.type, w: p.processed.w, h: p.processed.h, caption: p.caption || "" };
  }

  async function save() {
    $("#form-top-error").hidden = true; busy(true);
    try {
      setProgress(5, "Saving…");
      await processNew();
      var v = readForm();
      var payload = {
        name: v.name, relationship: v.relationship, code: v.code, greeting: v.greeting,
        letter: v.letter, finalMessage: v.finalMessage, candleCount: v.candleCount,
        hero: toItem(store.hero[0]),
        moments: store.moments.map(toItem),
        album: store.album.map(toItem),
      };
      setProgress(40, "Saving your changes…");
      var r = await fetch("/api/wishes/" + ID + "/edit", {
        method: "PUT", headers: { "Content-Type": "application/json", "X-Edit-Key": EDIT_KEY },
        body: JSON.stringify(payload),
      });
      var b = await r.json();
      if (r.status === 403) { throw new Error("This edit link isn't valid anymore."); }
      if (!r.ok) { throw new Error((b.problems && b.problems.join(" ")) || "Could not save. Please try again."); }

      // upload any new photos
      var ups = [];
      if (b.uploads.hero && !store.hero[0].existing) ups.push({ up: b.uploads.hero, blob: store.hero[0].processed.blob });
      var mi = 0, ai = 0;
      b.uploads.moments.forEach(function (up) { while (store.moments[mi] && store.moments[mi].existing) mi++; if (store.moments[mi]) { ups.push({ up: up, blob: store.moments[mi].processed.blob }); mi++; } });
      b.uploads.album.forEach(function (up) { while (store.album[ai] && store.album[ai].existing) ai++; if (store.album[ai]) { ups.push({ up: up, blob: store.album[ai].processed.blob }); ai++; } });

      var done = 0;
      for (var i = 0; i < ups.length; i++) { await putWithRetry(ups[i].up.signedUrl, ups[i].blob); done++; setProgress(40 + (done / Math.max(1, ups.length)) * 45, "Uploading new photos (" + done + " of " + ups.length + ")…"); }

      setProgress(92, "Finishing…");
      var pub = await fetch("/api/wishes/" + ID + "/publish", { method: "POST", headers: { "X-Edit-Key": EDIT_KEY } });
      var pb = await pub.json();
      if (!pub.ok) throw new Error((pb.problems && pb.problems.join(" ")) || "Could not finish saving.");

      setProgress(100, "Saved!");
      // reflect the (possibly new) stored photos as existing, so a second save works
      var fresh = await fetch("/api/wishes/" + ID + "/edit", { headers: { "X-Edit-Key": EDIT_KEY } }).then(function (x) { return x.json(); });
      prefill(fresh);
      busy(false);
      showTop("Saved! Your changes are live at the same share link.", true);
      progress.hidden = true;
    } catch (err) {
      busy(false); progress.hidden = true;
      showTop((err && err.message) || "Something went wrong. Please try again.", false);
    }
  }

  async function putWithRetry(url, blob, tries) {
    tries = tries || 0;
    try { var r = await fetch(url, { method: "PUT", headers: { "content-type": blob.type, "x-upsert": "true" }, body: blob }); if (!r.ok) throw new Error("upload"); }
    catch (e) { if (tries < 2) { await new Promise(function (res) { setTimeout(res, 600 * (tries + 1)); }); return putWithRetry(url, blob, tries + 1); } throw new Error("A photo failed to upload. Press Save changes to retry."); }
  }
  function showTop(msg, good) { var top = $("#form-top-error"); top.hidden = false; top.style.background = good ? "#e9f6e9" : "#fbe9ee"; top.textContent = msg; top.scrollIntoView({ behavior: "smooth", block: "center" }); }
})();
