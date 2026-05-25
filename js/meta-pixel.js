// LR Mobile Welding & Contracting — Meta (Facebook) Pixel
// -------------------------------------------------------------
// To activate: replace YOUR_PIXEL_ID below with the 15–16 digit
// Pixel ID from Meta Events Manager, then commit + push.
// While YOUR_PIXEL_ID is still set, this script is INERT (does nothing).
// -------------------------------------------------------------
(function () {
  'use strict';

  var PIXEL_ID = 'YOUR_PIXEL_ID'; // <-- swap this string when ready

  // Safety: if not configured yet, expose no-op helpers and exit.
  if (!PIXEL_ID || PIXEL_ID === 'YOUR_PIXEL_ID') {
    window.lrTrackLead = function () {};
    window.lrTrackContact = function () {};
    return;
  }

  // ---- Standard Meta Pixel base code ----
  !function (f, b, e, v, n, t, s) {
    if (f.fbq) return;
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = !0;
    n.version = '2.0';
    n.queue = [];
    t = b.createElement(e);
    t.async = !0;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

  fbq('init', PIXEL_ID);
  fbq('track', 'PageView');

  // ---- Public helpers used by main.js ----
  window.lrTrackLead = function (extra) {
    try {
      fbq('track', 'Lead', Object.assign({
        content_name: 'Quote Request',
        content_category: 'Welding / Metal Buildings',
        currency: 'USD',
      }, extra || {}));
    } catch (e) {}
  };

  window.lrTrackContact = function (method) {
    try {
      fbq('track', 'Contact', {
        content_name: method === 'email' ? 'Email Click' : 'Phone Click',
        content_category: method || 'phone',
      });
    } catch (e) {}
  };

  // ---- Auto-wire tel: and mailto: clicks ----
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest && ev.target.closest('a');
    if (!a || !a.href) return;
    if (a.href.indexOf('tel:') === 0) {
      window.lrTrackContact('phone');
    } else if (a.href.indexOf('mailto:') === 0) {
      window.lrTrackContact('email');
    }
  }, true);
})();
