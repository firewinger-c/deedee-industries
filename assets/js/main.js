/* =========================================================
   Dee Dee Industries — site behaviour
   ========================================================= */
(function () {
  'use strict';

  /* ---- sticky header ---- */
  var hdr = document.querySelector('.hdr');
  var totop = document.querySelector('.totop');

  function onScroll() {
    var y = window.scrollY;
    if (hdr) hdr.classList.toggle('is-stuck', y > 20);
    if (totop) totop.classList.toggle('is-on', y > 700);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---- mobile drawer ---- */
  var burger = document.querySelector('.burger');
  if (burger) {
    burger.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      document.body.style.overflow = open ? 'hidden' : '';
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
  document.querySelectorAll('.drawer a').forEach(function (a) {
    a.addEventListener('click', function () {
      document.body.classList.remove('nav-open');
      document.body.style.overflow = '';
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.body.classList.contains('nav-open')) {
      document.body.classList.remove('nav-open');
      document.body.style.overflow = '';
    }
  });

  /* ---- back to top ---- */
  if (totop) {
    totop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---- reveal on scroll ----
     Content must never be left invisible. If IntersectionObserver is missing
     or never fires (some embedded/background renderers), everything is shown. */
  var revealables = document.querySelectorAll('[data-reveal]');
  function showAll() {
    // bypass the transition too — a stalled transition would leave opacity at 0
    document.documentElement.classList.add('reveal-off');
    revealables.forEach(function (el) { el.classList.add('is-in'); });
  }
  if ('IntersectionObserver' in window && revealables.length) {
    var ioFired = false;
    var io = new IntersectionObserver(function (entries) {
      ioFired = true;
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });
    revealables.forEach(function (el) { io.observe(el); });

    // safety net: if the observer never reported, drop the effect entirely
    setTimeout(function () { if (!ioFired) showAll(); }, 1200);
  } else {
    showAll();
  }

  /* ---- animated counters ---- */
  var counters = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window && counters.length) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        cio.unobserve(en.target);
        var el = en.target;
        var end = parseFloat(el.getAttribute('data-count'));
        var dur = 1500;
        var t0 = performance.now();
        (function tick(now) {
          var p = Math.min((now - t0) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(end * eased).toString();
          if (p < 1) requestAnimationFrame(tick);
        })(t0);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ---- accordion ---- */
  document.querySelectorAll('.acc__q').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.closest('.acc__item');
      var panel = item.querySelector('.acc__a');
      var open = item.classList.contains('is-open');

      // close siblings within the same .acc
      var acc = item.closest('.acc');
      if (acc) {
        acc.querySelectorAll('.acc__item.is-open').forEach(function (sib) {
          if (sib === item) return;
          sib.classList.remove('is-open');
          sib.querySelector('.acc__a').style.height = '0px';
          sib.querySelector('.acc__q').setAttribute('aria-expanded', 'false');
        });
      }

      item.classList.toggle('is-open', !open);
      btn.setAttribute('aria-expanded', !open ? 'true' : 'false');
      panel.style.height = !open ? panel.scrollHeight + 'px' : '0px';
    });
  });

  /* ---- product filter (products page) ---- */
  var filters = document.querySelectorAll('[data-filter]');
  if (filters.length) {
    filters.forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-filter');
        filters.forEach(function (x) { x.classList.remove('is-active'); });
        b.classList.add('is-active');
        document.querySelectorAll('[data-cat]').forEach(function (card) {
          var show = key === 'all' || card.getAttribute('data-cat') === key;
          card.style.display = show ? '' : 'none';
        });
      });
    });
  }

  /* ---- enquiry form (front-end validation only, no backend yet) ---- */
  document.querySelectorAll('form[data-validate]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;

      form.querySelectorAll('[required]').forEach(function (input) {
        var field = input.closest('.field');
        var bad = !input.value.trim();
        if (!bad && input.type === 'email') {
          bad = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.value.trim());
        }
        if (!bad && input.name === 'phone') {
          bad = input.value.replace(/\D/g, '').length < 8;
        }
        input.classList.toggle('is-bad', bad);
        if (field) field.classList.toggle('has-err', bad);
        if (bad) ok = false;
      });

      if (!ok) {
        var first = form.querySelector('.is-bad');
        if (first) first.focus();
        return;
      }

      // the confirmation block may sit inside the form or just above it
      var note = form.querySelector('.form__ok') ||
                 (form.parentNode && form.parentNode.querySelector('.form__ok'));
      if (note) {
        note.classList.add('is-on');
        note.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      form.reset();
    });

    form.querySelectorAll('input,textarea,select').forEach(function (input) {
      input.addEventListener('input', function () {
        input.classList.remove('is-bad');
        var f = input.closest('.field');
        if (f) f.classList.remove('has-err');
      });
    });
  });

  /* ---- current year ---- */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
