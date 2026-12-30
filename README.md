# Sitio web · PRENDAS DE VESTIR EDICAR S.A.S.

Sitio corporativo y catálogo de **www.edicarsas.com**.
*Tu estilo comienza con lo esencial.*

Sitio estático, rápido y sin dependencias externas: HTML + CSS + JavaScript generados por un pequeño script en Node.js. No requiere base de datos ni servidor propio.

---

## 1. Estructura

```
edicar-web/
├── site.config.json          ← DATOS DE LA EMPRESA (WhatsApp, correo, redes, NIT…)
├── src/
│   ├── data/catalogo.json    ← CATÁLOGO (categorías y productos)
│   ├── pages/                ← páginas (inicio, nosotros, catálogo, deportiva, contacto, legales…)
│   ├── partials/             ← cabecera, pie, CTA, ficha de producto
│   ├── layouts/base.html     ← estructura HTML común (SEO, metadatos, scripts)
│   ├── assets/
│   │   ├── css/styles.css    ← identidad visual
│   │   ├── js/main.js        ← menú, animaciones, buscador, filtros, formulario
│   │   ├── js/prendas-svg.js ← ilustraciones de prendas (respaldo sin foto)
│   │   ├── fonts/            ← tipografías alojadas localmente
│   │   └── img/              ← logo, imagen para redes, fotos de productos y ambientación
│   └── static/               ← favicon, manifest y editor /admin/
├── scripts/build.js          ← genera la carpeta dist/
├── scripts/serve.js          ← vista previa local
└── .node-version            ← versión de Node para el build en Cloudflare
```

Páginas generadas: `/`, `/nosotros/`, `/catalogo/`, `/coleccion-deportiva/`, `/contacto/`, `/politica-de-privacidad/`, `/tratamiento-de-datos/`, `/gracias/`, `404`, y el editor `/admin/` (no indexado).

## 2. Trabajar en local

