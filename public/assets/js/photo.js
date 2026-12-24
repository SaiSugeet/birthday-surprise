/* ============================================================
   Photo processing (runs in the browser, before upload):
   - converts iPhone HEIC/HEIF to JPEG
   - respects the photo's rotation (EXIF orientation baked in)
   - makes an HD copy: longest side <= 2560px, JPEG ~0.9
   - never enlarges a smaller photo
   - keeps PNG only when the image has transparency
   - re-encoding via canvas strips location & other metadata
   Exposes window.BSPhoto.process(file) -> { blob, type, ext, w, h }
   ============================================================ */
(function () {
  "use strict";
  var MAX = 2560;
  var JPEG_Q = 0.9;

  function isHeic(file) {
    return /image\/hei[cf]/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
  }

  async function toBitmap(blob) {
    // createImageBitmap with from-image honours EXIF orientation where supported.
    if ("createImageBitmap" in window) {
      try { return await createImageBitmap(blob, { imageOrientation: "from-image" }); }
      catch (e) { /* fall through */ }
    }
    return await new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = URL.createObjectURL(blob);
    });
  }

  function hasTransparency(ctx, w, h) {
    // sample the alpha channel on a small grid
    try {
      var data = ctx.getImageData(0, 0, w, h).data;
      var step = Math.max(4, Math.floor((w * h) / 4000) * 4);
      for (var i = 3; i < data.length; i += step) {
        if (data[i] < 250) return true;
      }
    } catch (e) { /* tainted canvas shouldn't happen for local files */ }
    return false;
  }

  async function process(file) {
    var src = file;
    if (isHeic(file)) {
      if (typeof window.heic2any !== "function") {
        throw new Error("Can't read iPhone HEIC photos right now. Please try a JPG or PNG.");
      }
      src = await window.heic2any({ blob: file, toType: "image/jpeg", quality: 0.92 });
      if (Array.isArray(src)) src = src[0];
    }

    var bmp = await toBitmap(src);
    var w0 = bmp.width, h0 = bmp.height;
    var scale = Math.min(1, MAX / Math.max(w0, h0)); // never enlarge
    var w = Math.round(w0 * scale), h = Math.round(h0 * scale);

    var canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    var ctx = canvas.getContext("2d");
    ctx.drawImage(bmp, 0, 0, w, h);
    if (bmp.close) bmp.close();

    var wasPng = /image\/png/i.test(file.type) || /\.png$/i.test(file.name);
    var keepPng = wasPng && hasTransparency(ctx, w, h);
    var type = keepPng ? "image/png" : "image/jpeg";
    var ext = keepPng ? "png" : "jpg";

    var blob = await new Promise(function (resolve) {
      canvas.toBlob(resolve, type, type === "image/jpeg" ? JPEG_Q : undefined);
    });
    if (!blob) throw new Error("Could not process that photo. Please try another.");

    return { blob: blob, type: type, ext: ext, w: w, h: h };
  }

  window.BSPhoto = { process: process };
})();
