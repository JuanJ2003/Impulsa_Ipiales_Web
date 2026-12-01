# Arquitectura de software — Impulsa Ipiales

## 1. Propósito

Este documento describe la arquitectura técnica del monorepositorio de **Impulsa Ipiales**, sirviendo como línea base arquitectónica y técnica para el desarrollo del MVP. Define la organización en capas, la estructura real de directorios del monorepositorio (backend, frontend y base de datos), el mapa de endpoints REST, las políticas transversales de seguridad y el estado de avance verificado del proyecto.

---

## 2. Arquitectura general

Se implementa una arquitectura web cliente-servidor organizada en tres capas lógicas bajo el patrón de **monolito modular**:

1. **Capa de Presentación (Frontend):** SPA desarrollada en **Angular 19+** (TypeScript, standalone components, Signals y Tailwind CSS/CSS nativo). Consume la API REST y gestiona el enrutamiento y la reactividad de la sesión del usuario.
2. **Capa de Aplicación y Dominio (Backend):** Servidor HTTP en **Node.js + Express** organizado modularmente por dominios de negocio. Implementa autenticación nativa, validaciones, control de acceso basado en roles (RBAC) y limitación de tasa (rate limiting).
3. **Capa de Persistencia (Base de Datos):** Servidor relacional **MySQL** (`impulsa_ipiales`) con pool de conexiones administrado por `mysql2/promise`. Alberga la integridad referencial y auditoría a través de restricciones `FOREIGN KEY`, `CHECK`, `UNIQUE` e índices optimizados.

```text
Navegador Web / Cliente HTTP
       │
       ▼
┌────────────────────────────────────────────────────────┐
│  Angular SPA (client/src/app)                          │
│  - Features (auth, catalog, dashboard, moderacion)     │
│  - Core (AuthService con Signals, Guards, Interceptor) │
└───────────────────────┬────────────────────────────────┘
                        │ HTTP / JSON (REST API /api/v1)
                        ▼
┌────────────────────────────────────────────────────────┐
│  Express + Node.js (server/src)                        │
│  ├── Middlewares globales (Helmet, CORS, JSON 1MB)     │
│  ├── Middlewares de seguridad (authenticate, RBAC)     │
│  └── Módulos funcionales (Controller -> Service -> Rep)│
└───────────────────────┬────────────────────────────────┘
                        │ Consultas SQL parametrizadas (mysql2)
                        ▼
┌────────────────────────────────────────────────────────┐
│  MySQL Database (database/migrations & seeds)          │
│  - 10 tablas relacionales con integridad referencial   │
└────────────────────────────────────────────────────────┘
```

El monorepositorio no utiliza microservicios para este MVP; se estructura internamente en módulos cohesivos y desacoplados para facilitar el trabajo concurrente del equipo sin conflictos de integración.

---

## 3. Frontend Angular (`client/`)

El cliente web está configurado con componentes standalone y arquitectura modular por funcionalidades (_features_).

### 3.1. Estructura real de archivos en `client/src/app/`

