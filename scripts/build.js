#!/usr/bin/env node
/*
 * Edicar · Generador del sitio estático (sin dependencias).
 *
 *   node scripts/build.js        → genera /dist listo para publicar
 *
 * Fuentes:
 *   site.config.json             → datos de la empresa, contacto, redes, formulario
 *   src/data/catalogo.json       → categorías y productos
 *   src/layouts/*.html           → estructura base
 *   src/partials/*.html          → cabecera, pie, bloques reutilizables
 *   src/pages/**.html            → páginas (primera línea: <!--meta {...} -->)
 *   src/assets/**                → CSS, JS, fuentes, imágenes (se copian tal cual)
 *   src/static/**                → archivos que van a la raíz del sitio
 *
 * Plantillas:
 *   {{ruta.al.valor}}            valor escapado      {{{ruta}}}  valor sin escapar
 *   {{icon:nombre}}              icono SVG           <!-- @include archivo.html -->
 *   <!-- @if a.b || !c --> ... <!-- @else --> ... <!-- @endif -->
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { icon } = require('./iconos');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');

require(path.join(SRC, 'assets/js/prendas-svg.js'));
const Prendas = globalThis.EdicarPrendas;

// ---------------------------------------------------------------- utilidades
const readJSON = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const get = (obj, p) => p.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
const stripPrivate = (o) => {
  if (Array.isArray(o)) return o.map(stripPrivate);
  if (o && typeof o === 'object') {
    const r = {};
    for (const k of Object.keys(o)) if (!k.startsWith('_')) r[k] = stripPrivate(o[k]);
    return r;
  }
  return o;
};
const trim = (s) => (typeof s === 'string' ? s.trim() : s);
const warn = (m) => console.warn('  ⚠ ' + m);

function rmrf(dir) { fs.rmSync(dir, { recursive: true, force: true }); }
function copyDir(from, to) {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'README.md') continue;
    const a = path.join(from, e.name), b = path.join(to, e.name);
    e.isDirectory() ? copyDir(a, b) : fs.copyFileSync(a, b);
  }
}
function walk(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p, base) : [path.relative(base, p)];
  });
}

// ---------------------------------------------------------------- datos
const config = stripPrivate(readJSON(process.env.EDICAR_CONFIG ? path.resolve(process.env.EDICAR_CONFIG) : path.join(ROOT, 'site.config.json')));
const catalogo = stripPrivate(readJSON(path.join(SRC, 'data/catalogo.json')));

const C = config.contacto || {};
for (const k of Object.keys(C)) C[k] = trim(C[k]);
const R = config.redes || {};
for (const k of Object.keys(R)) R[k] = trim(R[k]);
const dominio = (config.sitio.dominio || '').replace(/\/+$/, '');

const waNumero = String(C.whatsapp || '').replace(/\D/g, '');
if (C.whatsapp && !/^\d{10,15}$/.test(waNumero)) warn('contacto.whatsapp no parece un número internacional válido (ej. 573001234567).');
const waUrl = (msg) => (waNumero ? 'https://wa.me/' + waNumero + '?text=' + encodeURIComponent(msg) : '');

const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
function fechaLarga(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? `${+m[3]} de ${meses[+m[2] - 1]} de ${m[1]}` : '';
}

// Productos normalizados
const categorias = catalogo.categorias || [];
const catPorSlug = Object.fromEntries(categorias.map((c) => [c.slug, c]));
const ids = new Set();
const productos = (catalogo.productos || []).filter((p) => p.activo !== false).map((p) => {
  if (!p.id) throw new Error('Producto sin "id": ' + JSON.stringify(p).slice(0, 80));
  if (ids.has(p.id)) throw new Error('Id de producto repetido: ' + p.id);
  ids.add(p.id);
  if (!catPorSlug[p.categoria]) warn(`Producto "${p.id}": categoría "${p.categoria}" no existe.`);
  const colores = (p.colores || []).map((c) => (typeof c === 'string' ? { nombre: c, hex: '' } : c)).filter((c) => c && c.nombre);
  const precio = p.precio === '' || p.precio == null ? null : Number(p.precio);
  return {
    ...p,
    nombre: trim(p.nombre) || 'Producto',
    descripcion: trim(p.descripcion) || '',
    referencia: trim(p.referencia) || '',
    nota: trim(p.nota) || '',
    colores,
    tallas: (p.tallas || []).map(trim).filter(Boolean),
    precio: Number.isFinite(precio) ? precio : null,
    imagenes: (p.imagenes || []).map(trim).filter(Boolean),
    categoriaNombre: (catPorSlug[p.categoria] || {}).nombre || ''
  };
});
const categoriasActivas = categorias.filter((c) => productos.some((p) => p.categoria === c.slug));
const fmtPrecio = (n) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: catalogo.moneda || 'COP', maximumFractionDigits: 0 }).format(n);

function mensajeProducto(p) {
  return `Hola Edicar, me interesa este producto: ${p.nombre}${p.referencia ? ' (Ref. ' + p.referencia + ')' : ''}. ¿Me pueden dar información sobre colores, tallas y disponibilidad?`;
}
function consultaHref(p) {
  return waUrl(mensajeProducto(p)) || '/contacto/?producto=' + encodeURIComponent(p.nombre + (p.referencia ? ' (Ref. ' + p.referencia + ')' : ''));
}

// ---------------------------------------------------------------- bloques HTML
function media(p, alt, eager) {
  if (p.imagenes.length) {
    return `<img src="${esc(p.imagenes[0])}" alt="${esc(alt)}" width="800" height="1000"${p.enfoque ? ` style="object-position:${esc(p.enfoque)}"` : ''} ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  }
  return Prendas.svg(p.ilustracion, p.tono, alt);
}

function tarjetaProducto(p, i) {
  const busc = [p.nombre, p.descripcion, p.referencia, p.categoriaNombre, ...p.colores.map((c) => c.nombre), ...p.tallas].join(' ').toLowerCase();
  const swatches = p.colores.length
    ? `<ul class="swatches" aria-label="${p.colores.length} colores disponibles">${p.colores.slice(0, 7).map((c) => `<li title="${esc(c.nombre)}"><span style="--sw:${esc(c.hex || '#ccc')}"></span><span class="sr-only">${esc(c.nombre)}</span></li>`).join('')}${p.colores.length > 7 ? `<li class="swatches__more">+${p.colores.length - 7}</li>` : ''}</ul>`
    : '';
  const wa = waNumero;
  const segunda = p.imagenes[1] ? `<img class="product-card__alt" src="${esc(p.imagenes[1])}" alt="" width="800" height="1000" loading="lazy" decoding="async">` : '';
  const badges = [
    p.nota ? `<span class="badge badge--dark">${esc(p.nota)}</span>` : '',
    p.precioMayor ? `<span class="badge badge--mayor">Precio por mayor</span>` : '',
    p.colores.length >= 10 ? `<span class="badge">${p.colores.length} colores</span>` : ''
  ].filter(Boolean).slice(0, 2).join('');
  return `
<article class="product-card reveal" id="${esc(p.id)}" data-product="${esc(p.id)}" data-categoria="${esc(p.categoria)}" data-colores="${esc(p.colores.map((c) => c.nombre.toLowerCase()).join('|'))}" data-tallas="${esc(p.tallas.join('|').toLowerCase())}" data-texto="${esc(busc)}" data-precio="${p.precio ?? ''}" data-orden="${i}" style="--d:${(i % 4) * 60}ms">
  <button class="product-card__media${segunda ? ' has-alt' : ''}" type="button" data-open-product="${esc(p.id)}" aria-label="Ver detalles: ${esc(p.nombre)}">
    ${media(p, p.nombre, false)}${segunda}
    ${badges ? `<span class="product-card__badges">${badges}</span>` : ''}
    <span class="product-card__view">Vista rápida</span>
  </button>
  <div class="product-card__body">
    <p class="product-card__cat">${esc(p.categoriaNombre)}${p.referencia ? ` · Ref. ${esc(p.referencia)}` : ''}</p>
    <h3 class="product-card__title"><button type="button" data-open-product="${esc(p.id)}">${esc(p.nombre)}</button></h3>
    <div class="product-card__prices">
      <span class="product-card__price">${p.precio != null ? (p.precioDesde ? '<small>Desde</small> ' : '') + esc(fmtPrecio(p.precio)) + (p.unidad ? ` <small>/ ${esc(p.unidad)}</small>` : '') : (p.cotizar ? 'Cotízalo' : 'Precio a consultar')}</span>
      ${p.cotizar && p.precio == null ? `<span class="product-card__quote">Precio según tu diseño</span>` : ''}
      ${p.precioMayor ? `<span class="product-card__mayor">Mayor: <strong>${esc(fmtPrecio(p.precioMayor.precio))}</strong> <small>(${p.precioMayor.desde}+ und.)</small></span>` : ''}
    </div>
    ${swatches}
    ${p.tallas.length ? `<p class="product-card__sizes"><span class="sr-only">Tallas: </span>${p.tallas.map(esc).join(' · ')}</p>` : ''}
    <button class="btn btn--sm btn--block btn--dark product-card__cta" type="button" data-open-product="${esc(p.id)}">
      ${icon('bag')}Agregar al pedido
    </button>
  </div>
</article>`;
}

function gridProductos(lista, extraClass) {
  if (!lista.length) return '<p class="empty">Muy pronto encontrarás aquí nuevas prendas.</p>';
  return `<div class="product-grid ${extraClass || ''}">${lista.map(tarjetaProducto).join('')}</div>`;
}

function fotoCategoria(c) {
  const src = c.imagen || (productos.find((x) => x.categoria === c.slug && x.imagenes.length) || {}).imagenes?.[0];
  return src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async">` : '';
}
function bloqueCategorias() {
  return `<ul class="cat-rail">${categoriasActivas.filter((c) => !c.aparte).map((c, i) => {
    const n = productos.filter((x) => x.categoria === c.slug).length;
    return `
  <li class="reveal" style="--d:${(i % 6) * 60}ms"><a class="cat-tile" href="/catalogo/?categoria=${esc(c.slug)}">
    <span class="cat-tile__img">${fotoCategoria(c)}</span>
    <span class="cat-tile__name">${esc(c.corto || c.nombre)}</span>
    <span class="cat-tile__count">${n} ${n === 1 ? 'producto' : 'productos'}</span>
  </a></li>`;
  }).join('')}</ul>`;
}

function heroSlides() {
  const fotoP = (id, k = 0) => { const p = productos.find((x) => x.id === id); return p && p.imagenes[k] ? p.imagenes[k] : ''; };
  const S = [
    { kicker: 'Camisetas básicas', title: 'Básicos que <span>se venden solos</span>', text: 'Tela fría, algodón peruano, licra algodón y más. Muchos colores y tallas S a XL.', href: '/catalogo/?categoria=camisetas-basicas', cta: 'Ver camisetas', imgs: [fotoP('camiseta-basica-regular-fit-tela-fria'), fotoP('camiseta-oversize-algodon-peruano-310')] },
    { kicker: 'Blusones y tops', title: 'Cortes boxy, <span>rayas y rib</span>', text: 'Blusones, crop tops y esqueletos en talla única para combinar a tu estilo.', href: '/catalogo/?categoria=blusones-tops', cta: 'Ver blusones', imgs: [fotoP('bluson-boxy-fit-rayas'), fotoP('esqueleto-rib')] },
    { kicker: 'Conjuntos y joggers', title: 'Comodidad <span>para moverte</span>', text: 'Conjuntos, joggers, pantalones bota ancha y chompas perchadas.', href: '/catalogo/?categoria=conjuntos-deportivos', cta: 'Ver conjuntos', imgs: [fotoP('conjunto-urbans-corduroy'), fotoP('chompa-perchada-unisex')] }
  ];
  return `<div class="hslider" data-slider aria-roledescription="carrusel" aria-label="Novedades Edicar">
  <div class="hslider__track">${S.map((s, i) => `
    <section class="hslide${i === 0 ? ' is-active' : ''}" aria-roledescription="diapositiva" aria-label="${i + 1} de ${S.length}"${i ? ' aria-hidden="true"' : ''} data-slide>
      <div class="container hslide__grid">
        <div class="hslide__copy">
          <p class="hslide__kicker">${esc(s.kicker)}</p>
          ${i === 0 ? '<h1' : '<h2'} class="hslide__title">${s.title}${i === 0 ? '</h1>' : '</h2>'}
          <p class="hslide__text">${esc(s.text)}</p>
          <div class="hslide__actions">
            <a class="btn btn--light" href="${s.href}"${i ? ' tabindex="-1"' : ''}>${esc(s.cta)} ${icon('arrow-right')}</a>
            <a class="btn btn--ghost-light" href="/catalogo/"${i ? ' tabindex="-1"' : ''}>Todo el catálogo</a>
          </div>
        </div>
        <div class="hslide__media" aria-hidden="true">${s.imgs.filter(Boolean).map((src, k) => `<img src="${esc(src)}" alt="" ${i === 0 && k === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`).join('')}</div>
      </div>
    </section>`).join('')}
  </div>
  <div class="container hslider__nav">
    <button class="hslider__arrow" type="button" data-slide-prev aria-label="Anterior">${icon('arrow-right')}</button>
    <div class="hslider__dots">${S.map((s, i) => `<button type="button" data-slide-dot="${i}" aria-label="Ir a ${esc(s.kicker)}"${i === 0 ? ' aria-current="true"' : ''}></button>`).join('')}</div>
    <button class="hslider__arrow" type="button" data-slide-next aria-label="Siguiente">${icon('arrow-right')}</button>
  </div>
</div>`;
}

function chipsCategorias() {
  return `<button class="chip is-active" type="button" data-cat="" aria-pressed="true">Todo <span class="chip__n">${productos.length}</span></button>` +
    categoriasActivas.map((c) => {
      const n = productos.filter((p) => p.categoria === c.slug).length;
      return `<button class="chip" type="button" data-cat="${esc(c.slug)}" aria-pressed="false">${esc(c.nombre)} <span class="chip__n">${n}</span></button>`;
    }).join('');
}

function opcionesFiltro() {
  const colores = [...new Set(productos.flatMap((p) => p.colores.map((c) => c.nombre)))].sort((a, b) => a.localeCompare(b, 'es'));
  const ordenTallas = ['xxs', 'xs', 's', 'm', 'l', 'xl', 'xxl', '2xl', 'xxxl', '3xl', '4xl'];
  const tallas = [...new Set(productos.flatMap((p) => p.tallas))].sort((a, b) => {
    const ia = ordenTallas.indexOf(a.toLowerCase()), ib = ordenTallas.indexOf(b.toLowerCase());
    if (ia > -1 && ib > -1) return ia - ib;
    const na = parseFloat(a), nb = parseFloat(b);
    if (!isNaN(na) && !isNaN(nb)) return na - nb;
    return a.localeCompare(b, 'es');
  });
  const opt = (arr) => arr.map((v) => `<option value="${esc(v.toLowerCase())}">${esc(v)}</option>`).join('');
  return { colores: opt(colores), tallas: opt(tallas), hayColores: colores.length > 0, hayTallas: tallas.length > 0, hayPrecios: productos.some((p) => p.precio != null) };
}

function canalesContacto() {
  const items = [];
  if (waNumero) items.push(['whatsapp', 'WhatsApp', waNumero.startsWith('57') && waNumero.length === 12 ? `+57 ${waNumero.slice(2, 5)} ${waNumero.slice(5, 8)} ${waNumero.slice(8)}` : '+' + waNumero, waUrl(C.mensajeWhatsappGeneral || 'Hola Edicar'), true]);
  if (C.telefono) items.push(['phone', 'Teléfono', C.telefono, 'tel:' + C.telefono.replace(/[^\d+]/g, ''), false]);
  if (C.correo) items.push(['mail', 'Correo', C.correo, 'mailto:' + C.correo, false]);
  const dir = [C.direccion, [C.ciudad, C.departamento].filter(Boolean).join(', '), C.direccion || C.ciudad ? C.pais : ''].filter(Boolean).join(' · ');
  if (C.direccion || C.ciudad) items.push(['pin', 'Ubicación', dir, '', false]);
  if (C.horario) items.push(['clock', 'Horario de atención', C.horario, '', false]);
  if (!items.length) return '';
  return `<ul class="channels">${items.map(([ic, t, v, href, ext]) => `
    <li class="channel">
      <span class="channel__icon">${icon(ic)}</span>
      <span class="channel__text"><span class="channel__label">${esc(t)}</span>
      ${href ? `<a href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${esc(v)}</a>` : `<span>${esc(v)}</span>`}</span>
    </li>`).join('')}</ul>`;
}

const REDES = [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['tiktok', 'TikTok'], ['linkedin', 'LinkedIn'], ['youtube', 'YouTube']];
function enlacesRedes(cls) {
  const act = REDES.filter(([k]) => R[k]);
  if (!act.length) return '';
  return `<ul class="social ${cls || ''}">${act.map(([k, n]) => `<li><a href="${esc(R[k])}" target="_blank" rel="noopener me" aria-label="${n}">${icon(k)}</a></li>`).join('')}</ul>`;
}

// Fotos de ambientación (cadena o { src, enfoque })
const IMG = config.imagenes || {};
const normFoto = (f) => (!f ? null : typeof f === 'string' ? (f.trim() ? { src: f.trim(), enfoque: '' } : null) : f.src ? f : null);
function foto(f, alt, eager) {
  return `<img src="${esc(f.src)}" alt="${esc(alt || '')}"${f.enfoque ? ` style="object-position:${esc(f.enfoque)}"` : ''} ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}
function heroVisual() {
  const fotos = (Array.isArray(IMG.hero) ? IMG.hero : [IMG.hero]).map(normFoto).filter(Boolean);
  const ilus = [['camiseta', '#151515'], ['camiseta-v', '#f4f1ea'], ['buzo', '#2f2f2f']];
  const capt = ['Conjuntos', 'Básicos', 'Buzos'];
  const cls = ['hv--main', 'hv--top', 'hv--bottom'];
  const del = [200, 380, 520];
  const fl = ['float', 'float float--slow', 'float float--late'];
  return `<div class="hero__visual${fotos.length ? ' hero__visual--photos' : ''}" aria-hidden="true">` + cls.map((c, i) => fotos[i]
    ? `<figure class="hv ${c} anim-scale" style="--d:${del[i]}ms">${foto(fotos[i], '', i === 0)}<figcaption>${capt[i]}</figcaption></figure>`
    : `<figure class="hv ${c} anim-scale" style="--d:${del[i]}ms"><span class="hv__art ${fl[i]}">${Prendas.svg(ilus[i][0], ilus[i][1], '')}</span><figcaption>${capt[i]}</figcaption></figure>`).join('') +
    `<span class="hero__badge"><span>Esenciales</span> que se adaptan a ti</span></div>`;
}
function deportivaVisual(extra) {
  const f = normFoto(IMG.deportiva);
  if (f) return `<figure class="sport-photo reveal">${foto(f, 'Colección deportiva Edicar')}</figure>`;
  return `<div class="sport-banner__art reveal" aria-hidden="true">
      <span class="sport-banner__piece p1 float">${Prendas.svg('chaqueta', '#262626', '')}</span>
      <span class="sport-banner__piece p2 float float--slow">${Prendas.svg('jogger', '#3a3a3a', '')}</span>
      <span class="sport-banner__piece p3 float float--late">${Prendas.svg('deportiva', '#d9cdb8', '')}</span></div>`;
}
function nosotrosVisual(dark) {
  const f = normFoto(IMG.nosotros);
  if (f) return `<figure class="split__photo">${foto(f, 'Prendas de vestir Edicar')}<figcaption>Edicar · <em>desde ${esc(config.empresa.fundacion || '')}</em></figcaption></figure>`;
  return `<div class="stack-art${dark ? ' stack-art--dark' : ''}" aria-hidden="true">
        <span class="stack-art__item s1">${Prendas.svg('camiseta', '#e9e1d3', '')}</span>
        <span class="stack-art__item s2">${Prendas.svg('camiseta-v', '#1a1a1a', '')}</span>
        <span class="stack-art__item s3">${Prendas.svg('manga-larga', '#5a5a5a', '')}</span>
        <span class="stack-art__label">Edicar<br><em>esenciales</em></span></div>`;
}

// ---------------------------------------------------------------- contexto
const anioActual = new Date().getFullYear();
const anioIni = config.sitio.anioInicioCopyright || anioActual;
const POR_DEFINIR = '[Por definir]';

const ctx = {
  ...config,
  contacto: { ...C, whatsappVisible: waNumero.startsWith('57') && waNumero.length === 12 ? `+57 ${waNumero.slice(2, 5)} ${waNumero.slice(5, 8)} ${waNumero.slice(8)}` : (waNumero ? '+' + waNumero : ''), whatsappNumero: waNumero, whatsappUrl: waUrl(C.mensajeWhatsappGeneral || 'Hola Edicar'), correoUrl: C.correo ? 'mailto:' + C.correo : '', telefonoUrl: C.telefono ? 'tel:' + C.telefono.replace(/[^\d+]/g, '') : '' },
  redes: R,
  dominio,
  hay: {
    whatsapp: !!waNumero,
    canales: !!(waNumero || C.telefono || C.correo || C.direccion || C.ciudad || C.horario),
    redes: REDES.some(([k]) => R[k]),
    instagram: !!R.instagram,
    flotantes: !!waNumero,
    correo: !!C.correo,
    ga: !!(config.analitica && config.analitica.googleAnalyticsId),
    formEndpoint: config.formulario.proveedor === 'endpoint' && !!config.formulario.endpoint,
    netlify: config.formulario.proveedor === 'netlify',
    formWhatsapp: config.formulario.proveedor === 'whatsapp'
  },
  legalv: {
    razonSocial: config.empresa.razonSocial,
    nit: config.empresa.nit || POR_DEFINIR,
    direccion: [C.direccion, C.ciudad, C.departamento, C.pais].filter(Boolean).join(', ') || POR_DEFINIR,
    correo: C.correoDatosPersonales || C.correo || POR_DEFINIR,
    telefono: C.telefono || (waNumero ? '+' + waNumero : '') || POR_DEFINIR,
    sitio: dominio.replace(/^https?:\/\//, ''),
    fecha: fechaLarga(config.legal.fechaActualizacion) || POR_DEFINIR
  },
  build: {
    anio: anioActual,
    anios: anioIni < anioActual ? `${anioIni}–${anioActual}` : String(anioActual),
    v: '',
    fecha: new Date().toISOString().slice(0, 10)
  },
  bloques: {
    destacados: gridProductos(productos.filter((p) => p.destacado).slice(0, 8)),
    catalogo: gridProductos(productos, 'product-grid--catalog'),
    deportivos: gridProductos(productos.filter((p) => p.deportivo)),
    categorias: bloqueCategorias(),
    heroSlides: heroSlides(),
    navAparte: categoriasActivas.filter((c) => c.aparte).map((c) => `<li><a class="nav__link nav__link--cat" data-cat-link="${esc(c.slug)}" href="/catalogo/?categoria=${esc(c.slug)}">${esc(c.corto || c.nombre)}</a></li>`).join(''),
    navCategorias: categoriasActivas.filter((c) => !c.aparte).map((c) => `<li><a class="nav__link nav__link--cat" data-cat-link="${esc(c.slug)}" href="/catalogo/?categoria=${esc(c.slug)}">${esc(c.corto || c.nombre)}</a></li>`).join(''),
    categoriasSide: categoriasActivas.map((c) => { const n = productos.filter((p) => p.categoria === c.slug).length; return `<button class="chip" type="button" data-cat="${esc(c.slug)}" aria-pressed="false">${esc(c.nombre)} <span class="chip__n">${n}</span></button>`; }).join(''),
    heroVisual: heroVisual(),
    deportivaVisual: deportivaVisual(),
    nosotrosVisual: nosotrosVisual(false),
    nosotrosVisualDark: nosotrosVisual(true),
    marquesina: (() => { const t = categoriasActivas.map((c) => `<span>${esc(c.nombre)}</span><i>✦</i>`).join(''); return t + t + t; })(),
    chips: chipsCategorias(),
    canales: canalesContacto(),
    redes: enlacesRedes(),
    redesFooter: enlacesRedes('social--light'),
    datosCatalogo: JSON.stringify({ moneda: catalogo.moneda || 'COP', categorias, productos: productos.map((p) => ({ ...p, consulta: consultaHref(p), mensaje: mensajeProducto(p) })) }).replace(/</g, '\\u003c'),
    categoriasFooter: categoriasActivas.map((c) => `<li><a href="/catalogo/?categoria=${esc(c.slug)}">${esc(c.nombre)}</a></li>`).join('')
  },
  stats: { maxColores: Math.max(...productos.map((p) => p.colores.length)), conMayor: productos.filter((p) => p.precioMayor).length, productos: productos.length, categorias: categoriasActivas.length, deportivos: productos.filter((p) => p.deportivo).length },
  filtros: opcionesFiltro()
};

// Versión de recursos (cache busting)
const hash = crypto.createHash('sha1');
for (const f of walk(path.join(SRC, 'assets')).sort()) hash.update(fs.readFileSync(path.join(SRC, 'assets', f)));
hash.update(JSON.stringify(config));
ctx.build.v = hash.digest('hex').slice(0, 10);

// ---------------------------------------------------------------- motor de plantillas
function partial(name) {
  const f = path.join(SRC, 'partials', name);
  if (!fs.existsSync(f)) throw new Error('Parcial no encontrado: ' + name);
  return fs.readFileSync(f, 'utf8');
}
function evalCond(expr, c) {
  return expr.split('||').some((part) => part.split('&&').every((t) => {
    t = t.trim();
    const neg = t.startsWith('!');
    const v = get(c, neg ? t.slice(1).trim() : t);
    const truthy = Array.isArray(v) ? v.length > 0 : !!v;
    return neg ? !truthy : truthy;
  }));
}
function render(tpl, c, file) {
  for (let i = 0; i < 10 && /<!--\s*@include\s/.test(tpl); i++) {
    tpl = tpl.replace(/<!--\s*@include\s+([\w\-./]+)\s*-->/g, (_, n) => partial(n));
  }
  const IF = /<!--\s*@if\s+(.+?)\s*-->((?:(?!<!--\s*@if\s)[\s\S])*?)<!--\s*@endif\s*-->/;
  let m;
  while ((m = IF.exec(tpl))) {
    const [yes, no = ''] = m[2].split(/<!--\s*@else\s*-->/);
    tpl = tpl.slice(0, m.index) + (evalCond(m[1], c) ? yes : no) + tpl.slice(m.index + m[0].length);
  }
  tpl = tpl.replace(/\{\{\{\s*([\w.]+)\s*\}\}\}/g, (_, k) => {
    const v = get(c, k);
    if (v === undefined) warn(`${file}: variable sin definir {{{${k}}}}`);
    return v == null ? '' : String(v);
  });
  tpl = tpl.replace(/\{\{\s*icon:([\w-]+)\s*\}\}/g, (_, n) => icon(n));
  tpl = tpl.replace(/\{\{\s*ilus:([\w-]+):(#[0-9a-fA-F]{3,6})\s*\}\}/g, (_, t, tono) => Prendas.svg(t, tono, ''));
  tpl = tpl.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, k) => {
    const v = get(c, k);
    if (v === undefined) warn(`${file}: variable sin definir {{${k}}}`);
    return esc(v);
  });
  return tpl;
}

// ---------------------------------------------------------------- JSON-LD
function jsonLd(page) {
  const org = {
    '@type': 'Organization',
    '@id': dominio + '/#organizacion',
    name: config.empresa.razonSocial,
    alternateName: config.empresa.nombreComercial,
    url: dominio + '/',
    logo: dominio + '/assets/img/logo-edicar.png',
    slogan: config.empresa.eslogan,
    description: 'Comercialización y venta de prendas de vestir lisas, básicas y deportivas.'
  };
  if (config.empresa.nit) org.taxID = config.empresa.nit;
  if (config.empresa.fundacion) org.foundingDate = String(config.empresa.fundacion);
  if (C.correo) org.email = C.correo;
  if (C.telefono) org.telephone = C.telefono;
  if (C.ciudad || C.direccion) org.address = { '@type': 'PostalAddress', streetAddress: C.direccion || undefined, addressLocality: C.ciudad || undefined, addressRegion: C.departamento || undefined, addressCountry: 'CO' };
  const sameAs = REDES.map(([k]) => R[k]).filter(Boolean);
  if (sameAs.length) org.sameAs = sameAs;
  const graph = [org, { '@type': 'WebSite', '@id': dominio + '/#sitio', url: dominio + '/', name: 'Edicar', inLanguage: 'es-CO', publisher: { '@id': dominio + '/#organizacion' } }];
  if (page.path !== '/') {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: dominio + '/' },
        { '@type': 'ListItem', position: 2, name: page.breadcrumb || page.h1 || page.title, item: dominio + page.path }
      ]
    });
  }
  if (page.itemList) {
    const lista = page.itemList === 'deportivos' ? productos.filter((p) => p.deportivo) : productos;
    graph.push({
      '@type': 'ItemList',
      name: page.breadcrumb,
      itemListElement: lista.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: dominio + page.path + '#' + p.id, name: p.nombre }))
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

// ---------------------------------------------------------------- build
console.log('Edicar · generando sitio…');
rmrf(DIST);
fs.mkdirSync(DIST, { recursive: true });
copyDir(path.join(SRC, 'assets'), path.join(DIST, 'assets'));
copyDir(path.join(SRC, 'static'), DIST);
fs.mkdirSync(path.join(DIST, 'data'), { recursive: true });
fs.copyFileSync(path.join(SRC, 'data/catalogo.json'), path.join(DIST, 'data/catalogo.json'));

// Configuración pública para el navegador
const publico = {
  whatsapp: waNumero,
  mensajeWhatsappGeneral: C.mensajeWhatsappGeneral || '',
  correo: C.correo || '',
  formulario: { proveedor: config.formulario.proveedor, endpoint: config.formulario.endpoint || '' }
};
fs.writeFileSync(path.join(DIST, 'assets/js/config.js'), 'window.EDICAR_CONFIG=' + JSON.stringify(publico) + ';\n');

const layout = fs.readFileSync(path.join(SRC, 'layouts/base.html'), 'utf8');
const pagesDir = path.join(SRC, 'pages');
const sitemap = [];
for (const rel of walk(pagesDir).filter((f) => f.endsWith('.html')).sort()) {
  const raw = fs.readFileSync(path.join(pagesDir, rel), 'utf8');
  const mm = /^<!--meta\s+([\s\S]*?)-->\s*/.exec(raw);
  if (!mm) throw new Error(`${rel}: falta el bloque <!--meta {...} -->`);
  const page = JSON.parse(mm[1]);
  const body = raw.slice(mm[0].length);
  page.canonical = dominio + page.path;
  page.ogImage = dominio + (page.ogImage || '/assets/img/og-edicar.jpg');
  const pctx = { ...ctx, page };
  pctx.page.jsonld = jsonLd(page);
  const contenido = render(body, pctx, rel);
  pctx.page.content = '%%CONTENIDO%%';
  const html = render(layout, pctx, 'layouts/base.html').replace('%%CONTENIDO%%', () => contenido);

  const out = page.output || (page.path === '/' ? 'index.html' : page.path.replace(/^\//, '') + (page.path.endsWith('/') ? 'index.html' : ''));
  const dest = path.join(DIST, out);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, html.replace(/\n\s*\n\s*\n+/g, '\n\n'));
  if (!page.noindex) sitemap.push({ loc: page.canonical, priority: page.priority || '0.7', changefreq: page.changefreq || 'monthly' });
  console.log('  ✓ ' + (page.path.padEnd(32)) + '→ dist/' + out);
}

