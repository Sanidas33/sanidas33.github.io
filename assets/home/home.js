(function () {
  var navToggle = document.getElementById("navToggle");
  var siteNav = document.getElementById("siteNav");
  if (navToggle && siteNav) {
    navToggle.addEventListener("click", function () {
      var open = siteNav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      navToggle.setAttribute("aria-label", open ? "Close navigation" : "Toggle navigation");
    });
  }

  var filters = document.querySelectorAll(".filters button");
  filters.forEach(function (btn) {
    btn.addEventListener("click", function () {
      filters.forEach(function (other) { other.classList.remove("is-on"); });
      btn.classList.add("is-on");
      var key = btn.getAttribute("data-k");
      document.querySelectorAll(".plate, .index-row[data-f], .sheet[data-f], .text-index__row[data-f]").forEach(function (item) {
        var tags = item.getAttribute("data-f") || "";
        item.classList.toggle("is-hidden", key !== "all" && tags.indexOf(key) === -1);
      });
    });
  });

  var roomLinks = Array.prototype.slice.call(document.querySelectorAll(".site-nav a[href^='#']"));
  if (roomLinks.length) {
    window.addEventListener("scroll", function () {
      var current = null;
      roomLinks.forEach(function (link) {
        var el = document.querySelector(link.getAttribute("href"));
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.38) current = link;
      });
      roomLinks.forEach(function (link) {
        link.classList.toggle("is-on", link === current);
      });
    }, { passive: true });
  }

  function canUseWebGL() {
    try {
      var canvas = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (canvas.getContext("webgl") || canvas.getContext("experimental-webgl")));
    } catch (err) {
      return false;
    }
  }

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var small = window.matchMedia("(max-width: 900px)").matches;
  if (reduce || small || !canUseWebGL()) return;

  var loaded = false;
  function loadModels() {
    if (loaded) return;
    loaded = true;
    import("/assets/home/station.js").then(function (mod) {
      var station = document.getElementById("station-canvas");
      var equipment = document.getElementById("equipment-canvas");
      if (station) mod.mountStation(station);
      if (equipment) mod.mountEquipment(equipment);
    }).catch(function () {
      loaded = false;
    });
  }

  var targets = [document.getElementById("operations"), document.getElementById("equipment")].filter(Boolean);
  if (!targets.length) return;

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          loadModels();
          io.disconnect();
        }
      });
    }, { rootMargin: "240px 0px" });
    targets.forEach(function (el) { io.observe(el); });
  } else {
    window.addEventListener("load", loadModels);
  }
})();