```text
client/src/app/
├── app.config.ts                    # Proveedores globales: router, global error listeners, HttpClient con interceptor
├── app.routes.ts                    # Enrutador principal: rutas /, /registro, /login, /panel, /moderacion
├── app.ts                           # Componente raíz con enlace reactivo a AuthService
├── app.html                         # Navbar condicional por autenticación/rol y <router-outlet>
├── app.css                          # Estilos globales y diseño del layout de navegación
├── app.spec.ts                      # Pruebas unitarias base del componente raíz
├── core/                            # Capacidades transversales compartidas
│   ├── auth/
│   │   └── auth.service.ts          # Gestión reactiva de sesión con Signals, sessionStorage y MFA
│   ├── guards/
│   │   ├── auth.guard.ts            # Protección funcional de rutas privadas (/panel, /moderacion)
│   │   └── admin.guard.ts           # Restricción RBAC: exige rol 'administrador' para /moderacion (CP-14)
│   └── interceptors/
│       └── auth.interceptor.ts      # Inyección funcional de cabecera 'Authorization: Bearer <token>'
├── shared/                          # Componentes UI reutilizables
└── features/                        # Módulos por dominio de negocio
    ├── auth/                        # [CONSTRUIDO] Autenticación y registro
    │   ├── data-access/
    │   │   └── auth-api.service.ts  # Cliente HTTP hacia /api/v1/auth/*
    │   ├── models/
    │   │   ├── auth.model.ts        # Modelos de login, perfil, sesión y DTOs de MFA (TOTP)
    │   │   └── registro.model.ts    # Modelo y DTO para registro de emprendedor
    │   └── pages/
    │       ├── login-page/          # Componente standalone de inicio de sesión con flujo 2FA (HU-02, HU-13)
    │       │   ├── login-page.ts
    │       │   ├── login-page.html
    │       │   └── login-page.css
    │       └── registro-page/       # Componente standalone de registro de usuario (HU-01)
    │           ├── registro-page.ts
    │           ├── registro-page.html
    │           └── registro-page.css
    ├── catalog/                     # [CONSTRUIDO - HU-08, HU-09, HU-12, HU-15]
    │   ├── components/
    │   │   └── reporte-modal/                 # Componente modal standalone para radicar reportes públicos (HU-15)
    │   │       ├── reporte-modal.ts
    │   │       ├── reporte-modal.html
    │   │       └── reporte-modal.css
    │   ├── data-access/
    │   │   ├── categorias-api.service.ts      # Cliente HTTP hacia /api/v1/categorias/* (reutilizable en HU-03, HU-05 y filtros)
    │   │   ├── emprendimientos-api.service.ts # Cliente HTTP hacia /api/v1/emprendimientos (HU-08, HU-09, HU-12)
    │   │   └── reportes-api.service.ts        # Cliente HTTP hacia /api/v1/reportes (HU-15)
    │   ├── models/
    │   │   ├── categoria.model.ts             # Interfaz de datos de categorías
    │   │   ├── emprendimiento-publico.model.ts # Interfaz de datos públicos de emprendimientos (HU-08, HU-12)
    │   │   ├── emprendimiento-detalle.model.ts # Interfaz detallada del perfil comercial (HU-09)
    │   │   ├── publicacion-catalogo.model.ts  # Interfaz de productos/servicios para catálogo público (HU-09)
    │   │   └── reporte.model.ts               # Modelo, DTOs y opciones para reportar contenido (HU-15)
    │   └── pages/
    │       ├── catalogo-page/                 # Vista standalone con cuadrícula de emprendimientos publicados (HU-08)
    │       │   ├── catalogo-page.ts
    │       │   ├── catalogo-page.html
    │       │   └── catalogo-page.css
    │       ├── emprendimiento-detalle-page/   # Vista standalone de detalle de negocio y sus ofertas públicas (HU-09)
    │       │   ├── emprendimiento-detalle-page.ts
    │       │   ├── emprendimiento-detalle-page.html
    │       │   └── emprendimiento-detalle-page.css
    │       └── categorias-page/               # Vista inicial de prueba de conectividad de categorías
    │           ├── categorias-page.ts
    │           └── categorias-page.html
    ├── dashboard/                   # [CONSTRUIDO] Panel privado de usuario (/panel)
    │   ├── data-access/
    │   │   └── politicas.service.ts # Cliente HTTP hacia /api/v1/politicas/* (HU-14)
    │   └── pages/
    │       └── panel-page/          # Vista adaptativa por rol (emprendedor vs. administrador)
    │           ├── panel-page.ts
    │           ├── panel-page.html
    │           └── panel-page.css
    ├── moderacion/                  # [CONSTRUIDO] Bandeja administrativa (/moderacion - HU-16)
    │   ├── moderacion.service.ts    # Cliente HTTP para gestión de reportes, revisiones y auditoría
    │   └── pages/
    │       └── bandeja-moderacion-page/ # Vista standalone por pestañas (reportes, emprendimientos, publicaciones, historial)
    │           ├── bandeja-moderacion-page.ts
    │           ├── bandeja-moderacion-page.html
    │           └── bandeja-moderacion-page.css
    ├── emprendimientos/             # [CONSTRUIDO - HU-03] Registro del perfil comercial
    │   ├── data-access/
    │   │   └── emprendimientos.service.ts # Cliente HTTP hacia /api/v1/emprendimientos/* (HU-03, HU-04)
    │   └── models/
    │       └── emprendimiento.model.ts    # Interfaces Emprendimiento y RegistrarEmprendimientoDto
    ├── publicaciones/               # [RESERVADO] Gestión de productos y servicios (HU-05, HU-06, HU-07)
    ├── home/                        # [CONSTRUIDO - HU-19] Landing page institucional en la ruta raíz `/`
    │   └── pages/
    │       └── home-page/
    │           ├── home-page.ts         # HomePageComponent: categorías, destacados (máx. 6) y CTA según sesión
    │           ├── home-page.html
    │           └── home-page.css
    └── estadisticas/                # [CONSTRUIDO - HU-17, HU-18] Visualizaciones deduplicadas y métricas del negocio
        ├── data-access/
        │   └── estadisticas.service.ts    # Cliente HTTP hacia /api/v1/estadisticas/* (HU-17, HU-18)
        └── models/
            └── estadisticas.model.ts      # Interfaces de resumen de visitas y métricas por publicación
```

### 3.2. Comportamiento dinámico de `/panel` según el rol (`usuario.rol`)

La página protegida `/panel` (`PanelPageComponent`) adapta su flujo y contenido en tiempo de ejecución:

- **Rol `emprendedor`:**
  1. Muestra el encabezado _"Panel del Emprendedor"_.
  2. Evalúa obligatoriamente el estado de aceptación de políticas vigentes (`HU-14`). Si el usuario aún no las ha aceptado, bloquea las herramientas y presenta el modal/tarjeta de lectura y aceptación de términos.
  3. Muestra la información de cuenta, la tarjeta de seguridad 2FA/TOTP y el contenedor reservado _"Mi Emprendimiento"_ para la futura gestión de negocio (`HU-03`).
- **Rol `administrador`:**
  1. Muestra el encabezado _"Panel de Administración"_.
  2. Omite por completo la verificación de políticas de publicación (las políticas aplican a los comerciantes oferentes de productos/servicios, no a la administración).
  3. Despliega una tarjeta destacada de _"Gestión y Moderación de la Plataforma"_ que describe las facultades de supervisión y ofrece un botón de acceso directo a `/moderacion`.
- **Elementos comunes:**
  - Visualización de datos de la cuenta (nombre, correo, rol y estado activo).
  - Configuración, activación y desactivación de la verificación en dos pasos (TOTP / 2FA — `HU-13`).

---

## 4. Backend Node.js + Express (`server/`)

El servidor HTTP expone la API REST modular bajo el prefijo `/api/v1`, estructurado internamente en capas de separación de responsabilidades: **Rutas -> Controladores -> Servicios -> Repositorios**.

### 4.1. Estructura real de archivos en `server/src/`