fs.writeFileSync(path.join(DIST, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  sitemap.map((u) => `  <url><loc>${u.loc}</loc><lastmod>${ctx.build.fecha}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`).join('\n') +
  '\n</urlset>\n');
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /gracias/\n\nSitemap: ${dominio}/sitemap.xml\n`);

// Página corta por producto (/p/<id>/): vista previa con foto en WhatsApp y redirección a su ficha
for (const p of productos) {
  const jpg = `/assets/img/og/${p.id}.jpg`;
  const img = fs.existsSync(path.join(SRC, jpg)) ? jpg : (p.imagenes[0] || '/icon-512.png');
  const precio = p.precio != null ? (p.precioDesde ? 'Desde ' : '') + fmtPrecio(p.precio) : (p.cotizar ? 'Cotízalo' : 'Precio a consultar');
  const desc = [p.referencia ? 'Ref. ' + p.referencia : '', precio, p.precioMayor ? 'Por mayor ' + fmtPrecio(p.precioMayor.precio) + ' c/u (' + p.precioMayor.desde + '+)' : ''].filter(Boolean).join(' · ');
  const destino = `/catalogo/#${p.id}`;
  const dir = path.join(DIST, 'p', p.id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(p.nombre)} | Edicar</title>
  <meta name="description" content="${esc(desc)}">
  <meta name="robots" content="noindex">
  <meta property="og:type" content="product">
  <meta property="og:site_name" content="Edicar">
  <meta property="og:title" content="${esc(p.nombre)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:image" content="${dominio}${img}">
  <meta property="og:url" content="${dominio}/p/${p.id}/">
  <meta name="twitter:card" content="summary_large_image">
  <meta http-equiv="refresh" content="0; url=${destino}">
  <style>body{font-family:system-ui,sans-serif;text-align:center;padding:32px;color:#1c323d}img{max-width:320px;width:100%;border-radius:12px}</style>
</head>
<body>
  <img src="${img}" alt="${esc(p.nombre)}">
  <h1>${esc(p.nombre)}</h1>
  <p>${esc(desc)}</p>
  <p><a href="${destino}">Ver en el catálogo</a></p>
</body>
</html>
`);
}

// Cabeceras HTTP (seguridad + caché) → dist/_headers (formato que leen Cloudflare Pages y Netlify)
{
  const ga = config.analitica && config.analitica.googleAnalyticsId;
  let formOrigen = '';
  try { if (config.formulario.proveedor === 'endpoint' && config.formulario.endpoint) formOrigen = new URL(config.formulario.endpoint).origin; } catch (e) { warn('formulario.endpoint no es una URL válida.'); }
  const gaHosts = ga ? ' https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com' : '';
  // Hash de cada script en línea de las páginas generadas (no se permite ningún otro script en línea)
  const hashes = new Set();
  for (const f of walk(DIST).filter((x) => x.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(DIST, f), 'utf8');
    for (const m of html.matchAll(/<script(?![^>]*\ssrc=)(?![^>]*type="application\/(?:ld\+)?json")[^>]*>([\s\S]*?)<\/script>/g)) {
      hashes.add("'sha256-" + require('crypto').createHash('sha256').update(m[1]).digest('base64') + "'");
    }
  }
  const csp = [
    "default-src 'self'",
    "script-src 'self' " + [...hashes].join(' ') + (ga ? ' https://www.googletagmanager.com' : ''),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:" + gaHosts,
    "font-src 'self' data:",
    "connect-src 'self'" + gaHosts + (formOrigen ? ' ' + formOrigen : ''),
    "form-action 'self'" + (formOrigen ? ' ' + formOrigen : ''),
    "frame-ancestors 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    'upgrade-insecure-requests'
  ].join('; ');
  const inmutable = 'public, max-age=31536000, immutable';
  const reglas = [
    ['/*', {
      'Content-Security-Policy': csp,
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
      'Cross-Origin-Opener-Policy': 'same-origin'
    }],
    ['/assets/css/*', { 'Cache-Control': inmutable }],
    ['/assets/js/*', { 'Cache-Control': inmutable }],
    ['/assets/fonts/*', { 'Cache-Control': inmutable }],
    ['/assets/img/*', { 'Cache-Control': 'public, max-age=604800' }],
    ['/admin/*', { 'X-Robots-Tag': 'noindex, nofollow' }]
  ];
  fs.writeFileSync(path.join(DIST, '_headers'), reglas.map(([r, h]) => r + '\n' + Object.entries(h).map(([k, v]) => `  ${k}: ${v}`).join('\n')).join('\n\n') + '\n');
  // Hosting sin cabeceras propias (GitHub Pages): la misma política va como <meta> en cada página
  const cspMeta = csp.split('; ').filter((d) => !/^(frame-ancestors|upgrade-insecure-requests)/.test(d)).join('; ');
  for (const f of walk(DIST).filter((x) => x.endsWith('.html'))) {
    const fp = path.join(DIST, f);
    const html = fs.readFileSync(fp, 'utf8');
    if (html.includes('http-equiv="Content-Security-Policy"')) continue;
    fs.writeFileSync(fp, html.replace(/<head>/i, `<head>\n  <meta http-equiv="Content-Security-Policy" content="${cspMeta}">\n  <meta name="referrer" content="strict-origin-when-cross-origin">`));
  }
  // Dominio propio para GitHub Pages
  fs.writeFileSync(path.join(DIST, 'CNAME'), dominio.replace(/^https?:\/\//, '').replace(/\/$/, '') + '\n');
  fs.writeFileSync(path.join(DIST, '.nojekyll'), '');
}

// Avisos útiles para el administrador
if (!waNumero) warn('Sin número de WhatsApp en site.config.json: los botones "Consultar" llevarán al formulario de contacto.');
if (!C.correo) warn('Sin correo empresarial en site.config.json.');
if (!config.empresa.nit) warn('Sin NIT: las políticas legales mostrarán "[Por definir]".');
const sinFoto = productos.filter((p) => !p.imagenes.length).length;
if (sinFoto) warn(`${sinFoto} producto(s) sin fotografía: se muestra ilustración vectorial.`);
const sinRef = productos.filter((p) => !p.referencia).length;
if (sinRef) warn(`${sinRef} producto(s) sin referencia.`);
console.log(`Listo: ${productos.length} productos, ${categorias.length} categorías, ${sitemap.length} URLs en sitemap. Versión ${ctx.build.v}`);
