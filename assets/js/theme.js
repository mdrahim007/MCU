/* Runs before first paint: applies a saved light/dark choice (no flash of the wrong theme)
   and switches the web-font stylesheet on once it has loaded, so fonts never block rendering. */
(function () {
  try {
    var ui = JSON.parse(localStorage.getItem("mcu-ui-v1") || "{}") || {};
    if (ui.th === "light" || ui.th === "dark") document.documentElement.setAttribute("data-theme", ui.th);
  } catch (e) { /* storage blocked: fall back to the system theme */ }
  var fonts = document.getElementById("fontcss");
  if (fonts) {
    if (fonts.sheet) fonts.media = "all";
    else fonts.addEventListener("load", function () { fonts.media = "all"; });
  }
})();
