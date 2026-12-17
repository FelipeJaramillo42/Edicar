(function () {
  'use strict';
  var KEY = 'edicar-catalogo-borrador';
  var data = null, sel = 0;
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { var d = document.createElement('div'); d.textContent = s == null ? '' : s; return d.innerHTML; };
  var slug = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };
  function toast(m) { var t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(function () { t.classList.remove('on'); }, 2200); }
  function save() { localStorage.setItem(KEY, JSON.stringify(data)); }

  function load() {
    var draft = localStorage.getItem(KEY);
    fetch('/data/catalogo.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (pub) {
      if (draft && confirm('Hay un borrador guardado en este navegador con cambios sin descargar. ¿Deseas continuar con el borrador?\n\n(Cancelar = cargar el catálogo publicado)')) data = JSON.parse(draft);
      else data = pub;
      render();
    }).catch(function () {
      data = draft ? JSON.parse(draft) : { moneda: 'COP', categorias: [], productos: [] };
      render(); toast('No se pudo cargar el catálogo publicado.');
    });
  }

  function render() { renderList(); renderEditor(); }

  function renderList() {
    var q = slug($('#filtro').value);
    $('#lista').innerHTML = data.productos.map(function (p, i) {
      if (q && slug(p.nombre + ' ' + p.referencia).indexOf(q) < 0) return '';
      var cat = (data.categorias.find(function (c) { return c.slug === p.categoria; }) || {}).nombre || 'Sin categoría';
      return '<button class="item' + (i === sel ? ' on' : '') + (p.activo === false ? ' off' : '') + '" data-i="' + i + '"><span class="dot" style="background:' + esc(p.tono || '#ccc') + '"></span><span>' + esc(p.nombre || '(sin nombre)') + '<small>' + esc(cat) + (p.referencia ? ' · Ref. ' + esc(p.referencia) : '') + '</small></span></button>';
    }).join('') || '<p style="color:#6b6862">Sin productos.</p>';
  }

  function renderEditor() {
    var p = data.productos[sel];
    if (!p) { $('#editor').innerHTML = '<p>Selecciona o crea un producto.</p>'; return; }
    var cats = data.categorias.map(function (c) { return '<option value="' + esc(c.slug) + '"' + (c.slug === p.categoria ? ' selected' : '') + '>' + esc(c.nombre) + '</option>'; }).join('');
    var ilus = EdicarPrendas.tipos.map(function (t) { return '<option' + (t === p.ilustracion ? ' selected' : '') + '>' + t + '</option>'; }).join('');
    var colores = (p.colores || []).map(function (c, i) {
      c = typeof c === 'string' ? { nombre: c, hex: '#cccccc' } : c;
      return '<div class="row"><input data-color-n="' + i + '" value="' + esc(c.nombre) + '" placeholder="Nombre del color"><input type="color" data-color-h="' + i + '" value="' + esc(c.hex || '#cccccc') + '"><button class="ghost" data-color-del="' + i + '">Quitar</button></div>';
    }).join('');
    var pic = (p.imagenes && p.imagenes[0]) ? '<img src="' + esc(p.imagenes[0]) + '" alt="">' : EdicarPrendas.svg(p.ilustracion, p.tono, '');
    $('#editor').innerHTML =
      '<div class="notice"><b>Cómo publicar los cambios:</b> edita los productos, pulsa <b>Descargar catalogo.json</b> y reemplaza el archivo <code>src/data/catalogo.json</code> del proyecto. Al publicar (Netlify lo hace automáticamente) el sitio se actualiza. Los cambios se guardan como borrador en este navegador mientras tanto.</div>' +
      '<div class="preview"><div class="pic">' + pic + '</div><div><h2>' + esc(p.nombre || 'Nuevo producto') + '</h2><p style="color:#6b6862;margin:0">Id: <code>' + esc(p.id) + '</code> · aparece en la URL <code>/catalogo/#' + esc(p.id) + '</code></p></div></div>' +
      '<div class="grid">' +
        '<label class="full">Nombre del producto<input data-f="nombre" value="' + esc(p.nombre) + '"></label>' +
        '<label>Categoría<select data-f="categoria">' + cats + '</select></label>' +
        '<label>Referencia <span class="h">Código oficial del producto</span><input data-f="referencia" value="' + esc(p.referencia) + '"></label>' +
        '<label>Nota destacada <span class="h">Opcional. Ej.: Descuento mayorista</span><input data-f="nota" value="' + esc(p.nota || '') + '"></label>' +
        '<label class="full">Descripción<textarea data-f="descripcion">' + esc(p.descripcion) + '</textarea></label>' +
        '<label>Precio (opcional) <span class="h">Solo números, sin puntos. Vacío = «Precio a consultar»</span><input data-f="precio" type="number" min="0" step="1" value="' + (p.precio == null ? '' : p.precio) + '"></label>' +
        '<label>Tallas <span class="h">Separadas por coma. Ej.: S, M, L, XL</span><input data-f="tallas" value="' + esc((p.tallas || []).join(', ')) + '"></label>' +
        '<label class="full">Imágenes <span class="h">Una ruta por línea, ej.: /assets/img/productos/camiseta-negra-1.webp (guárdelas en src/assets/img/productos/)</span><textarea data-f="imagenes" style="min-height:70px">' + esc((p.imagenes || []).join('\n')) + '</textarea></label>' +
        '<label>Ilustración de respaldo <span class="h">Se muestra si no hay imagen</span><select data-f="ilustracion">' + ilus + '</select></label>' +
        '<label>Tono de la ilustración<input data-f="tono" type="color" value="' + esc(p.tono || '#1c1c1c') + '"></label>' +
      '</div>' +
      '<h3>Colores disponibles</h3>' + colores + '<button class="ghost" id="addColor">+ Agregar color</button>' +
      '<h3>Visibilidad</h3><div class="checks">' +
        '<label><input type="checkbox" data-f="activo"' + (p.activo !== false ? ' checked' : '') + '> Publicado</label>' +
        '<label><input type="checkbox" data-f="destacado"' + (p.destacado ? ' checked' : '') + '> Destacado en el inicio</label>' +
        '<label><input type="checkbox" data-f="deportivo"' + (p.deportivo ? ' checked' : '') + '> Aparece en Colección deportiva</label>' +
      '</div>' +
      '<div class="bar"><div class="actions"><button class="ghost" id="subir">↑ Subir</button><button class="ghost" id="bajar">↓ Bajar</button><button class="ghost" id="duplicar">Duplicar</button></div><button class="danger" id="eliminar">Eliminar producto</button></div>';
  }

  document.addEventListener('input', function (e) {
    var p = data.productos[sel]; if (!p) return;
    var f = e.target.getAttribute('data-f');
    if (f) {
      var v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      if (f === 'precio') v = v === '' ? null : Number(v);
      if (f === 'tallas') v = v.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      if (f === 'imagenes') v = v.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
      p[f] = v;
      if (f === 'nombre' && p._nuevo) p.id = slug(v) || p.id;
      save(); renderList();
      if (['ilustracion', 'tono', 'imagenes', 'nombre'].indexOf(f) > -1) { var a = document.activeElement, pos = a.selectionStart; renderEditor(); var n = document.querySelector('[data-f="' + f + '"]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) {} } }
    }
    var cn = e.target.getAttribute('data-color-n'), ch = e.target.getAttribute('data-color-h');
    if (cn != null) { p.colores[cn] = normColor(p.colores[cn]); p.colores[cn].nombre = e.target.value; save(); }
    if (ch != null) { p.colores[ch] = normColor(p.colores[ch]); p.colores[ch].hex = e.target.value; save(); }
  });
  document.addEventListener('change', function (e) { if (e.target.type === 'checkbox' || e.target.tagName === 'SELECT') e.target.dispatchEvent(new Event('input', { bubbles: true })); });
  function normColor(c) { return typeof c === 'string' ? { nombre: c, hex: '#cccccc' } : c; }

  document.addEventListener('click', function (e) {
    var it = e.target.closest('.item');
    if (it) { sel = +it.getAttribute('data-i'); render(); return; }
    var p = data.productos[sel];
    var id = e.target.id;
    if (id === 'addColor') { p.colores = p.colores || []; p.colores.push({ nombre: '', hex: '#cccccc' }); save(); renderEditor(); }
    var del = e.target.getAttribute('data-color-del');
    if (del != null) { p.colores.splice(+del, 1); save(); renderEditor(); }
    if (id === 'eliminar' && confirm('¿Eliminar «' + p.nombre + '»? (Para ocultarlo sin borrarlo, desmarca «Publicado»)')) { data.productos.splice(sel, 1); sel = Math.max(0, sel - 1); save(); render(); toast('Producto eliminado'); }
    if (id === 'duplicar') { var c = JSON.parse(JSON.stringify(p)); c.id = p.id + '-copia-' + Date.now().toString(36).slice(-3); c.nombre += ' (copia)'; data.productos.splice(sel + 1, 0, c); sel++; save(); render(); }
    if (id === 'subir' && sel > 0) { data.productos.splice(sel - 1, 0, data.productos.splice(sel, 1)[0]); sel--; save(); render(); }
    if (id === 'bajar' && sel < data.productos.length - 1) { data.productos.splice(sel + 1, 0, data.productos.splice(sel, 1)[0]); sel++; save(); render(); }
  });

  $('#filtro').addEventListener('input', renderList);
  $('#nuevo').addEventListener('click', function () {
    data.productos.unshift({ id: 'producto-' + Date.now().toString(36), _nuevo: true, nombre: '', categoria: (data.categorias[0] || {}).slug || '', descripcion: '', referencia: '', colores: [], tallas: [], precio: null, imagenes: [], ilustracion: 'camiseta', tono: '#1c1c1c', destacado: false, deportivo: false, activo: true });
    sel = 0; save(); render(); var n = document.querySelector('[data-f="nombre"]'); if (n) n.focus();
  });
  $('#descargar').addEventListener('click', function () {
    var ids = {}, dup = null, sinNombre = null;
    data.productos.forEach(function (p) { delete p._nuevo; if (ids[p.id]) dup = p.id; ids[p.id] = 1; if (!p.nombre) sinNombre = p.id; });
    if (dup) return alert('Hay dos productos con el mismo id: ' + dup);
    if (sinNombre) return alert('Hay un producto sin nombre (' + sinNombre + ').');
    var blob = new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'catalogo.json'; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    save(); toast('Archivo descargado. Reemplaza src/data/catalogo.json');
  });
  $('#importar').addEventListener('click', function () { $('#archivo').click(); });
  $('#archivo').addEventListener('change', function (e) {
    var f = e.target.files[0]; if (!f) return;
    f.text().then(function (t) { var d = JSON.parse(t); if (!d.productos) throw new Error(); data = d; sel = 0; save(); render(); toast('Catálogo cargado'); })
      .catch(function () { alert('El archivo no es un catálogo válido.'); });
  });
  load();
})();
