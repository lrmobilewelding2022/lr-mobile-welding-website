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

  // ---- Quote form -> mailto ----
  var form = document.getElementById('quote-form');
  if (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var fd = new FormData(form);
      var name     = (fd.get('name')     || '').toString().trim();
      var phone    = (fd.get('phone')    || '').toString().trim();
      var email    = (fd.get('email')    || '').toString().trim();
      var type     = (fd.get('type')     || '').toString().trim();
      var location = (fd.get('location') || '').toString().trim();
      var details  = (fd.get('details')  || '').toString().trim();

      if (!name || !email) {
        alert('Please add your name and email so we can get back to you.');
        return;
      }

      var subject = 'Quote request — ' + (type || 'Project') + (location ? ' — ' + location : '');
      var body = [
        'Name: ' + name,
        'Phone: ' + phone,
        'Email: ' + email,
        'Project type: ' + type,
        'Location: ' + location,
        '',
        'Details:',
        details,
        '',
        '— Sent from lrmobileweldingcontracting.com'
      ].join('\r\n');

      var href = 'mailto:lrmobilewelding@yahoo.com'
        + '?subject=' + encodeURIComponent(subject)
        + '&body='   + encodeURIComponent(body);

      // Open mail client
      window.location.href = href;
    });
  }
})();
