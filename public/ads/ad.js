(function () {
  if (window.__ddAdsLoaded) return;
  window.__ddAdsLoaded = true;

  var ADSTERRA = {
    smartlink: 'https://araplhn.org/4/dc18aad6a7a540cdf3e71ffecf6e3fdb',
    native: {
      scriptUrl: 'https://bauval.org/21/8cedabc4cafb1807aa90fd92e1b73b5b',
      containerId: 'container-8cedabc4cafb1807aa90fd92e1b73b5b',
    },
    socialBar: 'https://bauval.org/14/69cbd8222ba126549563fe9fba81e606',
    popunder: 'https://abscloud.org/1/716e8bfe29ab26a6acd439879278f12a',
  };

  function injectScript(src, attrs, parent) {
    var s = document.createElement('script');
    s.async = true;
    s.setAttribute('data-cfasync', 'false');
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        s.setAttribute(k, attrs[k]);
      });
    }
    s.src = src;
    (parent || document.body).appendChild(s);
  }

  // 1. Native Banner (mounts into the first native ad slot when scrolled near)
  function initNativeBanner() {
    var slot = document.querySelector('.ad-slot[data-ad-type="native"] .ad-box');
    if (!slot || document.getElementById(ADSTERRA.native.containerId)) return;

    var mount = function () {
      if (document.getElementById(ADSTERRA.native.containerId)) return;
      var c = document.createElement('div');
      c.id = ADSTERRA.native.containerId;
      slot.appendChild(c);
      injectScript(ADSTERRA.native.scriptUrl, { fetchpriority: 'high' }, slot);
    };

    if (!('IntersectionObserver' in window)) {
      mount();
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            io.disconnect();
            mount();
          }
        });
      },
      { rootMargin: '300px' }
    );
    io.observe(slot);
  }

  // 2. Social Bar (delay-loaded after first scroll or 3s)
  function initDelayedScripts() {
    var fired = false;
    var fire = function () {
      if (fired) return;
      fired = true;
      window.removeEventListener('scroll', fire);
      clearTimeout(timer);
      if (ADSTERRA.socialBar) injectScript(ADSTERRA.socialBar);
    };
    var timer = setTimeout(fire, 3000);
    window.addEventListener('scroll', fire, { once: true, passive: true });
  }

  // 2b. Popunder: only after the reader has scrolled or clicked, once per browser session,
  // never on legal/info pages (consent is already checked before this file loads).
  function initPopunder() {
    if (!ADSTERRA.popunder) return;
    if (/^\/(privacy-policy|terms|about|contact|editorial-policy)\/?$/.test(location.pathname)) return;
    try { if (sessionStorage.getItem('dd_pop')) return; } catch (e) {}
    var fired = false;
    var fire = function () {
      if (fired) return;
      fired = true;
      window.removeEventListener('scroll', fire);
      window.removeEventListener('pointerdown', fire);
      try { sessionStorage.setItem('dd_pop', '1'); } catch (e) {}
      injectScript(ADSTERRA.popunder);
    };
    window.addEventListener('scroll', fire, { once: true, passive: true });
    window.addEventListener('pointerdown', fire, { once: true, passive: true });
  }

  // 3. Smartlink (fills [data-smartlink] links and empty 300x250 sidebar slots)
  function initSmartlink() {
    if (!ADSTERRA.smartlink) return;
    document.querySelectorAll('a[data-smartlink]').forEach(function (a) {
      a.setAttribute('href', ADSTERRA.smartlink);
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer sponsored');
    });

    // The first native slot belongs to the Native Banner; every other empty slot gets a labelled Smartlink card.
    var firstNative = document.querySelector('.ad-slot[data-ad-type="native"] .ad-box');
    document.querySelectorAll('.ad-slot .ad-box').forEach(function (box) {
      if (box === firstNative || box.children.length > 0) return;
      var a = document.createElement('a');
      a.href = ADSTERRA.smartlink;
      a.target = '_blank';
      a.rel = 'noopener noreferrer sponsored';
      a.style.cssText =
        'display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:250px;padding:20px;text-align:center;text-decoration:none;color:inherit;gap:10px;';
      a.innerHTML =
        '<span style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.7;">Sponsored</span>' +
        '<strong style="font-size:16px;line-height:1.35;">Discover Trending Picks &amp; Deals</strong>' +
        '<span style="display:inline-block;padding:8px 16px;border-radius:999px;background:currentColor;font-size:13px;font-weight:600;">' +
        '<span style="filter:invert(1);">Explore Now &rarr;</span></span>';
      box.appendChild(a);
    });
  }

  function lockTabTitle() {
    var origTitle = document.title;
    try {
      Object.defineProperty(document, 'title', {
        get: function () {
          return origTitle;
        },
        set: function () {},
        configurable: true,
      });
    } catch (e) {}

    var titleEl = document.querySelector('title');
    if (titleEl && 'MutationObserver' in window) {
      new MutationObserver(function () {
        if (titleEl.textContent !== origTitle) {
          titleEl.textContent = origTitle;
        }
      }).observe(titleEl, { childList: true, characterData: true, subtree: true });
    }
  }

  function start() {
    lockTabTitle();
    initNativeBanner();
    initDelayedScripts();
    initPopunder();
    initSmartlink();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
