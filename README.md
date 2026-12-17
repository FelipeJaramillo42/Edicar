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
└── netlify.toml              ← configuración de publicación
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

- **En Netlify (recomendado):** funciona sin configuración. Los mensajes llegan a *Netlify → Forms*; active ahí las notificaciones por correo hacia el correo empresarial.
- **En otro hosting:** cree un formulario en Formspree, Getform o similar y configure:
  ```json
  "formulario": { "proveedor": "endpoint", "endpoint": "https://formspree.io/f/xxxxxx" }
  ```

Incluye validación, protección anti-spam (honeypot) y casilla obligatoria de autorización de tratamiento de datos (Ley 1581 de 2012).

## 6. Publicar y conectar el dominio edicarsas.com

> El dominio **ya pertenece a la empresa**: no se compra ni se transfiere. Solo se agregan registros DNS en el proveedor donde está registrado hoy (GoDaddy, Hostinger, etc.). La propiedad del dominio no cambia.

### Opción recomendada: Netlify (plan gratuito suficiente)

1. Suba este proyecto a un repositorio en GitHub (privado).
2. En [app.netlify.com](https://app.netlify.com) → *Add new site* → *Import an existing project* → elija el repositorio. Netlify lee `netlify.toml` (build `npm run build`, carpeta `dist`).
3. *Domain management* → *Add a domain* → `www.edicarsas.com` (agregue también `edicarsas.com`). Elija **«Set up Netlify DNS» → NO**, use **DNS externo**.
4. En el panel DNS del proveedor actual del dominio, cree/edite:

   | Tipo | Nombre / Host | Valor | TTL |
   |---|---|---|---|
   | `CNAME` | `www` | `<su-sitio>.netlify.app` | 3600 |
   | `A` | `@` | `75.2.60.5` | 3600 |

   *(Verifique el valor del registro A que Netlify indique en su panel; elimine registros A/AAAA/CNAME anteriores para `@` y `www` que apunten al sitio viejo. **No toque** los registros `MX`, `TXT` (SPF/DKIM) ni otros de correo.)*
5. Espere la propagación (minutos hasta 48 h). Netlify emite el certificado **HTTPS** automáticamente.
6. En Netlify el dominio principal es `edicarsas.com`; `www.edicarsas.com` redirige a él (lo maneja Netlify, no `netlify.toml`). Si se cambia el principal, actualice `sitio.dominio` en `site.config.json`.

Cada vez que se suba un cambio al repositorio (por ejemplo, un `catalogo.json` nuevo), Netlify reconstruye y publica el sitio solo.

**Alternativa sin GitHub:** ejecute `npm run build` y arrastre la carpeta `dist/` a *Netlify → Deploys* (Netlify Drop).

### Otras opciones
- **Vercel / Cloudflare Pages:** comando de build `npm run build`, carpeta de salida `dist`; DNS equivalente (`CNAME www` hacia el host que indique el proveedor). El formulario requiere configurar un `endpoint` (sección 5).
- **Hosting tradicional (cPanel):** ejecute `npm run build` y suba el contenido de `dist/` a `public_html`. Configure el formulario con `endpoint`.

### Después de publicar
- Registre el sitio en [Google Search Console](https://search.google.com/search-console) (verificación por registro DNS `TXT`) y envíe `https://edicarsas.com/sitemap.xml`.
- Cree o actualice el Perfil de Empresa en Google con el enlace al sitio.

## 7. SEO incluido

- Título, descripción y URL canónica por página, Open Graph y Twitter Cards con imagen de marca.
- Encabezados jerárquicos y textos orientados a: prendas de vestir, camisetas lisas, camisetas básicas, camisetas oversize, conjuntos, ropa deportiva, sudaderas y comercialización de prendas de vestir.
- Datos estructurados schema.org (Organization, WebSite, BreadcrumbList, ItemList) generados con la información real configurada.
- `sitemap.xml` y `robots.txt` automáticos; catálogo renderizado en HTML (indexable sin JavaScript).

## 8. Rendimiento y accesibilidad

- Sin librerías externas; fuentes alojadas localmente y precargadas; imágenes diferidas (`loading="lazy"`).
- CSS/JS versionados para caché de larga duración (`netlify.toml`).
- Diseño responsive, navegación por teclado, textos alternativos, contraste alto y respeto por «reducir movimiento».

## Seguridad

- `netlify.toml` define HSTS, `nosniff`, `X-Frame-Options`, `Referrer-Policy` y `Permissions-Policy`.
- El build genera `dist/_headers` con la **Content-Security-Policy** (scripts solo desde este dominio; los scripts en línea se permiten porque la insignia de Netlify los necesita). Si activa Google Analytics o un `formulario.endpoint`, sus dominios se agregan solos.
- No agregue scripts de terceros (chats, píxeles) sin añadir su dominio a la CSP en `scripts/build.js`.
- `/admin/` no guarda nada en el servidor: solo descarga un `catalogo.json` que luego se sube a GitHub.
