/*
 * GA4 lead events. Loaded on every page; relies on the inline gtag snippet.
 *
 * Privacy: never send form field values or link targets. Event parameters are
 * limited to where on the site the action happened.
 */
(function () {
  'use strict';

  var PENDING_KEY = 'scd_lead_pending';
  var PENDING_MAX_AGE_MS = 30 * 60 * 1000;

  function send(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params);
  }

  /* Phone and text links: one delegated listener, never blocks the link. */

  /* Only the firm's own number counts; jail and other third-party numbers don't. */
  var FIRM_NUMBER = /^(\+?1)?9197446471$/;

  function isFirmNumber(href) {
    var number = href.replace(/^(tel|sms):/, '').split(/[?&;]/)[0];
    try { number = decodeURIComponent(number); } catch (err) {}
    return FIRM_NUMBER.test(number.replace(/[\s\-().]/g, ''));
  }

  function linkLocation(link) {
    if (link.closest('.mob-cta')) return 'mobile_cta';
    if (link.closest('footer')) return 'footer';
    if (link.closest('#nav, #drawer')) return 'header';
    if (link.closest('aside')) return 'sidebar';
    return 'body';
  }

  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('a[href^="tel:"], a[href^="sms:"]');
    if (!link || !isFirmNumber(link.getAttribute('href'))) return;
    var name = link.getAttribute('href').indexOf('sms:') === 0 ? 'text_click' : 'phone_click';
    send(name, { link_location: linkLocation(link), page_path: location.pathname });
  }, true);

  /*
   * Contact form. It posts natively to FormSubmit, which redirects back to
   * contact.html?sent=1 only after accepting the submission. Count a lead only
   * when that return follows a real submit from this tab, and only once, so
   * reloads, bookmarks and shared ?sent=1 links are ignored.
   */
  var form = document.getElementById('contactForm');
  if (!form) return;

  form.addEventListener('submit', function () {
    try { sessionStorage.setItem(PENDING_KEY, String(Date.now())); } catch (err) {}
  });

  if (new URLSearchParams(location.search).get('sent') !== '1') return;

  var startedAt = null;
  try {
    startedAt = sessionStorage.getItem(PENDING_KEY);
    sessionStorage.removeItem(PENDING_KEY);
  } catch (err) {}

  if (startedAt && Date.now() - Number(startedAt) < PENDING_MAX_AGE_MS) {
    send('generate_lead', { form_location: 'contact_page' });
  }
})();
