// Zuno website motion, same settings as christopherbiguet.com: Lenis smooth scroll (duration 0.9,
// expo ease), a short reveal-on-scroll (first screen and anchor jumps never wait), blur-up images and the nav wordmark that slides in after the hero.
// Zuno's own pieces: the hero flashcard, the daily loop's sticky phone, the line to try and the
// documents' table of contents. Motion is skipped with "Reduce motion".
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Reveal on scroll. Everything is visible by default; only elements still below the fold get
  // .reveal-wait, and they fade in (240 ms, ≤60 ms stagger) as normal scrolling brings them up.
  // Anything on screen after a jump (nav link, #hash, restored scroll, End key) shows at once.
  var pending = [];
  function absTop(el) { return el.getBoundingClientRect().top + window.scrollY; }
  function showNow(el) { el.classList.remove("reveal-wait"); el.classList.add("is-visible"); if (io) io.unobserve(el); }
  // Show at once every waiting element above document position y (default: the bottom of the screen).
  function showAbove(y) {
    if (!pending.length) return;
    if (y === undefined) y = window.scrollY + window.innerHeight;
    pending = pending.filter(function (el) {
      if (!el.classList.contains("reveal-wait") || el.classList.contains("is-visible")) return false;
      if (absTop(el) < y) { showNow(el); return false; }
      return true;
    });
  }
  var io = !reduce && "IntersectionObserver" in window && new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); }
    });
  }, { threshold: 0, rootMargin: "0px 0px 40px 0px" });
  try { var hashEl = location.hash && document.querySelector(location.hash); } catch (e) { hashEl = null; }
  if (io) {
    // A #hash on load: the browser will jump there, so treat that section as already on screen.
    var fold = window.scrollY + window.innerHeight;
    if (hashEl) fold = Math.max(fold, absTop(hashEl) + window.innerHeight);
    document.querySelectorAll(".reveal").forEach(function (el) {
      if (absTop(el) < fold) return;
      if (el.dataset.delay) el.style.setProperty("--d", Math.min(60, Math.round(el.dataset.delay / 4)) + "ms");
      el.classList.add("reveal-wait");
      pending.push(el);
      io.observe(el);
    });
  }

  // Blur-up images
  document.querySelectorAll("img.blur-in").forEach(function (img) {
    if (img.complete) img.classList.add("is-loaded");
    else img.addEventListener("load", function () { img.classList.add("is-loaded"); });
  });

  // Wordmark in the pill nav once the hero is passed (always shown on pages without a hero)
  var mark = document.querySelector(".nav-mark");
  var hero = document.querySelector(".hero");
  var lastY = window.scrollY;
  function onScroll() {
    // A jump (restored scroll, End key, scrollbar drag): show what's on screen and above at once.
    var y = window.scrollY;
    if (Math.abs(y - lastY) > window.innerHeight * 0.5) showAbove();
    lastY = y;
    if (mark) mark.classList.toggle("is-shown", !hero || window.scrollY > hero.offsetHeight * 0.6);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Language menu (globe): remember the choice, close on a tap outside or Escape
  var lang = document.querySelector(".lang");
  if (lang) {
    lang.querySelectorAll("a[data-lang]").forEach(function (a) {
      a.addEventListener("click", function () { try { localStorage.setItem("zuno-lang", a.dataset.lang); } catch (e) {} });
    });
    document.addEventListener("click", function (e) { if (!lang.contains(e.target)) lang.open = false; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && lang.open) { lang.open = false; lang.querySelector("summary").focus(); } });
  }

  // Hero flashcard: tap to flip (it also flips on its own)
  var flip = document.querySelector(".flip");
  if (flip) flip.addEventListener("click", function () { flip.classList.toggle("is-flipped"); });

  // Daily loop: the sticky phone shows the screen of the step being read
  var shots = document.querySelectorAll(".loop-stage img");
  var steps = document.querySelectorAll(".loop-step");
  if (steps.length) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        steps.forEach(function (s) { s.classList.toggle("is-current", s === e.target); });
        var i = +e.target.dataset.screen;
        shots.forEach(function (img, k) { img.classList.toggle("is-active", k === i); });
      });
    }, { rootMargin: "-45% 0px -45% 0px" });
    steps.forEach(function (s) { so.observe(s); });
    steps[0].classList.add("is-current");
  }

  // Try a line: the app's accepted answers for 你家在哪里？ (grammar-drills.json and drills-fr.json, L1.G04.c1)
  var form = document.getElementById("line");
  if (form) {
    var fr = document.documentElement.lang === "fr";
    var t = fr ? {
      accepted: ["Où est ta maison ?", "Où habites-tu ?", "Ta maison est où ?"],
      extra: ["Où habitez-vous ?", "Où est votre maison ?", "Tu habites où ?", "Vous habitez où ?"],
      note: "在 + lieu = « se trouve à ». 哪里 « où » reste à la fin.",
      near: function (a) { return /\bou\b/.test(a) && /(maison|habit|vis|vivez|domicile|chez)/.test(a); },
      ok: "Correct !", almost: "Presque !", would: "Zuno accepterait : ", miss: "Pas tout à fait", retry: "Réessaie, ou affiche la réponse.", also: "Aussi accepté : "
    } : {
      accepted: ["Where is your home?", "Where do you live?", "Where's your house?"],
      extra: [],
      note: "在 + place = “is at”. 哪里 “where” stays at the end.",
      near: function (a) { return /where/.test(a) && /(home|house|live)/.test(a); },
      ok: "Correct!", almost: "Almost!", would: "Zuno would accept: ", miss: "Not quite", retry: "Try again, or reveal the answer.", also: "Also accepted: "
    };
    var input = document.getElementById("line-input");
    var out = document.getElementById("line-verdict");
    var norm = function (s) {
      s = s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, "'").replace(/where's/g, "where is");
      return s.replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
    };
    var show = function (cls, title, text) { out.className = "line-verdict " + cls; out.innerHTML = "<b>" + title + "</b>" + text; };
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var a = norm(input.value);
      if (!a) { input.focus(); return; }
      var ok = t.accepted.concat(t.extra).some(function (x) { return norm(x) === a; });
      if (ok) show("hit", t.ok, t.note);
      else if (t.near(a)) show("hit", t.almost, t.would + t.accepted[0]);
      else show("miss", t.miss, t.retry);
    });
    document.getElementById("line-reveal").addEventListener("click", function () {
      show("hit", t.accepted[0], t.also + t.accepted.slice(1).join(" · ") + "<br>" + t.note);
    });
  }

  // Documents: a table of contents from the section headings
  var toc = document.querySelector(".toc");
  if (toc) {
    var heads = document.querySelectorAll(".doc h2");
    heads.forEach(function (h, i) {
      h.id = h.id || "s" + (i + 1);
      var a = document.createElement("a");
      a.href = "#" + h.id; a.textContent = h.textContent;
      toc.appendChild(a);
    });
    if (heads.length < 3) { toc.parentElement.classList.add("no-toc"); toc.remove(); }
    else {
      var links = toc.querySelectorAll("a");
      var to = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          links.forEach(function (l) { l.classList.toggle("is-current", l.getAttribute("href") === "#" + e.target.id); });
        });
      }, { rootMargin: "0px 0px -70% 0px" });
      heads.forEach(function (h) { to.observe(h); });
    }
  }

  // Lenis smooth scroll
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({
      duration: 0.9,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      syncTouch: false
    });
    lenis.on("scroll", onScroll);
  }
  // In-page links (nav, "Try a line"): the target section and everything passed on the way show at once.
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (ev) {
      var t = a.getAttribute("href").length > 1 && document.querySelector(a.getAttribute("href"));
      if (!t) return;
      showAbove(absTop(t) + window.innerHeight);
      if (lenis) { ev.preventDefault(); lenis.scrollTo(t, { offset: -90 }); history.replaceState(null, "", a.getAttribute("href")); }
    });
  });
  // Hash changes that don't come from a click (back/forward, typed URL): same rule.
  window.addEventListener("hashchange", function () {
    try { var t = location.hash && document.querySelector(location.hash); } catch (e) { t = null; }
    if (t) showAbove(absTop(t) + window.innerHeight);
  });
  // Opened at #levels, #faq…: the browser jumps there before the web fonts arrive, and the text
  // above then grows. Land on the section again once fonts and images are in, unless the visitor moved.
  if (hashEl) {
    var moved = false;
    ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (n) { window.addEventListener(n, function () { moved = true; }, { passive: true, once: true }); });
    var land = function () {
      if (moved) return;
      var y = absTop(hashEl);
      if (Math.abs(y - window.scrollY) > 2) { window.scrollTo({ top: y, behavior: "instant" }); if (lenis) lenis.scrollTo(y, { immediate: true }); }
      showAbove();
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(land);
    window.addEventListener("load", land);
  }
  if (lenis) {
    (function raf(time) { lenis.raf(time); requestAnimationFrame(raf); })(0);
  }
})();
