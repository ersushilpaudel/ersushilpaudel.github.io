/* Runs before first paint so there is no flash of the wrong palette.
   Kept in its own file (not inline) so the CSP can forbid inline script. */
(function () {
  var root = document.documentElement;
  var t = null;
  try { t = localStorage.getItem("theme"); } catch (e) {}
  if (t !== "light" && t !== "dark") {
    t = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  root.setAttribute("data-theme", t);

  /* .reveal items start hidden only while <html> carries this class, so with
     scripting off the whole page simply shows. main.js adds "ready" once it is
     set up to fade them in. If that hasn't happened within 2.5s (blocked, broken
     or just slow), drop the class and show everything. */
  root.classList.add("js");
  setTimeout(function () {
    if (!root.classList.contains("ready")) root.classList.remove("js");
  }, 2500);
})();