Requisito: [Node.js](https://nodejs.org) 18 o superior.

```bash
npm run dev
```

Abre http://localhost:4321. Para solo generar el sitio: `npm run build` (resultado en `dist/`).

## 3. Datos oficiales de la empresa (completar antes de publicar)

Edite **`site.config.json`**. Los campos vacíos se ocultan automáticamente del sitio:

| Campo | Ejemplo | Dónde se usa |
|---|---|---|
| `empresa.nit` | `900.000.000-0` | Pie de página y políticas legales |
| `contacto.whatsapp` | `573001234567` (sin +, ni espacios) | Botones «Consultar», botón flotante, contacto |
| `contacto.correo` | `ventas@edicarsas.com` | Contacto, pie, políticas |
| `contacto.correoDatosPersonales` | `datos@edicarsas.com` | Política de tratamiento de datos (si es distinto) |
| `contacto.telefono`, `direccion`, `ciudad`, `departamento`, `horario` | — | Contacto, pie, políticas, datos estructurados |
| `redes.instagram`, `facebook`, `tiktok`, `linkedin`, `youtube` | URL completa | Íconos de redes |
| `imagenes.hero`, `nosotros`, `deportiva` | `/assets/img/ambiente/portada.webp` | Fotos de ambientación |
| `analitica.googleAnalyticsId` | `G-XXXXXXXXXX` | Opcional |

> Mientras no haya número de WhatsApp, los botones «Consultar» llevan al formulario de contacto con el producto ya escrito en el mensaje.
> Mientras no haya NIT/correo, las políticas legales muestran «[Por definir]»: **complételos antes de publicar** y haga revisar los textos legales por un asesor.

Al ejecutar `npm run build` el script muestra avisos de los datos que faltan.

## 4. Administrar el catálogo

El catálogo vive en **`src/data/catalogo.json`**. Hay dos formas de editarlo:

**A. Editor visual** — abra `/admin/` (en local o en el sitio publicado):
1. Agregue, edite, duplique, ordene, oculte o elimine productos.
2. Pulse **Descargar catalogo.json**.
3. Reemplace `src/data/catalogo.json` con el archivo descargado y publique (paso 6).

**B. Directamente en el archivo JSON.** Cada producto:

```json
{
  "id": "camiseta-oversize",               // único, sin espacios (va en la URL)
  "nombre": "Camiseta oversize",
  "categoria": "camisetas-basicas",        // slug de una categoría
  "descripcion": "…",
  "referencia": "PL-001",                   // vacío = no se muestra
  "colores": [{ "nombre": "Negro", "hex": "#111111" }],
  "tallas": ["S", "M", "L", "XL"],
  "precio": null,                           // número (ej. 45000) o null = «Precio a consultar»
  "imagenes": ["/assets/img/productos/camiseta-oversize-algodon-peruano.webp"],
  "enfoque": "50% 70%",                     // parte visible de la foto en la tarjeta
  "ilustracion": "camiseta",                    // respaldo si no hay imagen
  "tono": "#1c1c1c",
  "destacado": true,                        // aparece en el inicio
  "deportivo": false,                       // aparece en Colección deportiva
  "activo": true                            // false = oculto
}
```

Los filtros por **color** y **talla** aparecen automáticamente en cuanto los productos tengan esos datos; el orden por precio aparece cuando haya precios.

> Los productos actuales se cargaron a partir de las fotos oficiales (nombre, material, gramaje, tallas y referencia solo cuando aparecían en la imagen). Complete colores, tallas, referencias y precios cuando estén confirmados. Las categorías sin productos se ocultan solas.

### Fotografías
- **Productos:** `src/assets/img/productos/` — WebP o JPG, vertical 4:5 (p. ej. 1200 × 1500 px), fondo neutro, < 250 KB.
- **Ambientación** (portada, Nosotros, deportiva): `src/assets/img/ambiente/` — 1600–2000 px de ancho, < 350 KB.
- Use fotos propias o con licencia comercial. Herramientas gratuitas para optimizar: [Squoosh](https://squoosh.app).

Mientras no haya fotos, el sitio muestra ilustraciones vectoriales de cada tipo de prenda con la estética de la marca.

## 5. Formulario de contacto

`formulario.proveedor` en `site.config.json`:

- **`whatsapp`** (actual): el formulario arma un mensaje con los datos y abre WhatsApp con él listo para enviar. No necesita servidor.
- **`endpoint`**: envía los datos a un servicio como [Formspree](https://formspree.io); ponga su URL en `formulario.endpoint` (la política de seguridad la permite sola).
- **`netlify`**: solo si el sitio vuelve a Netlify (usa Netlify Forms).

## 6. Publicar (GitHub Pages) y dominio edicarsas.com

El sitio se publica con GitHub Pages desde la rama **`gh-pages`**, que contiene la carpeta `dist/` ya compilada (*Settings → Pages → Deploy from a branch → gh-pages / root*). Para actualizarla: `npm run build` y subir el contenido de `dist/` a esa rama. El workflow `.github/workflows/pages.yml` queda como alternativa manual. El DNS se sigue manejando en **GoDaddy**:

| Tipo | Nombre | Valor |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | felipejaramillo42.github.io |

No toque los registros de correo (MX, TXT, autodiscover, enterprise*, smtp2go). El build crea `dist/CNAME` con el dominio de `sitio.dominio`. En *Settings → Pages* active **Enforce HTTPS** cuando GitHub emita el certificado.

GitHub Pages no admite cabeceras propias: la política de seguridad (CSP) se agrega como `<meta>` en cada página. `dist/_headers` sirve si algún día se publica en Cloudflare o Netlify.

## 7. SEO incluido

- Título, descripción y URL canónica por página, Open Graph y Twitter Cards con imagen de marca.
- Encabezados jerárquicos y textos orientados a: prendas de vestir, camisetas lisas, camisetas básicas, camisetas oversize, conjuntos, ropa deportiva, sudaderas y comercialización de prendas de vestir.
- Datos estructurados schema.org (Organization, WebSite, BreadcrumbList, ItemList) generados con la información real configurada.
- `sitemap.xml` y `robots.txt` automáticos; catálogo renderizado en HTML (indexable sin JavaScript).

## 8. Rendimiento y accesibilidad

- Sin librerías externas; fuentes alojadas localmente y precargadas; imágenes diferidas (`loading="lazy"`).
- CSS/JS versionados para caché de larga duración (`dist/_headers`).
- Diseño responsive, navegación por teclado, textos alternativos, contraste alto y respeto por «reducir movimiento».

## Seguridad

- El build genera `dist/_headers` con HSTS, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` y la **Content-Security-Policy** (scripts solo de este dominio; los scripts en línea se permiten por hash calculado en cada build). Si activa Google Analytics o un `formulario.endpoint`, sus dominios se agregan solos.
- No agregue scripts de terceros (chats, píxeles) sin añadir su dominio a la CSP en `scripts/build.js`.
- `/admin/` no guarda nada en el servidor: solo descarga un `catalogo.json` que luego se sube a GitHub.
