/* =========================================================
   Dee Dee Industries — site behaviour
   Motion rule: nothing may leave content permanently invisible.
   Every reveal has a fallback that force-shows it.
   ========================================================= */
(function () {
  'use strict';

  var reduced = window.matchMedia &&
                window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------- helpers */
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  /* ---------------------------------------------------- line splitting
     Wraps a plain-text heading into per-line masks so each line can
     slide up independently. Only touches headings with no child
     elements — anything with inline markup keeps the simple fade. */
  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function splitLines(el) {
    var source = el.getAttribute('data-text');
    if (source === null) {
      if (el.childElementCount > 0) return false;   // has <em>/<br> — skip
      source = el.textContent.replace(/\s+/g, ' ').trim();
      if (!source) return false;
      el.setAttribute('data-text', source);
    }

    // lay every word out individually so we can read its line box
    var words = source.split(' ');
    var probe = document.createDocumentFragment();
    var spans = words.map(function (w) {
      var s = document.createElement('span');
      s.textContent = w;
      s.style.display = 'inline-block';
      probe.appendChild(s);
      probe.appendChild(document.createTextNode(' '));
      return s;
    });
    el.textContent = '';
    el.appendChild(probe);

    // group words that share a vertical offset
    var lines = [], current = null, lastTop = null;
    spans.forEach(function (s) {
      var top = s.offsetTop;
      if (lastTop === null || Math.abs(top - lastTop) > 2) {
        lastTop = top;
        current = [];
        lines.push(current);
      }
      current.push(s.textContent);
    });

    if (!lines.length) { el.textContent = source; return false; }

    // joined with a real space so textContent / copy-paste keeps word
    // boundaries — .ln is display:block, so the space never renders
    el.innerHTML = lines.map(function (l) {
      return '<span class="ln"><span>' + escapeHtml(l.join(' ')) + '</span></span>';
    }).join(' ');
    return true;
  }

  /* ---------------------------------------------------- auto-tag motion */
  if (!reduced) {
    $$('.frame').forEach(function (el) { el.classList.add('clipwipe'); });
    $$('.hero__panel, .frame').forEach(function (el) { el.classList.add('par'); });
  }

  /* ---------------------------------------------------- reveal observer
     Set up immediately — these elements start at opacity:0, so any delay
     here would leave the page visibly blank. Split headings are added
     later (they need font metrics) and are plain visible text until then. */
  var revealables = $$('[data-reveal], .clipwipe, .rule, .eyebrow');
  var io = null;

  function showAll() {
    document.documentElement.classList.add('reveal-off');
    revealables.forEach(function (el) { el.classList.add('is-in'); });
    $$('[data-split]').forEach(function (el) { el.classList.add('is-in'); });
  }

  if ('IntersectionObserver' in window) {
    var ioFired = false;
    io = new IntersectionObserver(function (entries) {
      ioFired = true;
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
    revealables.forEach(function (el) { io.observe(el); });

    // safety net: if the observer never reported, abandon the effect
    setTimeout(function () { if (!ioFired) showAll(); }, 1200);
  } else {
    showAll();
  }

  /* ---------------------------------------------------- split headings
     MUST run after the webfont loads: measuring line boxes against the
     fallback face produces wrong break points that don't match the
     final render. */
  var splitTargets = [];

  function applySplits() {
    splitTargets.forEach(function (el) {
      if (!splitLines(el)) return;
      el.setAttribute('data-split', '');
      var r = el.getBoundingClientRect();
      var inView = r.top < window.innerHeight && r.bottom > 0;
      if (inView || !io) {
        // already on screen — reveal on the next frame so it animates
        // rather than flashing from visible to hidden
        requestAnimationFrame(function () { el.classList.add('is-in'); });
      } else {
        io.observe(el);
      }
    });
  }

  function whenFontsReady(cb) {
    var done = false;
    function go() { if (!done) { done = true; cb(); } }
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      document.fonts.ready.then(go);
      setTimeout(go, 1500);          // never block on a stalled font request
    } else {
      go();
    }
  }

  if (!reduced) {
    splitTargets = $$('.phero h1, .shead h2, .split__body h2, .cta h2')
      .filter(function (el) {
        return el.childElementCount === 0 && el.textContent.trim().length > 0;
      });
    if (splitTargets.length) whenFontsReady(applySplits);
  }

  // re-measure on resize — line breaks move with the container
  var resizeTimer;
  window.addEventListener('resize', function () {
    if (reduced || !splitTargets.length) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      splitTargets.forEach(function (el) {
        if (!el.hasAttribute('data-split')) return;
        var wasIn = el.classList.contains('is-in');
        if (splitLines(el) && wasIn) el.classList.add('is-in');
      });
    }, 200);
  });

  /* ---------------------------------------------------- scroll pipeline
     One rAF-throttled handler drives header, progress, back-to-top
     and parallax so we never stack multiple scroll listeners. */
  var hdr     = $('.hdr');
  var totop   = $('.totop');
  var progBar = $('.progress span');
  var parItems = reduced ? [] : $$('.par');
  var ticking = false;

  function frame() {
    ticking = false;
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var vh = window.innerHeight;

    if (hdr) hdr.classList.toggle('is-stuck', y > 20);
    if (totop) totop.classList.toggle('is-on', y > 700);

    if (progBar) {
      var max = (document.documentElement.scrollHeight - vh) || 1;
      var p = Math.min(Math.max(y / max, 0), 1);
      progBar.style.transform = 'scaleX(' + p + ')';
    }

    for (var i = 0; i < parItems.length; i++) {
      var el = parItems[i];
      var r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;      // offscreen
      var centre = r.top + r.height / 2;
      var offset = (centre - vh / 2) / vh;                     // -1 .. 1
      el.style.setProperty('--py', (offset * -22).toFixed(2) + 'px');
    }
  }

  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  frame();

  /* ---------------------------------------------------- mobile drawer */
  var burger = $('.burger');
  if (burger) {
    burger.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      document.body.style.overflow = open ? 'hidden' : '';
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
  $$('.drawer a').forEach(function (a) {
    a.addEventListener('click', function () {
      document.body.classList.remove('nav-open');
      document.body.style.overflow = '';
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.body.classList.contains('nav-open')) {
      document.body.classList.remove('nav-open');
      document.body.style.overflow = '';
      if (burger) burger.setAttribute('aria-expanded', 'false');
    }
  });

  /* ---------------------------------------------------- back to top */
  if (totop) {
    totop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  /* ---------------------------------------------------- counters */
  var counters = $$('[data-count]');
  if ('IntersectionObserver' in window && counters.length) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        cio.unobserve(en.target);
        var el = en.target;
        var end = parseFloat(el.getAttribute('data-count'));
        if (reduced) { el.textContent = String(end); return; }
        var dur = 1800, t0 = performance.now();
        (function tick(now) {
          var p = Math.min((now - t0) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 4);
          el.textContent = Math.round(end * eased).toString();
          if (p < 1) requestAnimationFrame(tick);
        })(t0);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ---------------------------------------------------- accordion */
  $$('.acc__q').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.closest('.acc__item');
      var panel = item.querySelector('.acc__a');
      var open = item.classList.contains('is-open');
      var acc = item.closest('.acc');

      if (acc) {
        $$('.acc__item.is-open', acc).forEach(function (sib) {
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

  /* ---------------------------------------------------- product filter */
  var filters = $$('[data-filter]');
  if (filters.length) {
    filters.forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-filter');
        filters.forEach(function (x) { x.classList.remove('is-active'); });
        b.classList.add('is-active');
        $$('[data-cat]').forEach(function (card) {
          var show = key === 'all' || card.getAttribute('data-cat') === key;
          card.style.display = show ? '' : 'none';
        });
      });
    });
  }

  /* ---------------------------------------------------- enquiry form
     Front-end validation only — no backend wired up yet. */
  $$('form[data-validate]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;

      $$('[required]', form).forEach(function (input) {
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
        var first = $('.is-bad', form);
        if (first) first.focus();
        return;
      }

      // the confirmation block may sit inside the form or just above it
      var note = $('.form__ok', form) ||
                 (form.parentNode && $('.form__ok', form.parentNode));
      if (note) {
        note.classList.add('is-on');
        note.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
      }
      form.reset();
    });

    $$('input,textarea,select', form).forEach(function (input) {
      input.addEventListener('input', function () {
        input.classList.remove('is-bad');
        var f = input.closest('.field');
        if (f) f.classList.remove('has-err');
      });
    });
  });

  /* ---------------------------------------------------- current year */
  $$('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
