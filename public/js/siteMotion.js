/*
 * Storefront motion: smooth scrolling (Lenis), scroll-in reveals (Motion),
 * and a navbar that hides on scroll down and returns on scroll up.
 *
 * Loaded by views/partials/User/navBar.ejs after the Lenis and Motion CDN
 * scripts. Everything here is progressive: if a library fails to load or the
 * visitor prefers reduced motion, the page simply works without the effect.
 */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nav = document.querySelector('.header-nav');

  /* ---------- Navbar: hide on scroll down, show on scroll up ---------- */
  (function setupNavAutoHide() {
    if (!nav) return;

    var lastY = window.scrollY;
    var ticking = false;
    var THRESHOLD = 6; // ignore tiny jitters

    function navLocked() {
      // Keep the bar visible while its menu or search is open, or it has focus
      var collapse = nav.querySelector('.navbar-collapse.show, .navbar-collapse.collapsing');
      var search = document.getElementById('navSearchPanel');
      return Boolean(collapse) || (search && !search.hidden && !search.classList.contains('is-inline')) || nav.contains(document.activeElement) && document.activeElement !== document.body;
    }

    function update() {
      ticking = false;
      var y = window.scrollY;
      var delta = y - lastY;

      if (y <= nav.getBoundingClientRect().height) {
        nav.classList.remove('nav-hidden');
      } else if (Math.abs(delta) >= THRESHOLD) {
        if (delta > 0 && !navLocked()) {
          nav.classList.add('nav-hidden');
        } else if (delta < 0) {
          nav.classList.remove('nav-hidden');
        }
      } else {
        return; // keep lastY so slow scrolls still add up
      }

      nav.classList.toggle('nav-scrolled', y > 8);
      lastY = y;
    }

    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });

    // Bring it back whenever someone tabs into it
    nav.addEventListener('focusin', function () {
      nav.classList.remove('nav-hidden');
    });

    nav.classList.toggle('nav-scrolled', window.scrollY > 8);
  })();

  if (reduceMotion) return;

  /* ---------- Smooth scrolling (Lenis) ---------- */
  (function setupLenis() {
    if (typeof window.Lenis !== 'function') return;
    // Touch devices already have native momentum scrolling
    if (window.matchMedia('(pointer: coarse)').matches) return;

    // Let inner scroll areas (modals, dropdowns, scrollable lists) scroll on their own
    function hasOwnScroll(node) {
      for (var el = node; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
        if (el.matches && el.matches('.modal, .swal2-container, [data-lenis-prevent]')) return true;
        var style = window.getComputedStyle(el);
        if (/(auto|scroll)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 1) return true;
      }
      return false;
    }

    var lenis = new window.Lenis({
      duration: 1.1,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      prevent: hasOwnScroll
    });

    function raf(time) {
      lenis.raf(time);
      window.requestAnimationFrame(raf);
    }
    window.requestAnimationFrame(raf);

    window.subtletyLenis = lenis;

    // Smooth-scroll same-page anchors (#section). Bare "#" links are buttons, so leave them alone.
    document.addEventListener('click', function (e) {
      var link = e.target.closest && e.target.closest('a[href^="#"]');
      if (!link || e.defaultPrevented) return;
      var id = link.getAttribute('href').slice(1);
      if (!id) return;
      var target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: -24 });
      if (history.pushState) history.pushState(null, '', '#' + id);
    });

    // Pause while a Bootstrap modal or SweetAlert dialog is open
    if (window.jQuery) {
      window.jQuery(document)
        .on('show.bs.modal', function () { lenis.stop(); })
        .on('hidden.bs.modal', function () { lenis.start(); });
    }
    new MutationObserver(function () {
      if (document.body.classList.contains('swal2-shown')) {
        lenis.stop();
      } else if (!document.body.classList.contains('modal-open')) {
        lenis.start();
      }
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  })();

  /* ---------- Scroll-in reveals (Motion) ---------- */
  (function setupReveals() {
    var M = window.Motion;
    if (!M || typeof M.animate !== 'function' || typeof M.inView !== 'function') return;

    var EASE = [0.22, 1, 0.36, 1];

    // [selector, distance in px]. Siblings that enter together are staggered.
    // Only content further down the page animates: anything already on screen
    // when the page opens is left alone, so navigating never flashes or jumps.
    // Page chrome (account sidebar, page titles, auth panels) never animates.
    var groups = [
      ['.section-head', 18],
      ['.trust-item', 16],
      ['.card-div', 28],
      ['.review-card', 24],
      ['.return-step', 24],
      ['.site-footer__col', 16]
    ];

    var seen = new WeakSet();

    // Cards with their own hover transitions (reviews, return steps) would
    // otherwise animate the hand-off back to their resting position and
    // "bounce" once. Transitions stay off until the card has settled.
    function clearInline(el) {
      el.style.opacity = '';
      el.style.transform = '';
      void el.offsetWidth; // apply the resting position with transitions still off
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { el.style.transition = ''; });
      });
    }

    groups.forEach(function (group) {
      var nodes = document.querySelectorAll(group[0]);
      var distance = group[1];

      Array.prototype.forEach.call(nodes, function (el) {
        if (seen.has(el)) return;
        seen.add(el);

        // Already visible on first paint: show it as-is
        if (el.getBoundingClientRect().top < window.innerHeight) return;

        // Stagger by position among siblings, so a row of cards ripples in
        var index = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
        var delay = (index % 4) * 0.07;

        el.style.transition = 'none';
        el.style.opacity = '0';
        el.style.transform = 'translateY(' + distance + 'px)';

        M.inView(el, function () {
          var controls = M.animate(el, { opacity: [0, 1], transform: ['translateY(' + distance + 'px)', 'translateY(0px)'] }, {
            duration: 0.7,
            delay: delay,
            ease: EASE
          });
          // Motion writes the final keyframe after resolving, so clear on the next frame
          var done = function () { setTimeout(function () { clearInline(el); }, 60); };
          if (controls && typeof controls.then === 'function') {
            controls.then(done, done);
          } else if (controls && controls.finished) {
            controls.finished.then(done, done);
          } else {
            setTimeout(done, (0.7 + delay) * 1000);
          }
        }, { amount: 0.15 });
      });
    });
  })();
})();
