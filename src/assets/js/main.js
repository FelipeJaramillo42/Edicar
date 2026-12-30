/*!
 * Edicar · Interacciones del sitio (sin dependencias)
 */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var CFG = window.EDICAR_CONFIG || {};
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function track(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
  }

  /* ---------------- Navegación ---------------- */
  var navKey = document.body.getAttribute('data-nav');
  $$('.nav__link').forEach(function (a) {
    if (navKey && a.getAttribute('data-nav') === navKey) a.setAttribute('aria-current', 'page');
  });

  var header = $('[data-header]');
  var toggle = $('[data-nav-toggle]');
  function setNav(open) {
    document.documentElement.classList.toggle('nav-open', open);
    document.body.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  }
  if (toggle) {
    toggle.addEventListener('click', function () { setNav(toggle.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('nav-open')) { setNav(false); toggle.focus(); } });
    $$('.nav a').forEach(function (a) { a.addEventListener('click', function () { setNav(false); }); });
    window.matchMedia('(min-width: 961px)').addEventListener('change', function (m) { if (m.matches) setNav(false); });
  }

  /* ---------------- Cabecera al hacer scroll ---------------- */
  var lastY = window.scrollY, ticking = false;
  var waFloat = $('.floats');
  function onScroll() {
    var y = window.scrollY;
    if (header) {
      header.classList.toggle('is-scrolled', y > 12);
      var hide = y > 420 && y > lastY + 4 && !document.body.classList.contains('nav-open');
      var show = y < lastY - 4 || y < 420;
      if (hide) { header.classList.add('is-hidden'); document.body.classList.add('header-hidden'); }
      else if (show) { header.classList.remove('is-hidden'); document.body.classList.remove('header-hidden'); }
    }
    if (waFloat) waFloat.classList.toggle('is-visible', y > 240);
    lastY = y; ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  if (waFloat) setTimeout(function () { waFloat.classList.add('is-visible'); }, 2500);

  /* ---------------- Aparición al hacer scroll ---------------- */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------------- Seguimiento de clics de consulta ---------------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-track]');
    if (t) track('contacto_click', { canal: t.getAttribute('data-track'), destino: t.href || '' });
  });

  /* ---------------- Datos del catálogo ---------------- */
  var DATA = null;
  var dataEl = $('#catalogo-data');
  if (dataEl) { try { DATA = JSON.parse(dataEl.textContent); } catch (err) { DATA = null; } }
  var byId = {};
  if (DATA) DATA.productos.forEach(function (p) { byId[p.id] = p; });

  /* ---------------- Ficha de producto (diálogo) ---------------- */
  var dlg = $('[data-product-dialog]');
  var lastFocus = null;
  function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }
  function fmt(n) {
    try { return new Intl.NumberFormat('es-CO', { style: 'currency', currency: (DATA && DATA.moneda) || 'COP', maximumFractionDigits: 0 }).format(n); }
    catch (e) { return '$ ' + n; }
  }
  function openProduct(id, pushHash) {
    var p = byId[id];
    if (!dlg || !p) return;
    lastFocus = document.activeElement;
    $('[data-pd-cat]', dlg).textContent = p.categoriaNombre || '';
    $('[data-pd-title]', dlg).textContent = p.nombre;
    $('[data-pd-ref]', dlg).textContent = p.referencia ? 'Referencia: ' + p.referencia : '';
    $('[data-pd-desc]', dlg).textContent = p.descripcion || '';
    var mRow = $('[data-pd-mayor-row]', dlg);
    if (mRow) { mRow.hidden = !p.precioMayor; if (p.precioMayor) $('[data-pd-mayor]', dlg).innerHTML = esc(fmt(p.precioMayor.precio)) + ' <span class="pd-muted">c/u desde ' + p.precioMayor.desde + ' unidades</span>'; }
    var nota = $('[data-pd-nota]', dlg); if (nota) { nota.textContent = p.nota || ''; nota.hidden = !p.nota; }
    $('[data-pd-colors]', dlg).innerHTML = p.colores.length
      ? '<span class="pd-colors">' + p.colores.map(function (c) { return '<span><i style="--sw:' + esc(c.hex || '#ccc') + '"></i>' + esc(c.nombre) + '</span>'; }).join('') + '</span>'
      : '<span class="pd-muted">Consultar disponibilidad</span>';
    $('[data-pd-sizes]', dlg).innerHTML = p.tallas.length
      ? '<span class="pd-sizes">' + p.tallas.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</span>'
      : '<span class="pd-muted">Consultar disponibilidad</span>';
    $('[data-pd-price]', dlg).innerHTML = p.precio != null ? (p.precioDesde ? 'Desde ' : '') + esc(fmt(p.precio)) : '<span class="pd-muted">Precio a consultar</span>';

    var media = $('[data-pd-media]', dlg);
    if (p.imagenes && p.imagenes.length) {
      media.innerHTML = '<div class="pd-main"><img src="' + esc(p.imagenes[0]) + '" alt="' + esc(p.nombre) + '"></div>' +
        (p.imagenes.length > 1 ? '<div class="pd-thumbs">' + p.imagenes.map(function (src, i) {
          return '<button type="button" data-src="' + esc(src) + '" aria-label="Imagen ' + (i + 1) + '" aria-current="' + (i === 0) + '"><img src="' + esc(src) + '" alt="" loading="lazy"></button>';
        }).join('') + '</div>' : '');
    } else {
      var card = document.querySelector('[data-product="' + CSS.escape(id) + '"] .product-card__media > svg');
      media.innerHTML = '<div class="pd-main">' + (card ? card.outerHTML : '') + '</div>';
    }

    var wa = $('[data-pd-wa]', dlg);
    var hasWa = !!CFG.whatsapp;
    wa.href = p.consulta;
    wa.className = 'btn ' + (hasWa ? 'btn--wa' : 'btn--dark');
    wa.innerHTML = hasWa ? (document.querySelector('.btn--wa .icon') ? document.querySelector('.btn--wa .icon').outerHTML : '') + ' Consultar por WhatsApp' : 'Consultar este producto';
    if (hasWa) { wa.target = '_blank'; wa.rel = 'noopener'; } else { wa.removeAttribute('target'); }

    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    document.documentElement.style.overflow = 'hidden';
    if (pushHash !== false) history.replaceState(null, '', '#' + id);
    track('ver_producto', { id: p.id, nombre: p.nombre });
  }
  function closeProduct() {
    if (!dlg) return;
    if (dlg.open && typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open');
  }
  if (dlg) {
    dlg.addEventListener('close', function () {
      document.documentElement.style.overflow = '';
      if (location.hash && byId[location.hash.slice(1)]) history.replaceState(null, '', location.pathname + location.search);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    });
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg || e.target.closest('[data-close]')) closeProduct();
      var th = e.target.closest('.pd-thumbs button');
      if (th) {
        $('.pd-main img', dlg).src = th.getAttribute('data-src');
        $$('.pd-thumbs button', dlg).forEach(function (b) { b.setAttribute('aria-current', String(b === th)); });
      }
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-open-product]');
      if (b) { e.preventDefault(); openProduct(b.getAttribute('data-open-product')); }
    });
    var h = decodeURIComponent(location.hash.slice(1));
    if (h && byId[h]) setTimeout(function () { openProduct(h, false); }, 300);
  }

  /* ---------------- Catálogo: búsqueda, filtros, orden ---------------- */
  var catalog = $('[data-catalog]');
  if (catalog) {
    var grid = $('.product-grid', catalog);
    var cards = grid ? $$('.product-card', grid) : [];
    var search = $('[data-search]', catalog);
    var clearBtn = $('[data-search-clear]', catalog);
    var chips = $$('[data-cat]', catalog);
    var colorSel = $('[data-filter="color"]', catalog);
    var tallaSel = $('[data-filter="talla"]', catalog);
    var sortSel = $('[data-sort]', catalog);
    var countEl = $('[data-count]', catalog);
    var emptyEl = $('[data-empty]', catalog);
    var resetBtns = $$('[data-reset]', catalog);
    var state = { cat: '', q: '', color: '', talla: '', sort: '' };

    var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
    cards.forEach(function (c) { c._texto = norm(c.getAttribute('data-texto')); });

    var params = new URLSearchParams(location.search);
    state.cat = params.get('categoria') || '';
    state.q = params.get('q') || '';
    if (state.cat && !chips.some(function (c) { return c.getAttribute('data-cat') === state.cat; })) state.cat = '';
    if (search) search.value = state.q;

    function syncUrl() {
      var p = new URLSearchParams();
      if (state.cat) p.set('categoria', state.cat);
      if (state.q) p.set('q', state.q);
      var qs = p.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + (location.hash && byId[location.hash.slice(1)] ? location.hash : ''));
    }

    function apply(scroll) {
      var terms = norm(state.q).split(/\s+/).filter(Boolean);
      var visible = 0;
      cards.forEach(function (c) {
        var ok = (!state.cat || c.getAttribute('data-categoria') === state.cat) &&
          (!state.color || c.getAttribute('data-colores').split('|').indexOf(state.color) > -1) &&
          (!state.talla || c.getAttribute('data-tallas').split('|').indexOf(state.talla) > -1) &&
          terms.every(function (t) { return c._texto.indexOf(t) > -1; });
        c.hidden = !ok;
        if (ok) { visible++; c.classList.add('is-visible'); }
      });

      var sorted = cards.slice().sort(function (a, b) {
        var na = a.querySelector('.product-card__title').textContent.trim(), nb = b.querySelector('.product-card__title').textContent.trim();
        var pa = parseFloat(a.getAttribute('data-precio')), pb = parseFloat(b.getAttribute('data-precio'));
        switch (state.sort) {
          case 'az': return na.localeCompare(nb, 'es');
          case 'za': return nb.localeCompare(na, 'es');
          case 'precio-asc': return (isNaN(pa) ? Infinity : pa) - (isNaN(pb) ? Infinity : pb);
          case 'precio-desc': return (isNaN(pb) ? -Infinity : pb) - (isNaN(pa) ? -Infinity : pa);
          default: return a.getAttribute('data-orden') - b.getAttribute('data-orden');
        }
      });
      sorted.forEach(function (c) { grid.appendChild(c); });

      chips.forEach(function (c) {
        var on = c.getAttribute('data-cat') === state.cat;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', String(on));
      });
      $$('[data-cat-link]').forEach(function (a) { if (a.getAttribute('data-cat-link') === state.cat) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      var todo = $('.nav__link[data-nav="catalogo"]'); if (todo) { if (state.cat) todo.removeAttribute('aria-current'); else todo.setAttribute('aria-current', 'page'); }
      var hq = $('#hsearch-q'); if (hq && document.activeElement !== hq) hq.value = state.q;
      if (countEl) countEl.textContent = visible + (visible === 1 ? ' producto' : ' productos') + (state.q ? ' para «' + state.q + '»' : '');
      if (emptyEl) emptyEl.hidden = visible > 0;
      if (grid) grid.hidden = visible === 0;
      var filtered = !!(state.cat || state.q || state.color || state.talla);
      resetBtns.forEach(function (b) { if (!b.closest('[data-empty]')) b.hidden = !filtered; });
      if (clearBtn) clearBtn.hidden = !state.q;
      syncUrl();
      if (scroll) {
        var top = catalog.getBoundingClientRect().top + window.scrollY - (header ? header.offsetHeight : 0);
        if (window.scrollY > top) window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    }

    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        state.cat = c.getAttribute('data-cat');
        apply(true);
        if (c.closest('.chips')) c.parentNode.scrollTo({ left: c.offsetLeft - (c.parentNode.clientWidth - c.offsetWidth) / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
        track('filtrar_categoria', { categoria: state.cat || 'todas' });
      });
    });
    var tmr;
    if (search) {
      search.addEventListener('input', function () {
        clearTimeout(tmr);
        tmr = setTimeout(function () { state.q = search.value.trim(); apply(false); }, 160);
      });
      search.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); search.blur(); track('buscar', { termino: search.value }); } });
    }
    if (clearBtn) clearBtn.addEventListener('click', function () { search.value = ''; state.q = ''; apply(false); search.focus(); });
    if (colorSel) colorSel.addEventListener('change', function () { state.color = colorSel.value; apply(false); });
    if (tallaSel) tallaSel.addEventListener('change', function () { state.talla = tallaSel.value; apply(false); });
    if (sortSel) sortSel.addEventListener('change', function () { state.sort = sortSel.value; apply(false); });
    resetBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state = { cat: '', q: '', color: '', talla: '', sort: state.sort };
        if (search) search.value = '';
        if (colorSel) colorSel.value = '';
        if (tallaSel) tallaSel.value = '';
        apply(true);
      });
    });
    apply(false);
    if (location.hash === '#buscar' && search) setTimeout(function () { search.focus({ preventScroll: false }); }, 200);
    var activeChip = chips.filter(function (c) { return c.classList.contains('is-active'); })[0];
    var barChip = chips.filter(function (c) { return c.closest('.chips') && c.classList.contains('is-active'); })[0];
    if (barChip && state.cat) barChip.parentNode.scrollLeft = barChip.offsetLeft - (barChip.parentNode.clientWidth - barChip.offsetWidth) / 2;
  }

  /* ---------------- Carrusel de portada ---------------- */
  var slider = $('[data-slider]');
  if (slider) {
    var slides = $$('[data-slide]', slider), dots = $$('[data-slide-dot]', slider), cur = 0, timer = null;
    var go = function (n) {
      cur = (n + slides.length) % slides.length;
      slides.forEach(function (s, i) {
        var on = i === cur;
        s.classList.toggle('is-active', on);
        if (on) s.removeAttribute('aria-hidden'); else s.setAttribute('aria-hidden', 'true');
        $$('a', s).forEach(function (a) { if (on) a.removeAttribute('tabindex'); else a.setAttribute('tabindex', '-1'); });
      });
      dots.forEach(function (d, i) { if (i === cur) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    };
    var play = function () { if (reduceMotion) return; clearInterval(timer); timer = setInterval(function () { go(cur + 1); }, 6000); };
    var stop = function () { clearInterval(timer); };
    $('[data-slide-next]', slider).addEventListener('click', function () { go(cur + 1); play(); });
    $('[data-slide-prev]', slider).addEventListener('click', function () { go(cur - 1); play(); });
    dots.forEach(function (d, i) { d.addEventListener('click', function () { go(i); play(); }); });
    slider.addEventListener('mouseenter', stop); slider.addEventListener('mouseleave', play);
    slider.addEventListener('focusin', stop); slider.addEventListener('focusout', play);
    var tx = null;
    slider.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
    slider.addEventListener('touchend', function (e) { if (tx === null) return; var dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) { go(cur + (dx < 0 ? 1 : -1)); play(); } tx = null; });
    play();
  }

  /* ---------------- Formulario de contacto ---------------- */
  var form = $('[data-contact-form]');
  if (form) {
    var status = $('[data-status]', form);
    var submit = $('[data-submit]', form);
    var success = $('[data-success]');
    var producto = new URLSearchParams(location.search).get('producto');
    if (producto) {
      var msg = $('#f-mensaje');
      if (msg && !msg.value) msg.value = 'Hola, me interesa el producto: ' + producto.slice(0, 200) + '. Quisiera información sobre colores, tallas, disponibilidad y precio.';
    }

    var rules = {
      nombre: function (v) { return v.trim().length >= 3 || 'Escribe tu nombre completo.'; },
      correo: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Escribe un correo electrónico válido.'; },
      telefono: function (v) { return v.replace(/\D/g, '').length >= 7 || 'Escribe un número de teléfono válido.'; },
      mensaje: function (v) { return v.trim().length >= 10 || 'Cuéntanos un poco más (mínimo 10 caracteres).'; },
      autorizacion_datos: function (v, el) { return el.checked || 'Debes autorizar el tratamiento de datos para enviar el mensaje.'; }
    };
    function errId(name) { return { nombre: 'e-nombre', correo: 'e-correo', telefono: 'e-telefono', mensaje: 'e-mensaje', autorizacion_datos: 'e-acepto' }[name]; }
    function validateField(el) {
      var rule = rules[el.name];
      if (!rule) return true;
      var res = rule(el.value, el);
      var errEl = document.getElementById(errId(el.name));
      if (res === true) {
        el.removeAttribute('aria-invalid');
        el.removeAttribute('aria-describedby');
        if (errEl) errEl.textContent = '';
        return true;
      }
      el.setAttribute('aria-invalid', 'true');
      el.setAttribute('aria-describedby', errId(el.name));
      if (errEl) errEl.textContent = res;
      return false;
    }
    Object.keys(rules).forEach(function (n) {
      var el = form.elements[n];
      if (!el) return;
      el.addEventListener('blur', function () { if (el.value || el.type === 'checkbox') validateField(el); });
      el.addEventListener('input', function () { if (el.getAttribute('aria-invalid')) validateField(el); });
      el.addEventListener('change', function () { if (el.type === 'checkbox') validateField(el); });
    });

    function fallbackText() {
      var parts = [];
      if (CFG.whatsapp) parts.push('<a href="https://wa.me/' + CFG.whatsapp + '" target="_blank" rel="noopener">WhatsApp</a>');
      if (CFG.correo) parts.push('<a href="mailto:' + esc(CFG.correo) + '">' + esc(CFG.correo) + '</a>');
      return parts.length ? ' También puedes escribirnos por ' + parts.join(' o ') + '.' : ' Por favor, inténtalo de nuevo en unos minutos.';
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.elements.empresa_web && form.elements.empresa_web.value) return; // anti-spam
      var firstInvalid = null;
      Object.keys(rules).forEach(function (n) {
        var el = form.elements[n];
        if (el && !validateField(el) && !firstInvalid) firstInvalid = el;
      });
      if (firstInvalid) { firstInvalid.focus(); status.className = 'form__status is-error'; status.textContent = 'Revisa los campos marcados.'; return; }

      var fd = new FormData(form);
      if (CFG.formulario && CFG.formulario.proveedor === 'whatsapp' && CFG.whatsapp) {
        var lineas = ['Hola Edicar, les escribo desde la página web.'];
        [['nombre', 'Nombre'], ['correo', 'Correo'], ['telefono', 'Teléfono'], ['empresa', 'Empresa']].forEach(function (c) {
          var v = (fd.get(c[0]) || '').toString().trim(); if (v) lineas.push(c[1] + ': ' + v);
        });
        lineas.push('', (fd.get('mensaje') || '').toString().trim());
        var url = 'https://wa.me/' + CFG.whatsapp + '?text=' + encodeURIComponent(lineas.join('\n'));
        var w = window.open(url, '_blank');
        if (w) { try { w.opener = null; } catch (err) {} } else { window.location.href = url; }
        form.hidden = true; success.hidden = false; success.focus();
        track('formulario_enviado', { formulario: 'contacto', canal: 'whatsapp' });
        return;
      }
      var endpoint = CFG.formulario && CFG.formulario.proveedor === 'endpoint' && CFG.formulario.endpoint;
      var req = endpoint
        ? fetch(endpoint, { method: 'POST', body: fd, headers: { Accept: 'application/json' } })
        : fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(fd).toString() });

      submit.classList.add('is-loading');
      submit.setAttribute('disabled', '');
      status.className = 'form__status';
      status.textContent = 'Enviando…';

      req.then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        form.hidden = true;
        success.hidden = false;
        success.focus();
        track('formulario_enviado', { formulario: 'contacto' });
      }).catch(function () {
        status.className = 'form__status is-error';
        status.innerHTML = 'No pudimos enviar tu mensaje en este momento.' + fallbackText();
      }).then(function () {
        submit.classList.remove('is-loading');
        submit.removeAttribute('disabled');
      });
    });
  }
})();
