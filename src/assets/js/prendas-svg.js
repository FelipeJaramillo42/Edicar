/*!
 * Edicar · Ilustraciones vectoriales de prendas (flat-lay minimalista).
 * Se usan como imagen de respaldo cuando un producto aún no tiene fotografía.
 * Uso: EdicarPrendas.svg('camiseta', '#1c1c1c', 'Texto alternativo')
 */
(function (global) {
  'use strict';

  function lum(hex) {
    var h = (hex || '#888').replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }
  function shade(hex, amt) {
    var h = (hex || '#888').replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16);
    var f = function (c) { return Math.max(0, Math.min(255, Math.round(c + amt * 255))); };
    var r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  // ---- Piezas reutilizables ----
  var BODY = 'L304 170 L308 410 Q200 420 92 410 L96 170';
  var TEE = 'M150 70 C170 96 230 96 250 70 L320 92 L368 170 L318 196 ' + BODY + ' L82 196 L32 170 L80 92 Z';
  var TEE_V = 'M150 70 L200 124 L250 70 L320 92 L368 170 L318 196 ' + BODY + ' L82 196 L32 170 L80 92 Z';
  var LONG = 'M150 70 C170 96 230 96 250 70 L320 92 L372 318 L330 330 L304 190 L308 410 Q200 420 92 410 L96 190 L70 330 L28 318 L80 92 Z';
  var TANK = 'M140 52 L170 52 C176 116 224 116 230 52 L260 52 C262 112 288 150 308 172 L308 410 Q200 420 92 410 L92 172 C112 150 138 112 140 52 Z';
  var JOGGER = 'M120 78 L280 78 L300 380 L290 442 L226 442 L218 380 L200 196 L182 380 L174 442 L110 442 L100 380 Z';
  var STRAIGHT = 'M120 78 L280 78 L304 446 L222 446 L200 196 L178 446 L96 446 Z';
  var SHORTS = 'M120 118 L280 118 L312 332 L214 342 L200 258 L186 342 L88 332 Z';

  function defs(id, tone) {
    return '<defs>' +
      '<linearGradient id="g' + id + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#fff" stop-opacity=".16"/>' +
      '<stop offset=".55" stop-color="#fff" stop-opacity="0"/>' +
      '<stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>' +
      '<filter id="s' + id + '" x="-20%" y="-20%" width="140%" height="150%">' +
      '<feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#000" flood-opacity=".16"/></filter>' +
      '</defs>';
  }

  function piece(d, id, tone) {
    return '<path d="' + d + '" fill="' + tone + '"/>' +
      '<path d="' + d + '" fill="url(#g' + id + ')"/>';
  }

  var BUILDERS = {
    camiseta: function (c) {
      return '<g filter="url(#s' + c.id + ')">' + piece(TEE, c.id, c.tone) + '</g>' +
        '<path d="M150 70 Q200 82 250 70" fill="none" stroke="' + c.dark + '" stroke-width="10" stroke-linecap="round"/>' +
        '<path d="M152 72 C170 98 230 98 248 72" fill="none" stroke="' + c.line + '" stroke-width="7"/>' +
        '<path d="M86 104 L100 176 M314 104 L300 176" stroke="' + c.line + '" stroke-width="2"/>' +
        '<path d="M44 160 L90 184 M356 160 L310 184" stroke="' + c.line + '" stroke-width="2" stroke-dasharray="4 5"/>' +
        '<path d="M96 396 Q200 406 304 396" fill="none" stroke="' + c.line + '" stroke-width="2" stroke-dasharray="4 5"/>' +
        '<path d="M150 230 Q170 300 158 370 M248 250 Q236 300 252 350" fill="none" stroke="' + c.line + '" stroke-width="1.5" opacity=".7"/>';
    },
    'camiseta-v': function (c) {
      return '<g filter="url(#s' + c.id + ')">' + piece(TEE_V, c.id, c.tone) + '</g>' +
        '<path d="M150 70 Q200 82 250 70" fill="none" stroke="' + c.dark + '" stroke-width="10" stroke-linecap="round"/>' +
        '<path d="M153 73 L200 128 L247 73" fill="none" stroke="' + c.line + '" stroke-width="7" stroke-linejoin="round"/>' +
        '<path d="M86 104 L100 176 M314 104 L300 176" stroke="' + c.line + '" stroke-width="2"/>' +
        '<path d="M96 396 Q200 406 304 396" fill="none" stroke="' + c.line + '" stroke-width="2" stroke-dasharray="4 5"/>' +
        '<path d="M150 230 Q170 300 158 370" fill="none" stroke="' + c.line + '" stroke-width="1.5" opacity=".7"/>';
    },
    polo: function (c) {
      return BUILDERS.camiseta(c) + polo(c);
    },
    'polo-ml': function (c) {
      return BUILDERS['manga-larga'](c) + polo(c);
    },
    'manga-larga': function (c) {
      return '<g filter="url(#s' + c.id + ')">' + piece(LONG, c.id, c.tone) + '</g>' +
        '<path d="M150 70 Q200 82 250 70" fill="none" stroke="' + c.dark + '" stroke-width="10" stroke-linecap="round"/>' +
        '<path d="M152 72 C170 98 230 98 248 72" fill="none" stroke="' + c.line + '" stroke-width="7"/>' +
        '<path d="M88 104 L98 196 M312 104 L302 196" stroke="' + c.line + '" stroke-width="2"/>' +
        '<path d="M32 300 L72 312 M368 300 L328 312" stroke="' + c.line + '" stroke-width="2" stroke-dasharray="4 5"/>' +
        '<path d="M96 396 Q200 406 304 396" fill="none" stroke="' + c.line + '" stroke-width="2" stroke-dasharray="4 5"/>' +
        '<path d="M60 200 Q70 250 62 290 M340 200 Q330 250 338 290" fill="none" stroke="' + c.line + '" stroke-width="1.5" opacity=".7"/>';
    },
    deportiva: function (c) {
      var sl = 'M150 70 L80 92 L32 170 L82 196 L104 176 Z';
      var sr = 'M250 70 L320 92 L368 170 L318 196 L296 176 Z';
      return '<g filter="url(#s' + c.id + ')">' + piece(TEE, c.id, c.tone) + '</g>' +
        '<path d="' + sl + '" fill="' + c.accent + '"/><path d="' + sr + '" fill="' + c.accent + '"/>' +
        '<path d="M150 70 Q200 82 250 70" fill="none" stroke="' + c.dark + '" stroke-width="10" stroke-linecap="round"/>' +
        '<path d="M152 72 C170 98 230 98 248 72" fill="none" stroke="' + c.accent + '" stroke-width="7"/>' +
        '<path d="M150 70 L104 176 M250 70 L296 176" stroke="' + c.line + '" stroke-width="2" stroke-dasharray="4 5"/>' +
        '<path d="M108 230 L108 400 M292 230 L292 400" stroke="' + c.accent + '" stroke-width="5" opacity=".9"/>' +
        '<path d="M96 396 Q200 406 304 396" fill="none" stroke="' + c.line + '" stroke-width="2" stroke-dasharray="4 5"/>';
    },
    esqueleto: function (c) {
      return '<g filter="url(#s' + c.id + ')">' + piece(TANK, c.id, c.tone) + '</g>' +
        '<path d="M172 54 C178 120 222 120 228 54" fill="none" stroke="' + c.line + '" stroke-width="6"/>' +
        '<path d="M140 54 C138 112 112 150 94 170 M260 54 C262 112 288 150 306 170" fill="none" stroke="' + c.line + '" stroke-width="5"/>' +
        '<path d="M96 396 Q200 406 304 396" fill="none" stroke="' + c.line + '" stroke-width="2" stroke-dasharray="4 5"/>' +
        '<path d="M160 220 Q178 300 166 370" fill="none" stroke="' + c.line + '" stroke-width="1.5" opacity=".7"/>';
    },
    jogger: function (c) {
      return '<g filter="url(#s' + c.id + ')">' + piece(JOGGER, c.id, c.tone) +
        '<rect x="116" y="50" width="168" height="32" rx="6" fill="' + c.dark + '"/></g>' +
        '<path d="M124 58 H276 M124 66 H276 M124 74 H276" stroke="' + c.line + '" stroke-width="1.2"/>' +
        '<path d="M192 82 Q186 120 178 136 M208 82 Q214 120 222 136" fill="none" stroke="' + c.accent + '" stroke-width="3" stroke-linecap="round"/>' +
        '<rect x="110" y="418" width="64" height="24" rx="4" fill="' + c.dark + '"/><rect x="226" y="418" width="64" height="24" rx="4" fill="' + c.dark + '"/>' +
        '<path d="M128 96 Q138 140 116 160 M272 96 Q262 140 284 160" fill="none" stroke="' + c.line + '" stroke-width="2"/>' +
        '<path d="M200 196 L200 84" stroke="' + c.line + '" stroke-width="1.5" opacity=".6"/>' +
        '<path d="M140 220 Q150 300 142 380 M258 220 Q250 300 258 380" fill="none" stroke="' + c.line + '" stroke-width="1.5" opacity=".7"/>';
    },
    sudadera: function (c) {
      return '<g filter="url(#s' + c.id + ')">' + piece(STRAIGHT, c.id, c.tone) +
        '<rect x="116" y="50" width="168" height="32" rx="6" fill="' + c.dark + '"/></g>' +
        '<path d="M124 58 H276 M124 66 H276 M124 74 H276" stroke="' + c.line + '" stroke-width="1.2"/>' +
        '<path d="M192 82 Q186 120 178 136 M208 82 Q214 120 222 136" fill="none" stroke="' + c.accent + '" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M128 96 Q138 140 116 160 M272 96 Q262 140 284 160" fill="none" stroke="' + c.line + '" stroke-width="2"/>' +
        '<path d="M100 430 H178 M222 430 H300" stroke="' + c.line + '" stroke-width="2" stroke-dasharray="4 5"/>' +
        '<path d="M114 120 L104 440 M286 120 L296 440" stroke="' + c.accent + '" stroke-width="4" opacity=".85"/>';
    },
    pantaloneta: function (c) {
      return '<g filter="url(#s' + c.id + ')">' + piece(SHORTS, c.id, c.tone) +
        '<rect x="116" y="92" width="168" height="30" rx="6" fill="' + c.dark + '"/></g>' +
        '<path d="M124 100 H276 M124 108 H276 M124 116 H276" stroke="' + c.line + '" stroke-width="1.2"/>' +
        '<path d="M192 122 Q186 156 178 170 M208 122 Q214 156 222 170" fill="none" stroke="' + c.accent + '" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M92 318 L184 328 M216 328 L308 318" stroke="' + c.line + '" stroke-width="2" stroke-dasharray="4 5"/>' +
        '<path d="M118 130 L94 326 M282 130 L306 326" stroke="' + c.accent + '" stroke-width="4" opacity=".85"/>';
    },
    buzo: function (c) {
      return '<path d="M136 86 C124 0 276 0 264 86 Z" fill="' + c.dark + '"/>' +
        '<g filter="url(#s' + c.id + ')">' + piece(LONG, c.id, c.tone) + '</g>' +
        '<path d="M150 72 C150 20 250 20 250 72 C236 118 164 118 150 72 Z" fill="' + c.tone + '"/>' +
        '<path d="M150 72 C150 20 250 20 250 72 C236 118 164 118 150 72 Z" fill="url(#g' + c.id + ')"/>' +
        '<path d="M162 76 C176 108 224 108 238 76 C230 44 170 44 162 76 Z" fill="' + c.dark + '"/>' +
        '<path d="M188 104 L184 170 M212 104 L216 170" stroke="' + c.accent + '" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M140 290 L260 290 L284 362 L116 362 Z" fill="none" stroke="' + c.line + '" stroke-width="2.5"/>' +
        '<rect x="92" y="384" width="216" height="30" rx="6" fill="' + c.dark + '" opacity=".55"/>' +
        '<path d="M30 302 L72 314 M370 302 L328 314" stroke="' + c.line + '" stroke-width="2" stroke-dasharray="4 5"/>' +
        '<path d="M88 110 L98 196 M312 110 L302 196" stroke="' + c.line + '" stroke-width="2"/>';
    },
    chaqueta: function (c) {
      return '<g filter="url(#s' + c.id + ')">' + piece(LONG, c.id, c.tone) + '</g>' +
        '<path d="M150 70 L150 44 Q200 34 250 44 L250 70 C230 92 170 92 150 70 Z" fill="' + c.dark + '"/>' +
        '<path d="M200 44 L200 414" stroke="' + c.dark + '" stroke-width="7"/>' +
        '<path d="M200 44 L200 414" stroke="' + c.accent + '" stroke-width="2" stroke-dasharray="2 3"/>' +
        '<rect x="194" y="78" width="12" height="20" rx="3" fill="' + c.accent + '"/>' +
        '<path d="M130 290 L152 352 M270 290 L248 352" stroke="' + c.line + '" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M80 92 L28 318 M320 92 L372 318" stroke="' + c.accent + '" stroke-width="5" opacity=".9"/>' +
        '<rect x="92" y="384" width="216" height="30" rx="6" fill="' + c.dark + '" opacity=".55"/>' +
        '<path d="M30 302 L72 314 M370 302 L328 314" stroke="' + c.line + '" stroke-width="2" stroke-dasharray="4 5"/>';
    },
    conjunto: function (c) {
      return '<g transform="translate(-6 30) scale(.62)">' + BUILDERS.chaqueta(c) + '</g>' +
        '<g transform="translate(176 150) scale(.66)">' + BUILDERS.jogger(c) + '</g>';
    },
    'conjunto-corto': function (c) {
      return '<g transform="translate(-6 40) scale(.62)">' + BUILDERS.deportiva(c) + '</g>' +
        '<g transform="translate(170 170) scale(.64)">' + BUILDERS.pantaloneta(c) + '</g>';
    }
  };

  function polo(c) {
    return '<path d="M150 70 L168 120 L200 98 Z M250 70 L232 120 L200 98 Z" fill="' + c.tone + '" stroke="' + c.line + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<rect x="191" y="98" width="18" height="74" rx="2" fill="' + c.tone + '" stroke="' + c.line + '" stroke-width="2"/>' +
      '<circle cx="200" cy="116" r="3.5" fill="' + c.accent + '"/><circle cx="200" cy="136" r="3.5" fill="' + c.accent + '"/><circle cx="200" cy="156" r="3.5" fill="' + c.accent + '"/>';
  }

  var seq = 0;
  function svg(tipo, tono, alt) {
    var b = BUILDERS[tipo] || BUILDERS.camiseta;
    var tone = tono || '#1c1c1c';
    var dark = lum(tone) < 0.45;
    var c = {
      id: 'p' + (++seq) + Math.random().toString(36).slice(2, 6),
      tone: tone,
      dark: shade(tone, dark ? -0.06 : -0.12),
      line: dark ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.14)',
      accent: dark ? '#d9cdb8' : '#1c1c1c'
    };
    var label = alt ? ' role="img" aria-label="' + String(alt).replace(/"/g, '&quot;') + '"' : ' aria-hidden="true"';
    return '<svg viewBox="0 0 400 480" xmlns="http://www.w3.org/2000/svg"' + label + ' preserveAspectRatio="xMidYMid meet">' +
      defs(c.id, tone) + b(c) + '</svg>';
  }

  global.EdicarPrendas = { svg: svg, tipos: Object.keys(BUILDERS) };
})(typeof window !== 'undefined' ? window : globalThis);
