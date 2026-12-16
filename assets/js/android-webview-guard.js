(function () {
  "use strict";
  var moduleReady = false;
  window.__JB_MODULE_READY__ = false;

  window.addEventListener("error", function (event) {
    var msg = event && (event.message || event.error && event.error.message);
    if (msg) {
      console.error("[JB Store runtime]", msg, event.filename || "");
      var toast = document.getElementById("toast");
      if (toast) {
        toast.textContent = "Terjadi error aplikasi. Coba buka ulang atau gunakan link HTTPS store.";
        toast.classList.add("show");
        setTimeout(function(){ toast.classList.remove("show"); }, 5000);
      }
    }
  });

  window.addEventListener("unhandledrejection", function (event) {
    console.error("[JB Store promise]", event.reason);
  });

  // If the Firebase ES module cannot load in the APK's local-file WebView,
  // explain the actual issue when the user taps Login instead of doing nothing.
  document.addEventListener("click", function (event) {
    var button = event.target && event.target.closest ? event.target.closest("#authBtn") : null;
    if (!button) return;
    setTimeout(function () {
      if (typeof window.handleAuth !== "function") {
        var toast = document.getElementById("toast");
        var message = "Modul login Firebase belum termuat. Atur HTML-to-APK agar membuka URL HTTPS Firebase Hosting, bukan file HTML lokal.";
        if (toast) {
          toast.textContent = message;
          toast.classList.add("show");
          setTimeout(function(){ toast.classList.remove("show"); }, 6500);
        } else {
          alert(message);
        }
      }
    }, 80);
  }, true);
})();
