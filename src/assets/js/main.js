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
  var pick = null;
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
    pick = { p: p, color: p.colores.length === 1 ? p.colores[0].nombre : '', talla: p.tallas.length === 1 ? p.tallas[0] : '' };
    $('[data-pd-colors-wrap]', dlg).hidden = !p.colores.length;
    $('[data-pd-sizes-wrap]', dlg).hidden = !p.tallas.length;
    $('[data-pd-colors]', dlg).innerHTML = p.colores.map(function (c) {
      return '<button type="button" class="pd-sw" data-pick-color="' + esc(c.nombre) + '" aria-pressed="' + (pick.color === c.nombre) + '" title="' + esc(c.nombre) + '"><i style="--sw:' + esc(c.hex || '#ccc') + '"></i><span>' + esc(c.nombre) + '</span></button>';
    }).join('');
    $('[data-pd-sizes]', dlg).innerHTML = p.tallas.map(function (t) {
      return '<button type="button" class="pd-sz" data-pick-size="' + esc(t) + '" aria-pressed="' + (pick.talla === t) + '">' + esc(t) + '</button>';
    }).join('');
    $('[data-pd-color-sel]', dlg).textContent = pick.color ? '· ' + pick.color : '';
    $('[data-pd-size-sel]', dlg).textContent = pick.talla ? '· ' + pick.talla : '';
    $('[data-pd-qty]', dlg).value = 1;
    $('[data-pd-error]', dlg).hidden = true;
    $('[data-pd-price]', dlg).innerHTML = p.precio != null ? (p.precioDesde ? '<small>Desde</small> ' : '') + esc(fmt(p.precio)) + (p.unidad ? ' <small>/ ' + esc(p.unidad) + '</small>' : '') : '<span class="pd-muted">' + (p.cotizar ? 'Cotízalo: precio según tu diseño' : 'Precio a consultar') + '</span>';
    var fw = $('[data-pd-file-wrap]', dlg), fi = $('[data-pd-file]', dlg);
    $('[data-pd-hint]', dlg).textContent = (p.colores.length || p.tallas.length) ? 'Puedes agregar varios colores y tallas. Al final envías todo el pedido por WhatsApp.' : 'Agrégalo a tu pedido y al final lo envías todo por WhatsApp.';
    var note = $('.pdialog__note', dlg); if (note) note.hidden = !(p.colores.length || p.tallas.length);
    fw.hidden = !p.archivo; fi.value = ''; $('[data-pd-file-name]', dlg).textContent = 'Elegir archivo (PNG, PDF, AI, PSD…)'; fw.classList.remove('has-file');
    $('#pd-qty-label', dlg).textContent = p.unidad ? 'Cantidad (' + p.unidad + 's)' : 'Cantidad';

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
    wa.className = 'btn btn--outline';
    wa.textContent = hasWa ? 'Preguntar por WhatsApp' : 'Consultar este producto';
    if (hasWa) { wa.target = '_blank'; wa.rel = 'noopener'; } else { wa.removeAttribute('target'); }

    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    document.documentElement.style.overflow = 'hidden';
    if (pushHash !== false) history.replaceState(null, '', '#' + id);
    track('ver_producto', { id: p.id, nombre: p.nombre });
  }
  if (dlg) dlg.addEventListener('change', function (e) {
    if (!e.target.matches('[data-pd-file]')) return;
    var f = e.target.files[0], w = $('[data-pd-file-wrap]', dlg);
    $('[data-pd-file-name]', dlg).textContent = f ? f.name + ' (' + (f.size > 1048576 ? (f.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(f.size / 1024)) + ' KB') + ')' : 'Elegir archivo (PNG, PDF, AI, PSD…)';
    w.classList.toggle('has-file', !!f);
  });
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
      var bc = e.target.closest('[data-pick-color]'), bs = e.target.closest('[data-pick-size]'), bq = e.target.closest('[data-qty]');
      if (bc && pick) { pick.color = bc.getAttribute('data-pick-color'); $$('[data-pick-color]', dlg).forEach(function (b) { b.setAttribute('aria-pressed', String(b === bc)); }); $('[data-pd-color-sel]', dlg).textContent = '· ' + pick.color; $('[data-pd-error]', dlg).hidden = true; }
      if (bs && pick) { pick.talla = bs.getAttribute('data-pick-size'); $$('[data-pick-size]', dlg).forEach(function (b) { b.setAttribute('aria-pressed', String(b === bs)); }); $('[data-pd-size-sel]', dlg).textContent = '· ' + pick.talla; $('[data-pd-error]', dlg).hidden = true; }
      if (bq) { var qi = $('[data-pd-qty]', dlg); qi.value = Math.min(999, Math.max(1, (parseInt(qi.value, 10) || 1) + parseInt(bq.getAttribute('data-qty'), 10))); }
      if (e.target.closest('[data-pd-add]') && pick) {
        var err = $('[data-pd-error]', dlg);
        var falta = [];
        if (pick.p.colores.length && !pick.color) falta.push('un color');
        if (pick.p.tallas.length && !pick.talla) falta.push('una talla');
        if (falta.length) { err.textContent = 'Elige ' + falta.join(' y ') + ' para agregar al pedido.'; err.hidden = false; return; }
        var q = Math.min(999, Math.max(1, parseInt($('[data-pd-qty]', dlg).value, 10) || 1));
        var fsel = pick.p.archivo ? $('[data-pd-file]', dlg).files[0] : null;
        Cart.add(pick.p, pick.color, pick.talla, q, fsel);
        closeProduct();
        toast('Agregado: ' + q + ' × ' + pick.p.nombre, true);
      }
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

  /* ---------------- Pedido (carrito) ---------------- */
  var toastTimer = null;
  function toast(msg, withLink) {
    var t = $('[data-toast]'); if (!t) return;
    t.innerHTML = esc(msg) + (withLink ? ' <button type="button" data-cart-open>Ver pedido</button>' : '');
    t.hidden = false; requestAnimationFrame(function () { t.classList.add('is-visible'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-visible'); setTimeout(function () { t.hidden = true; }, 300); }, 4000);
  }
  var Cart = (function () {
    var KEY = 'edicar_pedido_v1';
    var items = [];
    try { items = JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { items = []; }
    if (!Array.isArray(items)) items = [];
    var root = $('[data-cart]');
    var money = function (n) { try { return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n); } catch (e) { return '$ ' + n; } };
    function save() { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {} render(); }
    function unidadesProducto(id) { return items.filter(function (i) { return i.id === id; }).reduce(function (a, i) { return a + i.qty; }, 0); }
    function precioUnit(i) {
      if (i.precio == null) return null;
      if (i.mayor && unidadesProducto(i.id) >= i.mayor.desde) return { v: i.mayor.precio, mayor: true };
      return { v: i.precio, mayor: false };
    }
    function totals() {
      var t = 0, u = 0, sinPrecio = 0, ahorro = 0;
      items.forEach(function (i) { var pu = precioUnit(i); u += i.qty; if (pu) { t += pu.v * i.qty; if (pu.mayor) ahorro += (i.precio - pu.v) * i.qty; } else sinPrecio++; });
      return { total: t, unidades: u, sinPrecio: sinPrecio, ahorro: ahorro };
    }
    var files = {};
    function add(p, color, talla, qty, file) {
      var key = p.id + '|' + color + '|' + talla + (file ? '|' + file.name : '');
      if (file) files[key] = file;
      var ex = items.filter(function (i) { return i.key === key; })[0];
      if (ex) ex.qty = Math.min(999, ex.qty + qty);
      else items.push({ key: key, id: p.id, nombre: p.nombre, ref: p.referencia || '', img: (p.imagenes && p.imagenes[0]) || '', color: color, talla: talla, qty: qty, precio: p.precio != null ? p.precio : null, desde: !!p.precioDesde, mayor: p.precioMayor || null, unidad: p.unidad || '', cotizar: !!p.cotizar, archivo: file ? file.name : '' });
      save();
      track('agregar_pedido', { id: p.id, cantidad: qty });
    }
    function render() {
      var n = items.reduce(function (a, i) { return a + i.qty; }, 0);
      $$('[data-cart-count]').forEach(function (c) { c.textContent = n; c.hidden = n === 0; });
      $$('[data-cart-open].cart-btn').forEach(function (b) { b.setAttribute('aria-label', 'Ver mi pedido (' + n + (n === 1 ? ' prenda)' : ' prendas)')); });
      if (!root) return;
      $('[data-cart-empty]', root).hidden = items.length > 0;
      $('[data-cart-foot]', root).hidden = items.length === 0;
      $('[data-cart-items]', root).innerHTML = items.map(function (i, idx) {
        var pu = precioUnit(i);
        var det = [i.color && 'Color: ' + i.color, i.talla && 'Talla: ' + i.talla, i.archivo && 'Archivo: ' + i.archivo].filter(Boolean).join(' · ');
        return '<li class="citem">' +
          (i.img ? '<img src="' + esc(i.img) + '" alt="" loading="lazy">' : '<span class="citem__ph"></span>') +
          '<div class="citem__info"><p class="citem__name">' + esc(i.nombre) + '</p>' +
          '<p class="citem__det">' + (i.ref ? 'Ref. ' + esc(i.ref) + (det ? ' · ' : '') : '') + esc(det) + '</p>' +
          '<p class="citem__price">' + (pu ? (i.desde && !pu.mayor ? 'Desde ' : '') + esc(money(pu.v)) + (i.unidad ? ' / ' + esc(i.unidad) : ' c/u') + (pu.mayor ? ' <span class="citem__tag">Por mayor</span>' : '') : (i.cotizar ? 'Cotízalo' : 'Precio a consultar')) + '</p>' +
          '<div class="citem__row"><div class="qty qty--sm" role="group" aria-label="Cantidad"><button type="button" data-ci-qty="' + idx + '" data-d="-1" aria-label="Quitar una">−</button><input type="number" min="1" max="999" value="' + i.qty + '" data-ci-input="' + idx + '" aria-label="Cantidad de ' + esc(i.nombre) + '"><button type="button" data-ci-qty="' + idx + '" data-d="1" aria-label="Agregar una">+</button></div>' +
          '<strong class="citem__sub">' + (pu ? esc(money(pu.v * i.qty)) : '') + '</strong>' +
          '<button type="button" class="citem__rm" data-ci-rm="' + idx + '" aria-label="Quitar ' + esc(i.nombre) + '">Quitar</button></div></div></li>';
      }).join('');
      var t = totals();
      $('[data-cart-total]', root).textContent = t.total ? money(t.total) + (t.sinPrecio ? ' + por cotizar' : '') : 'Por cotizar';
      $('[data-cart-units]', root).textContent = '(' + t.unidades + (t.unidades === 1 ? ' unidad)' : ' unidades)');
      var sv = $('[data-cart-savings]', root);
      sv.hidden = !t.ahorro; sv.textContent = t.ahorro ? 'Ahorras ' + money(t.ahorro) + ' con precio por mayor.' : '';
    }
    var cliente = null;
    function mensaje() {
      var L = ['Hola Edicar 👋, quiero hacer este pedido:', ''];
      items.forEach(function (i, idx) {
        var pu = precioUnit(i);
        L.push((idx + 1) + '. ' + i.nombre + (i.ref ? ' (Ref. ' + i.ref + ')' : ''));
        var det = [i.color && 'Color: ' + i.color, i.talla && 'Talla: ' + i.talla, 'Cantidad: ' + i.qty + (i.unidad ? ' ' + i.unidad + (i.qty === 1 ? '' : 's') : '')].filter(Boolean).join(' · ');
        L.push('   ' + det);
        L.push('   ' + (pu ? (i.desde && !pu.mayor ? 'Desde ' : '') + money(pu.v) + (i.unidad ? ' / ' + i.unidad : ' c/u') + (pu.mayor ? ' (por mayor)' : '') + ' = ' + money(pu.v * i.qty) : (i.cotizar ? 'Por cotizar' : 'Precio a consultar')));
        if (i.archivo) L.push('   Archivo: ' + i.archivo + ' (lo adjunto en este chat)');
        L.push('   Foto: ' + location.origin + '/p/' + encodeURIComponent(i.id) + '/');
      });
      var t = totals();
      L.push('', (t.total ? 'Total estimado: ' + money(t.total) + (t.sinPrecio ? ' + productos por cotizar' : '') : 'Total: por cotizar') + ' (' + t.unidades + (t.unidades === 1 ? ' unidad)' : ' unidades)'));
      var c = cliente || {};
      L.push('', '*Datos del cliente*');
      if (c.nombre) L.push('Nombre: ' + c.nombre);
      if (c.telefono) L.push('WhatsApp: ' + c.telefono);
      if (c.ciudad) L.push('Ciudad: ' + c.ciudad);
      if (c.notas) L.push('Detalles: ' + c.notas);
      L.push('', '¿Me confirman disponibilidad y el total? Gracias.');
      return L.join('\n');
    }
    var lastF = null;
    function open() {
      if (!root) return; lastF = document.activeElement; render();
      var tt = $('[data-toast]'); if (tt) { tt.classList.remove('is-visible'); tt.hidden = true; }
      root.hidden = false; requestAnimationFrame(function () { root.classList.add('is-open'); });
      document.documentElement.style.overflow = 'hidden';
      setTimeout(function () { $('.cart__panel', root).focus(); }, 50);
    }
    function close() {
      if (!root || root.hidden) return; closeCheckout(); root.classList.remove('is-open');
      setTimeout(function () { root.hidden = true; }, 300);
      document.documentElement.style.overflow = '';
      if (lastF && lastF.focus) lastF.focus();
    }
    function setQty(idx, q) { if (!items[idx]) return; q = parseInt(q, 10); if (!q || q < 1) q = 1; items[idx].qty = Math.min(999, q); save(); }
    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-cart-open]')) { e.preventDefault(); if (dlg && dlg.open) closeProduct(); open(); return; }
      if (!root || root.hidden) return;
      if (e.target.closest('[data-cart-close]')) { close(); return; }
      var b = e.target.closest('[data-ci-qty]'); if (b) { var k = +b.getAttribute('data-ci-qty'); setQty(k, items[k].qty + +b.getAttribute('data-d')); return; }
      var r = e.target.closest('[data-ci-rm]'); if (r) { items.splice(+r.getAttribute('data-ci-rm'), 1); save(); return; }
      if (e.target.closest('[data-cart-clear]')) { if (window.confirm('¿Vaciar todo el pedido?')) { items = []; save(); } return; }
      if (e.target.closest('[data-checkout-close]') || e.target === co) { closeCheckout(); return; }
      if (e.target.closest('[data-cart-checkout]')) {
        if (!items.length || !co) return;
        var t = totals();
        $('[data-checkout-sum]', co).textContent = t.unidades + (t.unidades === 1 ? ' unidad' : ' unidades') + (t.total ? ' · Total estimado ' + money(t.total) + (t.sinPrecio ? ' + por cotizar' : '') : ' · Por cotizar');
        co.hidden = false; requestAnimationFrame(function () { co.classList.add('is-open'); });
        setTimeout(function () { var n = coForm.elements.nombre; (n.value ? coForm.elements.telefono : n).focus(); }, 60);
      }
    });
    var co = root && $('[data-checkout]', root);
    var coForm = co && $('[data-checkout-form]', co);
    function closeCheckout() { if (!co || co.hidden) return false; co.classList.remove('is-open'); co.hidden = true; var b = $('[data-cart-checkout]', root); if (b) b.focus(); return true; }
    function setErr(name, msg) {
      var el = coForm.elements[name], p = $('[data-err="' + name + '"]', coForm);
      if (p) p.textContent = msg || '';
      if (el) { if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); }
      return !msg;
    }
    function validar() {
      var f = coForm.elements, ok = true, first = null;
      var nom = f.nombre.value.trim().replace(/\s+/g, ' ');
      var ind = (f.indicativo.value.trim() || '+57').replace(/[^\d+]/g, ''); if (ind.charAt(0) !== '+') ind = '+' + ind;
      var tel = f.telefono.value.replace(/\D/g, '');
      var r1 = nom.split(' ').filter(function (w) { return w.length >= 2; }).length >= 2 ? '' : 'Escribe tu nombre y apellido.';
      var r2 = !tel ? 'Escribe tu número de WhatsApp.' : (ind === '+57' ? (/^3\d{9}$/.test(tel) ? '' : 'Escribe un celular colombiano de 10 dígitos (empieza por 3).') : (tel.length >= 7 && tel.length <= 14 ? '' : 'Revisa el número.'));
      var r3 = f.acepto.checked ? '' : 'Debes aceptar las políticas para continuar.';
      [['nombre', r1], ['telefono', r2], ['acepto', r3]].forEach(function (x) { if (!setErr(x[0], x[1])) { ok = false; if (!first) first = f[x[0]]; } });
      if (first) first.focus();
      if (!ok) return null;
      var telFmt = ind === '+57' ? '+57 ' + tel.slice(0, 3) + ' ' + tel.slice(3, 6) + ' ' + tel.slice(6) : ind + ' ' + tel;
      return { nombre: nom, telefono: telFmt, ciudad: f.ciudad.value.trim(), notas: f.notas.value.trim().replace(/\s+/g, ' ') };
    }
    function pasoArchivo(lista, url) {
      var fs = lista.map(function (i) { return files[i.key]; }).filter(Boolean);
      var share = fs.length && navigator.canShare && navigator.canShare({ files: fs });
      var box = $('[data-checkout-file]', co);
      $('[data-checkout-files]', box).innerHTML = lista.map(function (i) { return '<li>' + esc(i.archivo) + '</li>'; }).join('');
      $('[data-share-file]', box).hidden = !share;
      $('[data-open-wa]', box).href = url;
      box._files = fs;
      coForm.hidden = true; box.hidden = false;
    }
    if (co) co.addEventListener('click', function (e) {
      var sb = e.target.closest('[data-share-file]');
      if (sb) { var box = $('[data-checkout-file]', co); navigator.share({ files: box._files, text: 'Archivo para mi pedido de DTF en Edicar' }).catch(function () {}); }
      if (e.target.closest('[data-file-done]')) { coForm.hidden = false; $('[data-checkout-file]', co).hidden = true; closeCheckout(); }
    });
    if (coForm) {
      ['nombre', 'telefono', 'acepto'].forEach(function (n) { coForm.elements[n].addEventListener(n === 'acepto' ? 'change' : 'input', function () { if (coForm.elements[n].getAttribute('aria-invalid') || n === 'acepto') setErr(n, ''); }); });
      coForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!items.length) return;
        var c = validar(); if (!c) return;
        cliente = c;
        var num = CFG.whatsapp;
        var url = num ? 'https://wa.me/' + num + '?text=' + encodeURIComponent(mensaje()) : '/contacto/';
        track('enviar_pedido', { prendas: totals().unidades });
        var conArchivo = items.filter(function (i) { return i.archivo; });
        var w = window.open(url, '_blank'); if (w) { try { w.opener = null; } catch (err) {} } else if (!conArchivo.length) window.location.href = url;
        if (conArchivo.length) pasoArchivo(conArchivo, url);
      });
    }
    document.addEventListener('change', function (e) { var inp = e.target.closest('[data-ci-input]'); if (inp) setQty(+inp.getAttribute('data-ci-input'), inp.value); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root && !root.hidden) { if (!closeCheckout()) close(); } });
    window.addEventListener('storage', function (e) { if (e.key === KEY) { try { items = JSON.parse(e.newValue || '[]') || []; } catch (er) { items = []; } render(); } });
    render();
    return { add: add, open: open };
  })();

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
