# Changelog — Impulsa Ipiales

Todos los cambios relevantes del proyecto **Impulsa Ipiales** se documentan en este archivo siguiendo un formato estructurado por versiones.

---

## [2.2.0] — 2026-11-27

### Agregado
- **Galería multi-imagen por publicación (hasta 4 fotos):**
  - Migración [database/migrations/003_producto_imagenes.sql](database/migrations/003_producto_imagenes.sql) y creación automática idempotente de la tabla `producto_imagenes` (`id_imagen`, `id_producto`, `url_imagen`, `orden`, `fecha_creacion`, `FK ON DELETE CASCADE`), sincronizando siempre la portada (`orden = 1`) con `productos_servicios.imagen_url` para mantener compatibilidad retroactiva total.
  - Endpoints `POST /api/v1/publicaciones` y `PUT /api/v1/publicaciones/:id` actualizados con `multer` multi-archivo (`imagenes`, hasta 4 archivos; compatible con el campo legado `imagen`), soporte para conservar/eliminar imágenes existentes (`imagenes_conservadas`) y respuesta enriquecida con `imagenes[]` tanto en `GET /api/v1/publicaciones/:id` como en `GET /api/v1/publicaciones/mis-publicaciones`.
  - Selector de galería en `/panel` (*Mi Catálogo*) con grilla de 1 a 4 vistas previas, badge **"Portada"** en la primera imagen, eliminación individual antes de guardar y contador *"X / 4 imágenes"*.
- **Almacenamiento jerárquico en servidor (`server/uploads/`):**
  - Helper `slugifySegment(texto)` y organización automática en `server/uploads/emp_<id>-<slug>/negocio/` para emprendimientos y `server/uploads/emp_<id>-<slug>/publicaciones/prod_<id>-<slug>/` para publicaciones, con creación recursiva de directorios, limpieza automática de archivos huérfanos al actualizar o eliminar, y soporte retroactivo para imágenes existentes en la raíz `/uploads/`.

### Mejorado
- **Visor e-commerce responsivo y encuadre sin recortes:**
  - Miniaturas verticales en `/catalogo/producto/:id` mostrando todas las imágenes de la galería del producto (1 a 4) seguidas de la miniatura del negocio.
  - Encuadre completo con `object-fit: contain` y `padding` limpio en `ImagenNegocioComponent` (por defecto para productos y servicios, conservando `object-fit: cover` en fachadas de emprendimientos), visor principal (`padding: 1rem`, fondo `#FFFFFF`), miniaturas (`padding: 0.25rem`, `#F8FAFC`) y tarjetas de producto en Home y Catálogo (`height: 200px`, zoom sutil `scale(1.03)` al pasar el cursor).

---

## [2.1.0] — 2026-11-26

### Agregado
- **Recuperación y restablecimiento de contraseña (Seguridad de acceso):**
  - Migración [database/migrations/002_tokens_recuperacion.sql](database/migrations/002_tokens_recuperacion.sql) y creación idempotente automática de la tabla `tokens_recuperacion` (`token_hash` SHA-256, `expira_en`, `usado`, `id_usuario`).
  - Endpoint `POST /api/v1/auth/recuperar-password` con limitación de tasa, vigencia de 20 minutos, respuesta genérica contra enumeración de correos, envío opcional por SMTP (`SMTP_HOST` / `SMTP_USER` / `SMTP_PASS`) mediante [server/src/modules/auth/mailer.util.js](server/src/modules/auth/mailer.util.js) y `devResetUrl` + salida en consola en entornos no productivos sin SMTP.
  - Endpoint `POST /api/v1/auth/restablecer-password` compatible con dos modalidades: enlace temporal por token de un solo uso (`{ token, nuevaPassword }`) o restablecimiento inmediato con **2FA TOTP activo** (`{ correo, codigo2fa, nuevaPassword }`), aplicando política de contraseña segura (mínimo 8 caracteres, mayúscula, minúscula y número) y cifrado `scrypt`.
  - Vistas split-screen `/recuperar-password` (`RecuperarPasswordPageComponent`) y `/restablecer-password` (`RestablecerPasswordPageComponent`) con pestañas *Enlace por correo* / *Tengo 2FA activo*, indicador visual de fortaleza de contraseña y acceso directo desde **"¿Olvidaste tu contraseña?"** en `/login`.