```text
server/src/
├── app.js                           # Configuración de Express: Helmet, CORS, JSON parser (1MB), notFound y errorHandler
├── server.js                        # Punto de entrada del servidor: verificación del pool MySQL y arranque en puerto configurado
├── config/
│   └── env.js                       # Variables de entorno validadas con respaldo seguro en desarrollo (DB, JWT, MFA)
├── database/
│   └── pool.js                      # Configuración y administración del pool mysql2/promise
├── middlewares/
│   ├── authenticate.js              # Validación nativa de JWT HS256 y mfaVerificado para operaciones protegidas
│   ├── authorize-role.js            # Middleware de autorización RBAC (exige roles específicos)
│   ├── error-handler.js             # Manejador centralizado de errores sin fuga de trazas en producción
│   └── not-found.js                 # Captura semántica de rutas no coincidentes (404)
├── routes/
│   └── index.js                     # Enrutador central que integra /auth, /categorias, /politicas y /moderacion
└── modules/
    ├── auth/                        # [CONSTRUIDO - HU-01, HU-02, HU-13]
    │   ├── auth.controller.js       # Controladores HTTP de registro, login, perfil, logout y operaciones MFA
    │   ├── auth.repository.js       # Consultas SQL: creación de usuario, verificación de contraseña, intentos y secretos MFA
    │   ├── auth.routes.js           # Rutas /registro, /login, /perfil, /logout, /mfa/* con express-rate-limit
    │   ├── auth.service.js          # Lógica de autenticación, scrypt, bloqueo temporal y ciclo TOTP RFC 6238
    │   ├── jwt.util.js              # Utilidad nativa de tokens JWT HS256 con node:crypto y base64url
    │   ├── password.util.js         # Utilidad nativa de hashing scrypt con node:crypto
    │   └── totp.util.js             # Utilidad nativa TOTP (RFC 6238), Base32 y cifrado simétrico AES-256-GCM
    ├── categorias/                  # [CONSTRUIDO] Catálogo de categorías
    │   ├── categorias.controller.js # Controladores de categorías de emprendimientos y publicaciones
    │   ├── categorias.repository.js # Consultas SQL sobre categorias_emprendimientos y categorias_publicaciones
    │   ├── categorias.routes.js     # Endpoints públicos /emprendimientos y /publicaciones
    │   └── categorias.service.js    # Lógica de consulta de categorías activas
    ├── politicas/                   # [CONSTRUIDO - HU-14]
    │   ├── politicas.controller.js  # Controladores de política vigente, estado de aceptación y confirmación
    │   ├── politicas.repository.js  # Consultas SQL sobre politicas_publicacion y aceptaciones_politicas
    │   ├── politicas.routes.js      # Rutas /vigente, /estado-aceptacion (auth) y /aceptar (auth)
    │   └── politicas.service.js     # Reglas de negocio para vigencia y registro idempotente de aceptación
    ├── moderacion/                  # [CONSTRUIDO - HU-16]
    │   ├── moderacion.controller.js # Controladores para resumen, listados, ejecución de acciones y reportes
    │   ├── moderacion.repository.js # Consultas y transacciones atómicas (connection.beginTransaction()) de moderación
    │   ├── moderacion.routes.js     # Rutas protegidas con authenticate y authorizeRole('administrador')
    │   └── moderacion.service.js    # Reglas de negocio, validación de objetivos, cálculo de estados y auditoría
    ├── emprendimientos/             # [CONSTRUIDO - HU-03, HU-08] Registro de perfil (HU-03) y catálogo público (HU-08)
    │   ├── emprendimientos.controller.js  # Controladores GET /mi-perfil, POST / (privados) y GET / (público)
    │   ├── emprendimientos.repository.js  # Consultas SQL: obtenerPorUsuario, crear y listar publicados
    │   ├── emprendimientos.routes.js      # Rutas protegidas (authenticate) y ruta pública del catálogo
    │   └── emprendimientos.service.js     # Validaciones, ER_DUP_ENTRY y filtros de estado='publicado'
    ├── publicaciones/               # [RESERVADO] Próximo incremento: productos y servicios (HU-05, HU-06, HU-07)
    ├── reportes/                    # [CONSTRUIDO - HU-15] Módulo de reporte público ciudadano
    │   ├── reportes.controller.js   # Controlador HTTP POST / para radicar reportes
    │   ├── reportes.repository.js   # Inserción con estado 'pendiente' y verificación de existencia
    │   ├── reportes.routes.js       # Ruta pública con limitador de tasa estricto (5 req/15 min)
    │   └── reportes.service.js      # Validación de objetivo único (chk_reportes_un_objetivo) y motivo ENUM
    └── estadisticas/                # [CONSTRUIDO - HU-17, HU-18] Visualizaciones deduplicadas y tablero de métricas
        ├── estadisticas.controller.js # Controladores POST /visualizaciones (201/200) y GET /mi-negocio (200/404)
        ├── estadisticas.repository.js # Consultas SQL: INSERT IGNORE deduplicado y agregaciones temporales (7d/30d)
        ├── estadisticas.routes.js     # Ruta pública rate-limited (60 req/15m) y ruta privada con authenticate
        └── estadisticas.service.js    # Hashing SHA-256 (RNF-04), ventanas de 30m, validación de objetivo único e id_usuario
```

---

## 5. Base de datos (`database/`)

El esquema de la base de datos se mantiene versionado en scripts SQL reproducibles e idempotentes en el directorio `database/`:

1. `00_create_database.sql`: Creación del esquema `impulsa_ipiales` con juego de caracteres `utf8mb4` y colación `utf8mb4_unicode_ci`.
2. `migrations/001_initial_schema.sql`: Define las 10 tablas relacionales iniciales:
   - `usuarios`: cuentas, roles (`emprendedor`, `administrador`), estados (`activo`, `bloqueado`), intentos fallidos, bloqueo temporal y campos de MFA (`mfa_habilitado`, `mfa_secreto_cifrado`).
   - `categorias_emprendimientos`: categorías comerciales de negocios con indicador de activa.
   - `categorias_publicaciones`: categorías de productos y servicios.
   - `politicas_publicacion`: versiones de términos y condiciones (`borrador`, `vigente`, `retirada`).
   - `emprendimientos`: datos del negocio asociado a un usuario (`1 emprendedor = máximo 1 emprendimiento`).
   - `productos_servicios`: catálogo de ofertas (`producto` o `servicio`) con estados (`borrador`, `pendiente_revision`, `publicado`, `rechazado`, `oculto`, `retirado`).
   - `aceptaciones_politicas`: trazabilidad de qué usuario aceptó qué versión de política y en qué fecha.
   - `reportes`: reportes sobre un emprendimiento o producto (cumpliendo `chk_reportes_un_objetivo`), con motivo y resolución administrativa.
   - `acciones_moderacion`: tabla de auditoría inmutable de decisiones administrativas (cumpliendo `chk_moderacion_un_objetivo`).
   - `visualizaciones`: conteo de visitas con hash seudonimizado de sesión y ventana temporal para deduplicación.
