// LR Mobile Welding & Contracting — front-end behavior
(function () {
  'use strict';

  // ---- Year ----
  var yr = document.getElementById('yr');
  if (yr) yr.textContent = new Date().getFullYear();

  // ---- Mobile menu ----
  var toggle = document.querySelector('.nav-toggle');
  var menu = document.getElementById('mobile-menu');
  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      if (open) { menu.setAttribute('hidden', ''); }
      else { menu.removeAttribute('hidden'); }
    });
    // Close on link click
    menu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        toggle.setAttribute('aria-expanded', 'false');
        menu.setAttribute('hidden', '');
      });
    });
  }

  // ---- Scroll reveal (subtle, opt-in) ----
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var targets = document.querySelectorAll('.section-head, .hero-content, .strip-list, .service-card, .why-card, .two-col-text, .two-col-media, .quote-form, .contact-direct');
    targets.forEach(function (el) { el.classList.add('reveal'); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    targets.forEach(function (el) { io.observe(el); });
  }

  // ---- Quote form -> Cloudflare Worker CRM ----
  var form = document.getElementById('quote-form');
  if (form) {
    var btn = document.getElementById('quote-submit');
    var statusEl = document.getElementById('quote-status');

    function setStatus(msg, kind) {
      if (!statusEl) return;
      statusEl.textContent = msg || '';
      statusEl.className = 'form-status' + (kind ? ' form-status--' + kind : '');
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();

      var fd = new FormData(form);
      var payload = {
        name:     (fd.get('name')     || '').toString().trim(),
        phone:    (fd.get('phone')    || '').toString().trim(),
        email:    (fd.get('email')    || '').toString().trim(),
        type:     (fd.get('type')     || '').toString().trim(),
        location: (fd.get('location') || '').toString().trim(),
        details:  (fd.get('details')  || '').toString().trim(),
        website:  (fd.get('website')  || '').toString().trim(), // honeypot
        source:   window.location.href,
      };

      if (!payload.name || !payload.email) {
        setStatus('Please add your name and email so we can get back to you.', 'error');
        return;
      }

      if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
      setStatus('Sending your project details…');

      fetch('https://lr-crm.luke-b56.workers.dev/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
        .then(function (res) { return res.json().then(function (j) { return { ok: res.ok, j: j }; }); })
        .then(function (r) {
          if (r.ok && r.j && r.j.ok) {
            // Fire Meta Pixel Lead event
            if (typeof window.lrTrackLead === 'function') {
              window.lrTrackLead({ project_type: payload.type, location: payload.location });
            }
            form.reset();
            setStatus('Got it — we received your project details and will reach out shortly. For urgent jobs, call (512) 965-6429.', 'success');
            if (btn) { btn.textContent = 'Sent ✓'; }
          } else {
            var msg = (r.j && r.j.error) || 'Something went wrong sending the form.';
            setStatus(msg + ' You can also email luke@lrmobileweldingcontracting.com or call (512) 965-6429.', 'error');
            if (btn) { btn.disabled = false; btn.textContent = 'Send Project Details'; }
          }
        })
        .catch(function () {
          setStatus('Network error. Please email luke@lrmobileweldingcontracting.com or call (512) 965-6429.', 'error');
          if (btn) { btn.disabled = false; btn.textContent = 'Send Project Details'; }
        });
    });
  }
})();