- **Ficha individual de producto/servicio (`/catalogo/producto/:id`):**
  - Endpoint público `GET /api/v1/publicaciones/:id` en [server/src/modules/publicaciones/](server/src/modules/publicaciones/) con detalle comercial del producto/servicio, datos de contacto/WhatsApp de su emprendimiento y hasta 4 publicaciones relacionadas del mismo negocio.
  - Vista e-commerce en 2 columnas (`ProductoDetallePageComponent`) con galería lateral de miniaturas (producto + negocio), breadcrumb, tarjetas técnicas (*Tipo de oferta* y *Ubicación y cobertura*), precio COP, pills de confianza, seguimiento silencioso de visualizaciones (`HU-17`), reporte ciudadano (`HU-15`) y bloque *"Más de este emprendimiento"*.
- **Lista de Consulta por WhatsApp (`ConsultaWhatsappService` + `ConsultaWhatsappDrawerComponent`):**
  - Gestión 100 % en frontend con Angular `Signals` y persistencia en `localStorage` (sin modificar el esquema comercial ni introducir pasarelas de pago).
  - Agrupación automática de ítems por emprendimiento (`itemsAgrupadosPorNegocio`), ajuste de cantidades, botón flotante global en vistas públicas y enlaces `https://wa.me/...` prellenados por cada negocio.
- **Documentación técnica consolidada:** Creación de `CHANGELOG.md` y actualización integral de `README.md`.

### Mejorado
- **Bandeja de Moderación administrativa (`HU-16`):**
  - Reorganización en dos bloques claros en la pestaña **Reportes**: *Acción sobre el contenido reportado* (**Ocultar preventivamente**, **Retirar definitivamente**, **Restablecer al catálogo**) y *Estado del ticket de reporte* (**Marcar en revisión**, **Resolver reporte**, **Descartar reporte**).
  - Acciones estrictamente contextuales por estado en **Emprendimientos** y **Publicaciones** (`pendiente_revision`, `publicado`, `oculto`, `rechazado`, `retirado`).
  - Contador sincronizado de reportes pendientes en el sidebar de `/panel` y separación de estados de carga por pestaña.
- **Navegación de tarjetas en catálogo y home:** Las tarjetas de producto en `/`, `/catalogo` y `/catalogo/:id` enlazan a `/catalogo/producto/:id` manteniendo acceso secundario al perfil del emprendimiento.

### Corregido
- **Envío real de reportes ciudadanos (`HU-15` / `HU-16`):** Vinculación explícita de `[formGroup]="reporteForm"` en `ReporteModalComponent` (y `[formGroup]="formBusqueda"` en el buscador global de `app.html`) para evitar envíos HTML nativos que impedían disparar `POST /api/v1/reportes`.
- Elevación de `z-index` del modal de reportes (`1200`) y reinicio automático del formulario al cerrar el modal.

---

## [2.0.0-ui] — 2026-11-15

### Agregado
- **Sistema de Diseño Global (*Ciudad de las Nubes Verdes*):**
  - Tokens CSS globales en [client/src/styles.css](client/src/styles.css) con identidad verde bosque (`#064E3B`), verde esmeralda (`#047857`) y acento ámbar (`#D97706` / `#F59E0B`).
  - Tipografía institucional `Plus Jakarta Sans` (títulos) e `Inter` (cuerpo) cargada desde [client/src/index.html](client/src/index.html).
  - Reemplazo total de emojis por iconografía vectorial con `@lucide/angular` y carga/visualización de fotografías reales con `multer` (`/uploads`) y `ImagenNegocioComponent`.
- **Autenticación Split-Screen (`/login` y `/registro`):**
  - Diseño de doble columna con panel visual verde bosque, preservando el flujo completo de verificación en dos pasos (**2FA / TOTP**, `HU-13`).
- **Dashboard unificado con Sidebar lateral (`/panel`):**
  - Navegación por pestañas diferenciada por rol (`emprendedor` vs `administrador`), barra de progreso del perfil comercial, gestión de emprendimiento y catálogo (`HU-03`–`HU-07`), políticas de publicación (`HU-14`), tablero de estadísticas (`HU-18`), configuración 2FA (`HU-13`) y **Bandeja de Moderación embebida** para administradores (`HU-16`).
- **Experiencia pública estilo Marketplace (`/`, `/catalogo`, `/catalogo/:id`):**
  - Barra de navegación global con buscador, franja institucional y footer de 4 columnas.
  - Landing page institucional (`HU-19`) con vitrina de productos recientes y emprendimientos destacados.
  - Catálogo exploratorio (`GET /api/v1/publicaciones` y `GET /api/v1/emprendimientos`) con pestañas *Productos y Servicios* / *Emprendimientos*, filtros laterales (búsqueda, categoría, tipo, rango COP) y ordenamiento.
  - Storefront público de emprendimiento con botón directo de WhatsApp y analítica deduplicada (`HU-17`).
