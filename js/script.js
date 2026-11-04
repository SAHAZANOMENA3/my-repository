/* Portfolio Nomena Sahaza : thème, copie, menu actif et animations.
   Les animations sont désactivées automatiquement si le visiteur a demandé
   moins de mouvement (prefers-reduced-motion). Sans JavaScript, tout le
   contenu reste visible. */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* ------------------------------------------------------------------
     Thème clair / sombre
     ------------------------------------------------------------------ */
  var themeBtn = $("#themeBtn");
  var darkQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function isDark() {
    var t = root.getAttribute("data-theme");
    if (t) return t === "dark";
    return !!(darkQuery && darkQuery.matches);
  }
  function syncThemeLabel() {
    themeBtn.setAttribute("aria-label", isDark() ? "Passer en thème clair" : "Passer en thème sombre");
  }
  themeBtn.addEventListener("click", function () {
    var next = isDark() ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
    syncThemeLabel();
  });
  if (darkQuery) {
    if (darkQuery.addEventListener) darkQuery.addEventListener("change", syncThemeLabel);
    else if (darkQuery.addListener) darkQuery.addListener(syncThemeLabel);
  }
  syncThemeLabel();

  /* ------------------------------------------------------------------
     Copie dans le presse-papiers
     ------------------------------------------------------------------ */
  var status = $("#status");
  function announce(msg) {
    status.textContent = "";
    setTimeout(function () { status.textContent = msg; }, 30);
  }

  $$(".copy").forEach(function (btn) {
    var timer;
    function flash(label, done) {
      btn.textContent = label;
      if (done) btn.setAttribute("data-done", "1"); else btn.removeAttribute("data-done");
      clearTimeout(timer);
      timer = setTimeout(function () {
        btn.textContent = "Copier";
        btn.removeAttribute("data-done");
      }, 1800);
    }
    function onCopied() {
      flash("Copié", true);
      announce("Copié dans le presse-papiers");
    }
    function onFallback() {
      var v = $(".v", btn.parentElement);
      var r = document.createRange();
      r.selectNodeContents(v);
      var s = window.getSelection();
      s.removeAllRanges();
      s.addRange(r);
      flash("Sélectionné", false);
      announce("Texte sélectionné, appuyez sur Ctrl+C ou Cmd+C pour le copier");
    }
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy");
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(onCopied, onFallback);
          return;
        }
      } catch (e) {}
      onFallback();
    });
  });

  /* ------------------------------------------------------------------
     Lien de menu actif selon la section visible
     ------------------------------------------------------------------ */
  var nav = $(".nav");
  var links = $$("a", nav);
  var byId = {};
  links.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });

  function setActive(id) {
    links.forEach(function (a) {
      if (a === byId[id]) {
        a.setAttribute("aria-current", "true");
        if (nav.scrollWidth > nav.clientWidth) {
          nav.scrollTo({
            left: a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2,
            behavior: reduceMotion ? "auto" : "smooth"
          });
        }
      } else {
        a.removeAttribute("aria-current");
      }
    });
  }

  var hasIO = "IntersectionObserver" in window;

  if (hasIO) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) setActive(e.target.id === "accueil" ? "" : e.target.id);
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    ["accueil", "apropos", "projets", "competences", "parcours", "contact"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) spy.observe(el);
    });
  }

  /* ------------------------------------------------------------------
     Barre de progression de lecture (dans l'en-tête)
     ------------------------------------------------------------------ */
  var bar = $("#progressBar");
  if (bar) {
    var ticking = false;
    var update = function () {
      var max = root.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
      ticking = false;
    };
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ------------------------------------------------------------------
     Animations (uniquement si le mouvement est autorisé)
     ------------------------------------------------------------------ */
  if (reduceMotion || !hasIO) {
    root.classList.add("ready");
    return;
  }

  /* 1. Séquence d'entrée du hero : chaque bloc monte à tour de rôle */
  var heroItems = $$(".hero .eyebrow, .hero h1, .hero .role, .hero .lead, .hero .cta, .hero .facts, .hero .portrait");
  heroItems.forEach(function (el, i) {
    el.classList.add("hero-item");
    el.style.setProperty("--i", i);
  });

  /* 2. Révélation au défilement, avec un léger décalage entre voisins */
  var revealTargets = $$(
    ".head, .about .text, .side > div, .project, .skill-row, .path li, .contact > div, .list"
  );
  revealTargets.forEach(function (el) { el.classList.add("reveal"); });

  $$(".feat").forEach(function (list) {
    $$("li", list).forEach(function (li, i) {
      li.classList.add("reveal");
      li.style.setProperty("--d", Math.min(i, 5) * 80 + "ms");
    });
  });
  $$(".skills .skill-row, .path li").forEach(function (el, i, all) {
    el.style.setProperty("--d", (i % 3) * 60 + "ms");
  });

  var revealIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in");
      revealIO.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  $$(".reveal").forEach(function (el) { revealIO.observe(el); });

  /* 3. Jauges de langues : les segments se remplissent l'un après l'autre */
  $$(".lang").forEach(function (lang, m) {
    var meter = $(".meter", lang);
    meter.style.setProperty("--m", m);
    $$("i", meter).forEach(function (seg, k) { seg.style.setProperty("--k", k); });
  });
  var meterIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in");
      meterIO.unobserve(e.target);
    });
  }, { threshold: 0.6 });
  $$(".meter").forEach(function (m) { meterIO.observe(m); });

  /* 4. Léger décalage de la photo au défilement (parallaxe discrète) */
  var portrait = $(".portrait img");
  if (portrait && window.matchMedia("(min-width: 861px)").matches) {
    var pTick = false;
    var moveImg = function () {
      var y = Math.min(window.scrollY, 600) * 0.06;
      portrait.style.transform = "translateY(" + y.toFixed(1) + "px)";
      pTick = false;
    };
    window.addEventListener("scroll", function () {
      if (!pTick) { pTick = true; requestAnimationFrame(moveImg); }
    }, { passive: true });
  }

  /* Tout est prêt : le filet de sécurité de index.html ne se déclenchera pas */
  root.classList.add("ready");
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { root.classList.add("hero-ready"); });
  });
})();
