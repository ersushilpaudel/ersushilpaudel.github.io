/* Sushil Paudel — personal site */
(function () {
  "use strict";

  /* ---------- portrait fallback ---------- */
  /* Handled here rather than an inline onerror= so the CSP can forbid inline
     script. If the image is missing or fails to decode, show the monogram. */
  var portrait = document.getElementById("portrait");
  var monogram = document.getElementById("monogram");

  var useMonogram = function () {
    portrait.style.display = "none";
    monogram.hidden = false;
  };

  portrait.addEventListener("error", useMonogram);
  if (portrait.complete && portrait.naturalWidth === 0) useMonogram();

  /* ---------- theme ---------- */
  var root = document.documentElement;
  var btn  = document.getElementById("theme");

  btn.addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
  });

  /* Follow the OS only while the visitor hasn't chosen for themselves. */
  var mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", function (e) {
    var stored = null;
    try { stored = localStorage.getItem("theme"); } catch (err) {}
    if (!stored) root.setAttribute("data-theme", e.matches ? "dark" : "light");
  });

  /* ---------- nav shadow, and the back-to-top button ---------- */
  /* Both are driven by scroll depth, so they share one listener rather than
     each adding their own. The anchor works without any of this; the class
     only decides when it is worth showing. */
  var nav   = document.getElementById("nav");
  var toTop = document.getElementById("totop");

  var onScroll = function () {
    var y = window.scrollY;
    nav.classList.toggle("stuck", y > 8);
    /* Roughly one screen down, so it never covers the hero it would return to. */
    toTop.classList.toggle("show", y > window.innerHeight * 0.9);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* ---------- reveal on enter ---------- */
  var items = document.querySelectorAll(".reveal");

  if (!("IntersectionObserver" in window)) {
    items.forEach(function (el) { el.classList.add("in"); });
  } else {
    /* Once an item has faded in, take the reveal styles off it. Left on, they
       outrank the item's own: the boxes kept `transform: none` and a leftover
       stagger delay, so their hover effect never ran. */
    var settle = function (el) {
      el.classList.remove("reveal", "in");
      el.style.transitionDelay = "";
    };

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.classList.add("in");
        io.unobserve(el);
        /* .6s fade, plus this item's stagger, plus a little slack. */
        setTimeout(settle, 700 + (parseInt(el.style.transitionDelay, 10) || 0), el);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });

    /* Stagger siblings inside a grid so cards cascade rather than pop together. */
    items.forEach(function (el, i) {
      var sibs = el.parentElement.querySelectorAll(":scope > .reveal");
      if (sibs.length > 1) {
        el.style.transitionDelay = (Array.prototype.indexOf.call(sibs, el) * 70) + "ms";
      }
      io.observe(el);
    });
  }
  root.classList.add("ready"); /* tells theme.js not to force everything visible */

  /* ---------- scroll spy ---------- */
  var strip = document.querySelector(".nav-links");
  var links = Array.prototype.slice.call(strip.querySelectorAll("a"));
  var sections = links
    .map(function (a) { return document.querySelector(a.getAttribute("href")); })
    .filter(Boolean);

  /* A single line just below the sticky nav decides the active section: the
     last section whose top has crossed it wins. A band would be ambiguous —
     clicking a link parks that section's top at scroll-padding-top (84px, or 74
     under the narrow header), so the previous section still occupies the sliver
     above it and would take the highlight. The line sits a few px below 84 so
     the clicked section lands on the winning side of it even after sub-pixel
     rounding. */
  var LINE = 92;

  if (sections.length) {
    var current = null;

    var spy = function () {
      var id = null;
      var atBottom = window.innerHeight + window.scrollY >=
                     document.documentElement.scrollHeight - 2;

      if (atBottom) {
        /* A short final section may never reach the line; claim it anyway. */
        id = sections[sections.length - 1].id;
      } else {
        for (var i = 0; i < sections.length; i++) {
          if (sections[i].getBoundingClientRect().top <= LINE) id = sections[i].id;
        }
      }

      if (id === current) return;
      current = id;

      var left = 0;
      links.forEach(function (a) {
        var on = a.getAttribute("href") === "#" + id;
        a.classList.toggle("active", on);
        if (on) {
          a.setAttribute("aria-current", "location");
          left = a.offsetLeft - (strip.clientWidth - a.offsetWidth) / 2;
        } else {
          a.removeAttribute("aria-current");
        }
      });
      /* On a phone the tabs are wider than the screen: centre the current one.
         On a desktop nothing overflows and this does nothing. */
      strip.scrollLeft = left;
    };

    /* Called straight from the scroll event rather than batched into a
       requestAnimationFrame: rAF is suspended while the tab is hidden, which
       would leave the highlight frozen on whatever was last on screen. Seven
       reads and no writes on the common path is cheap enough to run inline. */
    window.addEventListener("scroll", spy, { passive: true });
    window.addEventListener("resize", spy);
    spy();
  }

  /* ---------- footer year ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- visit count ----------
     Global total, so it needs a counter service — a static host cannot keep
     state. abacus.jasoncameron.dev is the only external origin the CSP allows,
     and only for connect-src, so it can return a number but never run code
     here. (It replaced api.counterapi.dev, which retired the keyless v1 API.)
     /hit both increments and returns the total, as { "value": n }. A counter
     untouched for six months expires, which a visited site never reaches.
     The count is public and unauthenticated: anyone who finds the endpoint can
     inflate it, which is acceptable for a vanity figure and would not be for
     anything load-bearing. On any failure the line stays hidden rather than
     showing a stale or wrong number. */
  var visits = document.getElementById("visits");
  var COUNTER = "https://abacus.jasoncameron.dev/hit/ersushilpaudel/site-visits";

  if (window.fetch) {
    fetch(COUNTER, { referrerPolicy: "no-referrer" })
      .then(function (res) { return res.ok ? res.json() : Promise.reject(res.status); })
      .then(function (data) {
        if (!data || typeof data.value !== "number") return;
        visits.textContent =
          data.value.toLocaleString() + (data.value === 1 ? " visit" : " visits");
        visits.hidden = false;
      })
      .catch(function () { /* counter unavailable — leave hidden */ });
  }
})();
