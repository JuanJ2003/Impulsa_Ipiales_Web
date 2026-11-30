# Impulsa Ipiales

Plataforma web publicitaria estilo vitrina digital y marketplace local para fortalecer la visibilidad de emprendimientos, productos y servicios del municipio de Ipiales, Nariño.

> **Alcance comercial:** Impulsa Ipiales conecta visitantes con comercios locales verificados mediante trato directo (WhatsApp, teléfono, correo y redes sociales), **sin pasarela de pagos en línea ni comisiones por venta**. Incluye una **Lista de Consulta por WhatsApp** gestionada en el navegador para cotizar varios productos agrupados por emprendimiento.

---

## Arquitectura y Stack Tecnológico

| Capa | Tecnología | Detalles clave |
| --- | --- | --- |
| **Frontend** | Angular 22 (`Standalone Components` + `Signals`) | Diseño global *Ciudad de las Nubes Verdes* (`#064E3B`, `#047857`, `#D97706`), tipografía `Plus Jakarta Sans` / `Inter`, iconos `@lucide/angular`, `ReactiveFormsModule`. |
| **Backend** | Node.js + Express 5 (API REST `/api/v1`) | Arquitectura modular por dominio (`routes → controller → service → repository`), subida de imágenes con `multer` (`/uploads`), `helmet`, `cors`, `express-rate-limit`. |
| **Base de datos** | MySQL 8.0+ (`mysql2/promise`) | Esquema relacional en `database/migrations/`, integridad con `CHECK` y `FOREIGN KEY`, semillas iniciales en `database/seeds.sql`. |
| **Seguridad** | `scrypt` + JWT + TOTP 2FA + Tokens SHA-256 | Cifrado de contraseñas con `scrypt`, sesiones JWT, segundo factor TOTP cifrado con AES-256-GCM (`HU-13`) y recuperación de contraseña con tokens de un solo uso (vigencia 20 min) o 2FA activo. |

---

## Mapa de Rutas Principales

### Rutas Públicas (Visitantes)
- `/` — Landing page institucional (*Hero*, categorías interactivas, productos recientes, emprendimientos destacados y sección *Cómo funciona*, `HU-19`).
- `/catalogo` — Catálogo público con pestañas **Productos y Servicios** / **Emprendimientos**, filtros laterales (texto, categoría, tipo, rango COP) y ordenamiento (`HU-08`, `HU-12`).
- `/catalogo/producto/:id` — Ficha individual de producto/servicio con galería de miniaturas, ficha técnica, consulta directa por WhatsApp, agregado a la Lista de Consulta, visualizaciones deduplicadas (`HU-17`) y reporte ciudadano (`HU-15`).
- `/catalogo/:id` — Storefront público del emprendimiento con contacto directo, catálogo interno, analítica (`HU-17`) y reporte (`HU-15`).
- `/login` — Inicio de sesión split-screen con soporte para paso 2 de verificación 2FA (`HU-02`, `HU-13`).
- `/registro` — Registro de nuevas cuentas de emprendedor (`HU-01`).
- `/recuperar-password` — Solicitud de enlace temporal por correo o restablecimiento inmediato mediante 2FA activo.
- `/restablecer-password?token=...` — Definición de nueva contraseña con indicador visual de fortaleza.

### Rutas de Emprendedor (Requieren sesión JWT)
- `/panel` — Dashboard con sidebar lateral:
  - **Políticas de Publicación** (puerta bloqueante hasta aceptar términos vigentes, `HU-14`).
  - **Resumen general** con progreso del perfil comercial.
  - **Mi Emprendimiento** (registro, edición y carga de imagen, `HU-03`, `HU-04`).
  - **Mi Catálogo** (crear, editar, gestionar galería de hasta 4 fotografías con portada y retirar publicaciones con soft delete, `HU-05`, `HU-06`, `HU-07`).
  - **Estadísticas** (métricas de visualizaciones deduplicadas del perfil y por oferta, `HU-18`).
  - **Seguridad y Cuenta** (activación y desactivación de 2FA TOTP, `HU-13`).

### Rutas de Administrador (Requieren sesión JWT + rol `administrador`)
- `/panel` (sección **Bandeja de Moderación**, también accesible vía redirección desde `/moderacion`):
  - **Reportes:** acciones sobre el contenido (*Ocultar preventivamente*, *Retirar definitivamente*, *Restablecer al catálogo*) y gestión del ticket (*Marcar en revisión*, *Resolver reporte*, *Descartar reporte*).
  - **Emprendimientos y Publicaciones:** acciones contextuales según estado (`pendiente_revision`, `publicado`, `oculto`, `rechazado`, `retirado`).
  - **Historial de auditoría:** registro inmutable de decisiones administrativas (`HU-16`).

---

## Estructura de Carpetas