3. `seeds.sql`: Semilla de datos de prueba ejecutable repetidamente de forma segura (`INSERT IGNORE` y `ON DUPLICATE KEY UPDATE`):
   - Categorías predefinidas para negocios y publicaciones.
   - Versión 1.0 de la Política de Publicación en estado `vigente`.
   - Cuenta de Administrador de pruebas: `admin@impulsa.local` (`Admin1234`).
   - Cuenta de Emprendedor demo: `emprendedor.demo@impulsa.local` (`Emprendedor1234`).
   - Emprendimiento de prueba en `pendiente_revision`.
   - Dos publicaciones de prueba (`pendiente_revision` y `publicado`).
   - Un reporte de prueba en estado `pendiente`.

---

## 6. Mapa de Endpoints REST activos (`/api/v1`)

Todos los endpoints responden en formato JSON y siguen códigos semánticos estándar (`200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `429 Too Many Requests`, `500 Internal Server Error`).

| Módulo         | Método  | Ruta                                     | Acceso / Rol                                | Historia      | Descripción y Códigos principales                                                                                                 |
| -------------- | ------- | ---------------------------------------- | ------------------------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **Salud**      | `GET`   | `/api/v1/health`                         | Público                                     | General       | Comprobación de disponibilidad de la API (`200`).                                                                                 |
| **Categorías** | `GET`   | `/api/v1/categorias/emprendimientos`     | Público                                     | Catálogo      | Lista las categorías activas para emprendimientos (`200`).                                                                        |
| **Categorías** | `GET`   | `/api/v1/categorias/publicaciones`       | Público                                     | Catálogo      | Lista las categorías activas para productos/servicios (`200`).                                                                    |
| **Emprendimientos** | `GET`   | `/api/v1/emprendimientos`                | Público                                     | HU-08 / HU-12 | Retorna la lista de emprendimientos en estado publicado; acepta filtros opcionales `?q=` (búsqueda por nombre) y `?categoria=` (ID de categoría) (`200`). |
| **Emprendimientos** | `GET`   | `/api/v1/emprendimientos/:id`            | Público                                     | HU-09         | Retorna los datos comerciales y de contacto de un emprendimiento publicado (`200`, `404`).                                         |
| **Emprendimientos** | `GET`   | `/api/v1/emprendimientos/:id/publicaciones` | Público                                  | HU-09 / CP-20 | Retorna los productos y servicios en estado 'publicado' del emprendimiento (`200`, `404`).                                         |
| **Auth**       | `POST`  | `/api/v1/auth/registro`                  | Público (Rate limit: 20 req/15m)            | HU-01         | Registra un nuevo emprendedor con hash `scrypt` (`201`, `400`, `409`).                                                            |
| **Auth**       | `POST`  | `/api/v1/auth/login`                     | Público (Rate limit: 10 req/15m)            | HU-02         | Autenticación con contraseña; emite JWT o solicita MFA si aplica (`200`, `401`, `429`).                                           |
| **Auth**       | `GET`   | `/api/v1/auth/perfil`                    | Autenticado (`Bearer`)                      | HU-02         | Devuelve los datos de la cuenta en sesión (`200`, `401`).                                                                         |
| **Auth**       | `POST`  | `/api/v1/auth/logout`                    | Autenticado (`Bearer`)                      | HU-02         | Cierre de sesión en backend (`200`, `401`).                                                                                       |
| **MFA**        | `POST`  | `/api/v1/auth/mfa/configurar`            | Autenticado (`Bearer`)                      | HU-13         | Genera secreto cifrado temporal, clave Base32 y código de recuperación (`200`, `401`).                                            |
| **MFA**        | `POST`  | `/api/v1/auth/mfa/activar`               | Autenticado (`Bearer`)                      | HU-13         | Confirma código de 6 dígitos y activa MFA en la cuenta (`200`, `400`, `401`).                                                     |
| **MFA**        | `POST`  | `/api/v1/auth/mfa/verificar`             | Público / Temporal (Rate limit: 15 req/15m) | HU-13         | Valida segundo factor (TOTP o recuperación) en login emitiendo token completo (`200`, `401`, `429`).                              |
| **MFA**        | `POST`  | `/api/v1/auth/mfa/desactivar`            | Autenticado (`Bearer`)                      | HU-13         | Desactiva MFA requiriendo contraseña actual y código TOTP/recuperación (`200`, `400`, `401`).                                     |
| **Políticas**  | `GET`   | `/api/v1/politicas/vigente`              | Público                                     | HU-14         | Consulta la versión de política actualmente vigente (`200`, `404`).                                                               |
| **Políticas**  | `GET`   | `/api/v1/politicas/estado-aceptacion`    | Autenticado (`Bearer`)                      | HU-14         | Indica si el usuario autenticado ya aceptó la política vigente (`200`, `401`).                                                    |
| **Políticas**  | `POST`  | `/api/v1/politicas/aceptar`              | Autenticado (`Bearer`)                      | HU-14         | Registra la aceptación idempotente de la política vigente (`200`, `400`, `401`).                                                  |
| **Moderación** | `GET`   | `/api/v1/moderacion/resumen`             | Exclusivo `administrador`                   | HU-16         | Conteo de emprendimientos pendientes, publicaciones pendientes y reportes activos (`200`, `401`, `403`).                          |
| **Moderación** | `GET`   | `/api/v1/moderacion/emprendimientos`     | Exclusivo `administrador`                   | HU-16         | Listado de emprendimientos con filtro opcional por `?estado=` (`200`, `401`, `403`).                                              |
| **Moderación** | `GET`   | `/api/v1/moderacion/publicaciones`       | Exclusivo `administrador`                   | HU-16         | Listado de productos/servicios con filtro opcional por `?estado=` (`200`, `401`, `403`).                                          |
| **Moderación** | `GET`   | `/api/v1/moderacion/reportes`            | Exclusivo `administrador`                   | HU-16         | Listado de reportes (sin revelar identidad de reportantes anónimos) por `?estado=` (`200`, `401`, `403`).                         |
| **Moderación** | `GET`   | `/api/v1/moderacion/historial`           | Exclusivo `administrador`                   | HU-16         | Historial de auditoría de las acciones registradas en `acciones_moderacion` (`200`, `401`, `403`).                                |
| **Moderación** | `POST`  | `/api/v1/moderacion/acciones`            | Exclusivo `administrador`                   | HU-16 / CP-15 | Aplica decisión transaccional (`aprobar`, `rechazar`, `ocultar`, `restablecer`, `retirar`) y audita (`201`, `400`, `401`, `403`). |
| **Moderación** | `PATCH` | `/api/v1/moderacion/reportes/:id/estado` | Exclusivo `administrador`                   | HU-16         | Modifica estado de un reporte a `en_revision`, `resuelto` o `descartado` con notas (`200`, `400`, `401`, `403`, `404`).           |
| **Reportes**   | `POST`  | `/api/v1/reportes`                       | Público (Rate limit: 5 req/15m)             | HU-15 / CP-13 | Registra un reporte anónimo o de usuario autenticado sobre un negocio o publicación con motivo y descripción (`201`, `400`, `404`, `429`). |
| **Emprendimientos** | `POST`  | `/api/v1/emprendimientos`               | Autenticado (`Bearer`) — solo `emprendedor` | HU-03         | Registra el perfil del negocio del usuario; estado inicial forzado a `pendiente_revision` (`201`, `400`, `409`).                 |
| **Emprendimientos** | `GET`   | `/api/v1/emprendimientos/mi-perfil`     | Autenticado (`Bearer`) — solo `emprendedor` | HU-03 / HU-04 | Consulta el perfil comercial del usuario autenticado cruzado con su categoría (`200`, `401`, `404`).                             |
| **Emprendimientos** | `PUT`   | `/api/v1/emprendimientos/mi-perfil`     | Autenticado (`Bearer`) — solo `emprendedor` | HU-04 / CP-20 | Actualiza el perfil comercial propio y fuerza el estado a `pendiente_revision` para re-moderación (`200`, `400`, `401`, `404`).  |
| **Publicaciones**   | `POST`  | `/api/v1/publicaciones`                 | Autenticado (`Bearer`)                      | HU-05 / CP-22 | Registra un producto o servicio asociado al emprendimiento del usuario autenticado; estado inicial forzado a `pendiente_revision` (`201`, `400`, `403`). |
| **Publicaciones**   | `GET`   | `/api/v1/publicaciones/mis-publicaciones` | Autenticado (`Bearer`)                    | HU-05 / HU-06 | Lista los productos y servicios registrados por el emprendimiento del usuario autenticado (`200`, `401`).                          |
| **Publicaciones**   | `PUT`   | `/api/v1/publicaciones/:id`               | Autenticado (`Bearer`)                    | HU-06 / CP-25 | Actualiza tipo, nombre, descripción, precio o categoría de un ítem propio; fuerza estado a `pendiente_revision` para re-moderación (`200`, `400`, `403`, `404`). |
| **Publicaciones**   | `PATCH` | `/api/v1/publicaciones/:id/retirar`      | Autenticado (`Bearer`)                    | HU-07 / CP-27 | Retira un producto o servicio propio cambiando su estado a `retirado` sin borrado físico (soft delete) (`200`, `400`, `403`, `404`). |
| **Estadísticas**    | `POST`  | `/api/v1/estadisticas/visualizaciones`   | Público (Rate limit: 60 req/15m)          | HU-17 / CP-16 | Registra una visualización deduplicada por `session_hash` SHA-256 en ventana de 30 min para negocio o publicación publicada (`201`, `200`, `400`, `404`, `429`). |
| **Estadísticas**    | `GET`   | `/api/v1/estadisticas/mi-negocio`        | Autenticado (`Bearer`)                    | HU-18 / CP-17 | Retorna KPIs del perfil (total, 7d, 30d), vistas de publicaciones y desglose por ítem aislado por `req.user.id` (`200`, `401`, `404`). |

---

## 7. Arquitectura de Seguridad y Control de Acceso

El sistema adopta el principio de defensa en profundidad implementado de manera nativa sin dependencias externas inseguras:

```text
Solicitud Entrante
       │
       ▼
[Rate Limiting (express-rate-limit)] ──► Exceso de peticiones: 429 Too Many Requests
       │
       ▼
[Helmet & CORS & Headers Sanitizados]
       │
       ▼
[Middleware authenticate.js]
  ├── Verifica firma JWT HS256 y expiración con node:crypto y timingSafeEqual
  └── Comprueba mfaVerificado === true (RNF-03). Si es false: 401 Unauthorized
       │
       ▼
[Middleware authorizeRole('administrador')]
  └── Comprueba req.user.rol === 'administrador'. Si no coincide: 403 Forbidden
       │
       ▼
[Lógica de Negocio y Transacciones en MySQL]
```

### 7.1. Almacenamiento seguro de contraseñas (`HU-01`, `RNF-01`)

- Se implementa el algoritmo **`scrypt`** nativo de `node:crypto` (`password.util.js`).
- Utiliza salt criptográfico aleatorio de 16 bytes y longitud de clave derivada de 64 bytes.
- Almacenamiento con formato estandarizado: `scrypt$<salt_hex>$<hash_hex>`.
- Comparación en tiempo constante mediante `timingSafeEqual` para neutralizar ataques de temporización (_timing attacks_).

### 7.2. Autenticación y Mitigación de Fuerza Bruta (`HU-02`, `RNF-02`)

- **Protección a nivel de red/aplicación:** Limitadores de tasa (`express-rate-limit`) dedicados por IP en `/registro` (20 req/15 min), `/login` (10 req/15 min) y `/mfa/verificar` (15 req/15 min).
- **Protección a nivel de cuenta en base de datos:** Conteo persistente en `intentos_login_fallidos`. Al quinto intento fallido consecutivo (en contraseña o en TOTP), la cuenta se bloquea automáticamente por 15 minutos (`bloqueado_hasta = DATE_ADD(NOW(), INTERVAL 15 MINUTE)`).
- **Prevención de enumeración de usuarios:** Ante correos inexistentes o contraseñas incorrectas, el backend responde con un mensaje indistinguible: `"Correo electrónico o contraseña incorrectos."`.
- **Limpieza de credenciales en cliente:** Al producirse cualquier error de credenciales en el login, el formulario se reinicia de inmediato para evitar reenvíos accidentales o exposición en pantalla.

### 7.3. Tokens de Sesión y MFA Requerido (`HU-02`, `HU-13`, `RNF-03`)

- Tokens JWT HS256 generados exclusivamente con `node:crypto` (`createHmac`) y codificación `base64url`.
- Reclamaciones estándar incluidas: `sub` (id de usuario), `rol`, `mfaVerificado` (booleano), `iat` y `exp` (por defecto 8 horas / 28800 s).
- Cuando una cuenta tiene `mfa_habilitado = 1`, el inicio de sesión exitoso con contraseña emite un token provisional con `mfaVerificado: false`.
- El middleware `authenticate.js` comprueba estrictamente que `payload.mfaVerificado === true`. Todo token provisional es rechazado con `401 Unauthorized` al intentar acceder a rutas privadas (`CP-10`).
- Solo al completar la verificación del segundo factor en `/mfa/verificar` se emite el token final con `mfaVerificado: true`.

### 7.4. Cifrado simétrico de secretos TOTP y protección contra reproducción (`HU-13`, `RNF-04`)

- Implementación de TOTP conforme a **RFC 6238** (HMAC-SHA1, ventana de 30 segundos, códigos de 6 dígitos) y Base32 conforme a **RFC 4648**.
- **Cifrado en reposo:** Ningún secreto TOTP se almacena en claro. Se utiliza cifrado simétrico autenticado **`AES-256-GCM`** con clave de 32 bytes derivada por SHA-256 a partir de `MFA_ENCRYPTION_KEY`, vector de inicialización (IV) aleatorio de 12 bytes y etiqueta de autenticación (`authTag`) de 16 bytes. El criptograma se almacena en la columna `mfa_secreto_cifrado VARCHAR(512)`.
- **Mitigación de ataques de reproducción (_replay attacks_):** El sistema almacena la última ventana temporal consumida (`ultimaVentanaUsada`) dentro del payload cifrado, rechazando códigos idénticos reutilizados dentro de la misma ventana de 30 segundos (`CP-11`).
- **Código de recuperación de emergencia:** En la configuración de MFA se expone un código alfanumérico único para contingencias, cuyo hash SHA-256 se almacena cifrado junto con el secreto.

### 7.5. Puerta de enlace de Políticas de Publicación (`HU-14`, `RF-08`)

- Para los usuarios con rol `emprendedor`, el frontend valida su estado de aceptación mediante `GET /api/v1/politicas/estado-aceptacion`.
- Si el emprendedor no ha aceptado la versión `1.0` vigente, se bloquea la vista de gestión comercial del panel hasta que el usuario confirme la lectura y aceptación mediante `POST /api/v1/politicas/aceptar`.
- La base de datos garantiza la idempotencia mediante la clave compuesta `uq_aceptacion_usuario_politica (id_usuario, id_politica)` en `aceptaciones_politicas`.

### 7.6. Autorización Basada en Roles (RBAC) y Auditoría (`HU-16`, `RNF-02`, `RNF-10`)

- En el backend, el middleware `authorizeRole('administrador')` rechaza con `403 Forbidden` a cualquier usuario con rol `emprendedor` o sin rol autorizado que intente invocar los endpoints de `/api/v1/moderacion/*` (`CP-14`).
- En el frontend, el guard funcional `adminGuard` intercepta la navegación a `/moderacion`, redirigiendo a los visitantes no autenticados a `/login` y a los emprendedores a `/panel`.
- Todas las decisiones de moderación (`aprobar`, `rechazar`, `ocultar`, `restablecer`, `retirar`) se ejecutan dentro de **transacciones ACID en MySQL (`connection.beginTransaction()`)**, garantizando que el cambio de estado del recurso, el registro de auditoría en `acciones_moderacion` y la resolución de reportes vinculados se persistan o fallen de manera atómica (`CP-15`).

---

## 8. Flujo de publicación y moderación

```text
Emprendedor                         Administrador / Moderador
     │                                           │
     ├─ 1. Registra cuenta (HU-01)               │
     ├─ 2. Inicia sesión (HU-02)                 │
     ├─ 3. Activa 2FA opcional (HU-13)           │
     ├─ 4. Acepta política vigente (HU-14)       │
     │                                           │
     ├─ 5. Registra negocio y producto           │
     │     (Estado: 'pendiente_revision')        │
     │                    │                      │
     │                    ▼                      │
     │     [Catálogo público excluye contenido]  │
     │                    │                      │
     │                    └─────────────────────►├─ 6. Revisa en /moderacion (HU-16)
     │                                           ├─ 7. Aprueba o Rechaza con detalle
     │                    ┌──────────────────────┴─ 8. Auditoría en acciones_moderacion
     │                    ▼
     ├─ 9. Si es aprobado: Estado 'publicado'
     │     (Aparece en catálogo público)
     │
Visitante Anónimo
     │
     └─ 10. Reporta contenido irregular (HU-15)──► Reaparece en bandeja de moderación
```

---

## 9. Estado actual conocido y matriz de avance

A la fecha, las siguientes capacidades se encuentran completamente implementadas, integradas y verificadas tanto a nivel de pruebas manuales como de compilación y base de datos:

| Componente / Historia        | Alcance implementado                                                                                                                                                                                                                                                    | Estado técnico                                    |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| **Base de Datos**            | Esquema de 10 tablas (`001_initial_schema.sql`) y semillas de datos (`seeds.sql`) con categorías, política vigente 1.0, administrador de prueba, emprendedor demo, negocio, publicaciones y reporte.                                                                    | **Completado y Verificado**                       |
| **HU-01 (Registro)**         | Formulario reactivo en Angular, endpoint `POST /api/v1/auth/registro`, validación de correo único, limitador de tasa y hashing nativo `scrypt`.                                                                                                                         | **Completado y Verificado** (CP-01, CP-02, CP-03) |
| **HU-02 (Inicio de sesión)** | Formulario reactivo, rate limiting, mitigación de fuerza bruta, bloqueo de cuenta tras 5 fallos durante 15 minutos, emisión de JWT HS256 nativo y cierre de sesión.                                                                                                     | **Completado y Verificado** (CP-04, CP-05, CP-06) |
| **HU-13 (TOTP / 2FA)**       | Cifrado simétrico `AES-256-GCM`, TOTP RFC 6238, Base32 RFC 4648, prevención de ataques de reproducción, código de recuperación de emergencia, activación guiada en panel y segundo factor en login.                                                                     | **Completado y Verificado** (CP-10, CP-11)        |
| **HU-14 (Políticas)**        | Semilla SQL de política 1.0, endpoints de consulta y aceptación idempotente, servicio Angular `PoliticasService` y control de acceso que bloquea la gestión del emprendedor hasta aceptar los términos.                                                                 | **Completado y Verificado** (CP-12)               |
| **HU-16 (Moderación)**       | Módulo completo de moderación backend protegido con `authenticate` y `authorizeRole('administrador')`, transacciones atómicas con registro en `acciones_moderacion`, resolución de reportes, `adminGuard` y bandeja administrativa standalone en Angular `/moderacion`. | **Completado y Verificado** (CP-14, CP-15)        |
| **HU-03 (Registro emprendimiento)** | Módulo `emprendimientos/` backend con repositorio (LEFT JOIN categoría), servicio con detección `ER_DUP_ENTRY → 409`, controladores `GET /mi-perfil` y `POST /`, rutas protegidas con `authenticate`. Frontend: `EmprendimientosService`, modelo `Emprendimiento`, formulario reactivo con categorías dinámicas vía `CategoriasApiService` y tarjeta de solo lectura en `PanelPageComponent`. Estado forzado a `pendiente_revision`. | **Completado y Verificado** (CP-19)                |
| **HU-04 (Edición Emprendimiento)**  | Endpoint `PUT /api/v1/emprendimientos/mi-perfil` protegido con `authenticate`, modificación exclusiva del titular (`req.user.id`), forzado de estado `pendiente_revision` para re-moderación, modo edición y formulario reactivo en `/panel`. | **Completado y Verificado** (CP-21) |
| **HU-05 (Crear publicaciones)** | Módulo `publicaciones/` backend con `authenticate`, validación de tipo (`producto`/`servicio`), precio no negativo, vinculación con `id_emprendimiento` propio (`403` si no existe), estado forzado `pendiente_revision`, servicio Angular `PublicacionesService` y formulario reactivo en `/panel`. | **Completado y Verificado** (CP-22, CP-23) |
| **HU-06 (Editar publicaciones)** | Endpoint `PUT /api/v1/publicaciones/:id` con verificación estricta de propiedad mediante `JOIN` con `emprendimientos` por `id_usuario` (`RNF-02`), restablecimiento de estado a `pendiente_revision`, modo edición reactivo con prellenado de datos y formato visual de precio en `/panel`. | **Completado y Verificado** (CP-25, CP-26) |
| **HU-07 (Retirar publicaciones)** | Endpoint `PATCH /api/v1/publicaciones/:id/retirar` con verificación de pertenencia (`RNF-02`) y retiro lógico (`UPDATE ... SET estado = 'retirado'`) conservando integridad referencial e historial de auditoría. Botón "Retirar" con confirmación interactiva en `/panel` y exclusión de acciones sobre ítems retirados. | **Completado y Verificado** (CP-27, CP-28) |
| **HU-08 (Consultar emprendimientos)** | Endpoint público `GET /api/v1/emprendimientos` con filtro estricto por `estado = 'publicado'`, componentes y modelos en Angular (`EmprendimientosApiService`, `CatalogoPageComponent`), cuadrícula responsive de tarjetas, estados de carga y mensaje amigable de vacío. | **Completado y Verificado** (CP-20)        |
| **HU-09 (Catálogo de emprendimiento)** | Endpoints públicos `GET /api/v1/emprendimientos/:id` y `GET /api/v1/emprendimientos/:id/publicaciones`, validación 404 para negocios inexistentes o no publicados, filtro `estado = 'publicado'`, servicio Angular `EmprendimientosApiService`, modelos `EmprendimientoDetalle` y `PublicacionCatalogo`, vista standalone `EmprendimientoDetallePageComponent` con ruta `/catalogo/:id`, encabezado de datos comerciales con enlaces de contacto directo (WhatsApp, redes, email, teléfono) y cuadrícula de productos y servicios. | **Completado y Verificado** (CP-20) |
| **HU-12 (Buscar emprendimientos)** | Endpoint público `GET /api/v1/emprendimientos?q=&categoria=` con parametrización estricta y filtro permanente `estado = 'publicado'`, extensión de `EmprendimientosApiService.getEmprendimientos()`, integración de `CategoriasApiService.getCategoriasEmprendimientos()`, barra reactiva de búsqueda con debounce de 300ms, selector de categorías activas, botón de restablecimiento y mensaje adaptativo ante búsquedas sin resultados. | **Completado y Verificado** (CP-21, CP-22) |
| **HU-15 (Reportar contenido)** | Módulo de reportes backend con endpoint público `POST /api/v1/reportes`, rate limiting estricto (5 req/15 min), validación de objetivo exclusivo ('chk_reportes_un_objetivo') y catálogo ENUM de motivos. Componente modal standalone `ReporteModalComponent` en Angular integrado en el encabezado del negocio y tarjetas de ofertas en `/catalogo/:id`. | **Completado y Verificado** (CP-13) |
| **HU-17 (Visualizaciones)**    | Módulo `estadisticas/` backend con endpoint público `POST /api/v1/estadisticas/visualizaciones` (rate limit 60 req/15 min), validación de objetivo exclusivo (`id_emprendimiento` XOR `id_producto`), anonimización por `session_hash` SHA-256 (`RNF-04`), truncamiento a bloques de 30 min (`ventana_inicio`) e inserción idempotente vía `INSERT IGNORE`. Integrado en `EmprendimientoDetallePageComponent` (`/catalogo/:id`) al cargar perfil e interactuar con ítems. | **Completado y Verificado** (CP-16) |
| **HU-18 (Estadísticas)**       | Endpoint privado `GET /api/v1/estadisticas/mi-negocio` protegido con `authenticate` y aislado estrictamente por `req.user.id` (`RNF-02`). Agregaciones SQL de visitas (total, 7 y 30 días), publicaciones activas y tabla por producto/servicio. Integrado en `PanelPageComponent` (`/panel`) con tarjetas KPI, actualización manual y tabla de desempeño. | **Completado y Verificado** (CP-17) |
| **HU-19 (Landing page institucional)** | `HomePageComponent` standalone en la ruta raíz `/` con hero y CTA dinámico según `AuthService.usuario()` (_Registra tu Emprendimiento_ → `/registro` o _Ir a mi Panel_ → `/panel`), categorías activas con enlace a `/catalogo?categoria=<id>` (preselección en `CatalogoPageComponent` vía `ActivatedRoute`), hasta 6 emprendimientos publicados destacados con estados de carga, error y vacío, sección de 3 pasos para compradores y emprendedores, banner de cierre y footer institucional. | **Completado y Verificado** (CP-29) |
| **Vista `/panel`**           | Componente adaptativo que muestra gestión comercial, estadísticas (`HU-18`) y políticas para el emprendedor, y supervisión con enlace directo a moderación sin políticas para el administrador.                                                                                                 | **Completado y Verificado**                       |

### Próximos incrementos planificados:
- Sin historias de usuario pendientes dentro del alcance actual del MVP.

---

## 10. Despliegue en producción (Railway)

El monorepositorio está preparado para desplegarse como un **servicio unificado** en Railway (Node.js + Express sirviendo la API REST `/api/v1`, los archivos estáticos `/uploads` y el bundle compilado de Angular) conectado a un servicio **MySQL** administrado por Railway.

### 10.1. Configuración de compilación y arranque (`Dockerfile` y `railway.json`)

- **Contenedor multi-stage (`Dockerfile`):** Railway construye la imagen mediante `"builder": "DOCKERFILE"` apuntando a `Dockerfile`, basado en la imagen oficial **`node:24-slim`** (Node.js 24, compatible con Angular 22):
  1. **Etapa `client-builder`:** copia `client/package*.json`, ejecuta `npm ci`, copia `client/` y ejecuta `npm run build` en configuración `production` (`fileReplacements` en `client/angular.json` sustituye `environment.ts` por `environment.production.ts` con `apiUrl: '/api/v1'`), generando el bundle en `/app/client/dist/client/browser`.
  2. **Etapa `production`:** establece `WORKDIR /app/server` y `ENV NODE_ENV=production`, instala dependencias productivas (`npm ci --omit=dev`), copia `server/` y copia `/app/client/dist` desde `client-builder` hacia `/app/client/dist`.
  3. **Arranque y puerto:** expone el puerto `3001` y ejecuta `CMD ["node", "src/server.js"]` dentro de `/app/server`; `server/src/server.js` verifica la conexión a MySQL (`SELECT 1`) y escucha en `0.0.0.0:${PORT}` (usando `PORT` inyectado por Railway o `3001` por defecto).
- **Proxy y estáticos (`server/src/app.js`):**
  - `app.set('trust proxy', 1)` habilita la lectura correcta de IP detrás del proxy inverso de Railway para `express-rate-limit`.
  - `helmet` incluye directivas CSP compatibles con estilos/scripts inline de Angular (`beasties`), Google Fonts y vistas previas `blob:`/`data:`.
  - En `NODE_ENV=production`, Express resuelve `../../client/dist/client/browser` desde `/app/server/src` (`/app/client/dist/client/browser`), sirve la SPA y aplica un fallback a `index.html` únicamente para peticiones `GET`/`HEAD` fuera de `/api/*`, `/assets/*` y `/uploads/*`, conservando el manejador `notFound` JSON para rutas inexistentes de la API.
- **Healthcheck:** `GET /api/v1/health` (configurado en `railway.json`).

### 10.2. Variables de entorno en Railway

| Variable | Requerida | Descripción |
| --- | --- | --- |
| `NODE_ENV` | Sí | Debe establecerse en `production`. |
| `HOST` | No | Por defecto `0.0.0.0`. |
| `PORT` | Automática | Inyectada por Railway (respaldo `3001` en desarrollo). |
| `CLIENT_ORIGIN` | Recomendada | Uno o más orígenes separados por coma (ej. `https://tu-app.up.railway.app`). `env.js` también agrega automáticamente `https://${RAILWAY_PUBLIC_DOMAIN}` si Railway la expone. |
| `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD`, `MYSQLDATABASE` | Sí (o `MYSQL_URL` / `DB_*`) | Variables estándar inyectadas al vincular el plugin MySQL de Railway en el servicio de la app (`${{MySQL.MYSQLHOST}}`, etc.). |
| `JWT_SECRET` | Sí | Secreto aleatorio de al menos 32 caracteres (en producción se rechazan valores por defecto o inseguros). |
| `JWT_EXPIRES_IN_SECONDS` | No | Vigencia del token JWT en segundos (por defecto `28800`). |
| `MFA_ENCRYPTION_KEY` | Sí | Secreto aleatorio independiente de al menos 32 caracteres para cifrar secretos TOTP con AES-256-GCM. |
| `MFA_ISSUER` | No | Nombre mostrado en apps autenticadoras (por defecto `Impulsa Ipiales`). |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Opcional | Configuración SMTP para envío real de correos de recuperación de contraseña. |

### 10.3. Inicialización de base de datos y almacenamiento de imágenes

1. Los scripts en `database/migrations/` (`001_initial_schema.sql`, `002_tokens_recuperacion.sql`, `003_producto_imagenes.sql`) y `database/seeds.sql` omiten la sentencia fija `USE impulsa_ipiales;` para ejecutarse sobre la base provista por Railway (`railway` o `MYSQLDATABASE`).
2. Ejecuta los scripts en orden usando `MYSQL_PUBLIC_URL` / `MYSQL_URL` o los parámetros de conexión del servicio MySQL de Railway:
   - `database/migrations/001_initial_schema.sql`
   - `database/migrations/002_tokens_recuperacion.sql`
   - `database/migrations/003_producto_imagenes.sql`
   - `database/seeds.sql` (cargar categorías y política vigente `1.0`; en producción real, desactivar o actualizar las cuentas demo `.local`).
3. **Persistencia de `/uploads`:** el almacenamiento local de imágenes (`server/uploads/`) es efímero entre redespliegues en contenedores estándar; para conservar fotografías cargadas por emprendedores en Railway, monta un **Volume** en `/app/server/uploads`.
