/* Vitrin theme 1.0 — progressive enhancement only (cart, checkout and sorting all work without it):
   mobile navigation, cart count badge, auto-submit selects, add-to-cart without reload, product gallery, checkout total. */
(function () {
  'use strict';
  var d = document, html = d.documentElement, en = (html.lang || '').toLowerCase().indexOf('tr') !== 0;
  html.classList.add('js');

  var toggle = d.querySelector('.nav-toggle'), nav = d.getElementById('site-nav');
  if (toggle && nav) {
    toggle.hidden = false;
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
    });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { toggle.setAttribute('aria-expanded', 'false'); nav.classList.remove('is-open'); toggle.focus(); }
    });
  }

  // The cart lives in the gur_cart cookie ("id-qty.id-qty"); the badge is filled here so product pages stay cacheable.
  function cookieCount() {
    var m = d.cookie.match(/(?:^|;\s*)gur_cart=([^;]*)/), total = 0;
    if (!m) return 0;
    decodeURIComponent(m[1]).split('.').forEach(function (part) {
      var q = parseInt(part.split('-')[1], 10);
      if (q > 0) total += q;
    });
    return total;
  }
  function showCount(n) {
    d.querySelectorAll('[data-cart-count]').forEach(function (b) {
      b.textContent = n > 99 ? '99+' : String(n);
      b.hidden = n < 1;
    });
    d.querySelectorAll('[data-cart-link]').forEach(function (a) {
      var label = a.dataset.label || (a.dataset.label = a.getAttribute('aria-label') || a.textContent.trim());
      a.setAttribute('aria-label', n > 0 ? label + ' (' + n + ')' : label);
    });
  }
  showCount(cookieCount());
  window.addEventListener('pageshow', function () { showCount(cookieCount()); });

  d.querySelectorAll('[data-gur-autosubmit]').forEach(function (el) {
    el.addEventListener('change', function () {
      var form = el.form;
      if (!form) return;
      if (form.requestSubmit) form.requestSubmit(); else form.submit();
    });
  });

  var toastTimer;
  function toast(text) {
    var t = d.querySelector('.gur-toast');
    if (!t) { t = d.createElement('div'); t.className = 'gur-toast'; t.setAttribute('role', 'status'); d.body.appendChild(t); }
    t.textContent = text + ' ';
    var link = d.querySelector('[data-cart-link]');
    if (link) { var a = d.createElement('a'); a.href = link.getAttribute('href'); a.textContent = en ? 'View cart' : 'Sepete git'; t.appendChild(a); }
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 4500);
  }

  if (window.fetch && window.FormData) {
    d.querySelectorAll('form[data-gur-add]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var button = form.querySelector('[type=submit]');
        if (button) button.disabled = true;
        fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' }, credentials: 'same-origin' })
          .then(function (r) { if (!r.ok && r.status !== 409) throw new Error(String(r.status)); return r.json(); })
          .then(function (data) {
            showCount(typeof data.count === 'number' ? data.count : cookieCount());
            toast(data.full ? (en ? 'Your cart is full.' : 'Sepetiniz dolu.') : (en ? 'Added to your cart.' : 'Sepete eklendi.'));
          })
          .catch(function () { form.submit(); })
          .then(function () { if (button) button.disabled = false; });
      });
    });
  }

  d.querySelectorAll('[data-gallery]').forEach(function (gallery) {
    var stage = gallery.querySelector('[data-gallery-stage]'), stageImg = stage && stage.querySelector('img');
    if (!stageImg) return;
    var thumbs = gallery.querySelectorAll('[data-gallery-thumb]');
    thumbs.forEach(function (thumb) {
      thumb.addEventListener('click', function (e) {
        e.preventDefault();
        stageImg.src = thumb.href;
        stage.href = thumb.href;
        thumbs.forEach(function (t) { t.removeAttribute('aria-current'); });
        thumb.setAttribute('aria-current', 'true');
      });
    });
  });

  // Gallery pages (shared _GalleryGrid): lightbox dialog; without JS each link opens the full image.
  d.querySelectorAll('[data-lightbox]').forEach(function (gallery) {
    if (typeof HTMLDialogElement !== 'function') return;
    var links = Array.prototype.slice.call(gallery.querySelectorAll('[data-lightbox-item]'));
    if (!links.length) return;
    var dialog = d.createElement('dialog'), img = d.createElement('img'), caption = d.createElement('p'), index = 0, opener = null;
    dialog.className = 'lightbox';
    dialog.setAttribute('aria-label', (d.querySelector('h1') || {}).textContent || 'Gallery');
    img.alt = '';
    caption.setAttribute('aria-live', 'polite');
    function button(cls, label, text) { var b = d.createElement('button'); b.type = 'button'; b.className = cls; b.setAttribute('aria-label', label); b.textContent = text; return b; }
    var close = button('lightbox__close', gallery.dataset.labelClose || 'Close', '×');
    var prev = button('lightbox__prev', gallery.dataset.labelPrev || 'Previous', '‹');
    var next = button('lightbox__next', gallery.dataset.labelNext || 'Next', '›');
    dialog.append(img, caption, close, prev, next);
    d.body.appendChild(dialog);
    function show(i) {
      index = (i + links.length) % links.length;
      var link = links[index], thumb = link.querySelector('img');
      img.src = link.href;
      img.alt = thumb ? thumb.alt : '';
      caption.textContent = (link.dataset.caption || img.alt || '') + ' (' + (index + 1) + '/' + links.length + ')';
    }
    links.forEach(function (link, i) {
      link.addEventListener('click', function (e) { e.preventDefault(); opener = link; show(i); dialog.showModal(); close.focus(); });
    });
    close.addEventListener('click', function () { dialog.close(); });
    prev.addEventListener('click', function () { show(index - 1); });
    next.addEventListener('click', function () { show(index + 1); });
    prev.hidden = next.hidden = links.length < 2;
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(index - 1); if (e.key === 'ArrowRight') show(index + 1); });
    dialog.addEventListener('close', function () { if (opener) opener.focus(); });
  });

  var total = d.querySelector('[data-gur-total]');
  if (total && window.Intl) {
    var base = parseFloat(total.dataset.gurTotal), fmt;
    try { fmt = new Intl.NumberFormat(total.dataset.gurCulture || html.lang || 'tr', { style: 'currency', currency: total.dataset.gurCurrency || 'TRY' }); } catch (err) { fmt = null; }
    var radios = d.querySelectorAll('input[data-gur-fee]');
    var update = function () {
      var fee = 0;
      radios.forEach(function (r) { if (r.checked) fee = parseFloat(r.dataset.gurFee) || 0; });
      if (fmt && !isNaN(base)) total.textContent = fmt.format(base + fee);
    };
    radios.forEach(function (r) { r.addEventListener('change', update); });
  }
})();