```text
IMPULSA_IPIALES/
├── client/                                 # Aplicación Angular 22
│   └── src/app/
│       ├── core/                           # AuthService, guards (auth, admin), authInterceptor
│       ├── shared/                         # ImagenNegocioComponent, utilidades FormData / URLs
│       └── features/
│           ├── home/                       # Landing page institucional (HU-19)
│           ├── catalog/                    # Catálogo, detalle negocio, detalle producto, reporte-modal,
│           │                               # ConsultaWhatsappService y ConsultaWhatsappDrawerComponent
│           ├── auth/                       # Login, Registro, Recuperar y Restablecer contraseña
│           ├── dashboard/                  # Panel unificado con sidebar (emprendedor y admin)
│           ├── emprendimientos/            # Servicio y modelos del perfil comercial
│           ├── publicaciones/              # Servicio y modelos de productos/servicios
│           ├── estadisticas/               # Servicio de visualizaciones y métricas (HU-17, HU-18)
│           └── moderacion/                 # Bandeja de Moderación embebida (HU-16)
├── server/                                 # API REST Node.js + Express 5
│   ├── src/
│   │   ├── config/                         # Variables de entorno (env.js)
│   │   ├── database/                       # Pool MySQL (pool.js)
│   │   ├── middlewares/                    # authenticate, authorize-role, upload-imagen, error-handler
│   │   ├── routes/                         # Enrutador raíz /api/v1
│   │   └── modules/                        # auth, categorias, politicas, emprendimientos,
│   │                                       # publicaciones, reportes, moderacion, estadisticas
│   ├── uploads/                            # Almacenamiento multimedia organizado por negocio y producto
│   │   └── emp_<id>-<slug>/
│   │       ├── negocio/                    # Fotografía del emprendimiento
│   │       └── publicaciones/
│   │           └── prod_<id>-<slug>/       # Galería de hasta 4 imágenes por publicación
│   ├── .env.example                        # Plantilla de variables de entorno
│   └── package.json
├── database/
│   ├── 00_create_database.sql
│   ├── migrations/
│   │   ├── 001_initial_schema.sql
│   │   ├── 002_tokens_recuperacion.sql
│   │   └── 003_producto_imagenes.sql
│   └── seeds.sql
├── docs/                                   # Arquitectura, requisitos, HU, modelo de datos y pruebas
├── CHANGELOG.md                            # Historial de versiones (2.0.0-ui, 2.1.0, 2.2.0)
└── README.md
```

---

## Gestión Multimedia y Galería (`producto_imagenes`)

- **Entidad `producto_imagenes` (`database/migrations/003_producto_imagenes.sql`):** Almacena hasta **4 imágenes ordenadas** (`id_imagen`, `id_producto`, `url_imagen`, `orden`, `fecha_creacion`) vinculadas por `FOREIGN KEY` con `ON DELETE CASCADE` a `productos_servicios`. La primera imagen (`orden = 1`) se sincroniza siempre con `productos_servicios.imagen_url` como portada para mantener compatibilidad en Home, Catálogo y Moderación.
- **Flujo de carga y limpieza:** `server/src/middlewares/upload-imagen.js` valida MIME (`image/jpeg`, `image/png`, `image/webp`), firma binaria (*magic bytes*) y peso máximo (3 MB por archivo). Los archivos se almacenan en `server/uploads/emp_<id>-<slug>/negocio/` o `server/uploads/emp_<id>-<slug>/publicaciones/prod_<id>-<slug>/` (creados recursivamente) y se sirven estáticamente desde `/uploads` (conservando compatibilidad con archivos previos en la raíz). Al editar una publicación con `imagenes_conservadas`, el backend elimina del disco los archivos antiguos que dejan de estar referenciados.

---

## Variables de Entorno (`server/.env`)

Copia `server/.env.example` como `server/.env` (nunca versiones `.env`):

```dotenv
NODE_ENV=development
PORT=3001
CLIENT_ORIGIN=http://localhost:4200

DB_HOST=localhost
DB_PORT=3306
DB_USER=impulsa_app
DB_PASSWORD=TU_CLAVE_LOCAL
DB_NAME=impulsa_ipiales

# Autenticación JWT y 2FA (HU-02, HU-13)
JWT_SECRET=clave_secreta_de_al_menos_32_caracteres
JWT_EXPIRES_IN_SECONDS=28800
MFA_ENCRYPTION_KEY=clave_aes_de_al_menos_32_caracteres
MFA_ISSUER=Impulsa Ipiales

# Correo SMTP opcional para recuperación de contraseña
# Si se omiten en desarrollo (NODE_ENV !== 'production'), el backend imprime el enlace
# en consola y devuelve `devResetUrl` para pruebas locales inmediatas.
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM="Impulsa Ipiales <no-reply@impulsaipiales.local>"
```

---

## Guía Rápida de Instalación, Ejecución y Pruebas

### 1. Base de datos (MySQL 8.0.16+)
Ejecuta los scripts en orden desde MySQL Workbench o CLI:
1. `database/00_create_database.sql`
2. `database/migrations/001_initial_schema.sql`
3. `database/migrations/002_tokens_recuperacion.sql` *(el backend también ejecuta `CREATE TABLE IF NOT EXISTS tokens_recuperacion` de forma segura si el usuario de BD cuenta con permisos)*
4. `database/migrations/003_producto_imagenes.sql` *(el backend también asegura `CREATE TABLE IF NOT EXISTS producto_imagenes` automáticamente)*
5. `database/seeds.sql`

### 2. Backend (`server/`)
```bash
cd server
npm ci
npm run dev
```
- Chequeo de salud: `GET http://localhost:3001/api/v1/health`

### 3. Frontend (`client/`)
```bash
cd client
npm ci
npm start
```
- Aplicación local: `http://localhost:4200`

### 4. Compilación y verificación rápida
```bash
# Validar TypeScript y build de producción Angular
cd client
npx tsc --noEmit
npm run build

# Validar carga de la API Express
cd ../server
node -e "require('./src/app'); console.log('API OK')"
```

---

## Documentación Complementaria

- [Registro de cambios (CHANGELOG)](CHANGELOG.md)
- [Arquitectura](docs/arquitectura.md)
- [Requisitos funcionales y no funcionales](docs/requisitos.md)
- [Historias de usuario](docs/historias-usuario.md)
- [Modelo de datos](docs/modelo-datos.md)
- [Plan de pruebas](docs/pruebas.md)
- [Guía de colaboración](docs/guia-desarrollo.md)
