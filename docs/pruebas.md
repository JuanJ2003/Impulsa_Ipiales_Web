# Plan inicial de pruebas — Impulsa Ipiales

## 1. Objetivo

Verificar que el MVP funciona de punta a punta y que los controles de acceso, moderación y visualizaciones cumplen los requisitos previstos. Las pruebas no deben limitarse a comprobar que las páginas cargan.

## 2. Tipos de prueba

- **Unitarias:** validaciones y reglas de negocio de servicios.
- **Integración:** endpoints de Express conectados a MySQL.
- **Autorización/seguridad:** intentar acceder o modificar recursos sin permisos.
- **Interfaz:** formularios, estados de carga, errores y navegación en Angular.
- **Aceptación/usabilidad:** tareas observadas con emprendedores y visitantes del público objetivo, cuando se consiga su participación.

## 3. Casos de prueba iniciales

| ID | Escenario | Resultado esperado | Relación |
|---|---|---|---|
| CP-01 | Registro con datos válidos | La cuenta se crea y el hash se guarda. | HU-01 |
| CP-02 | Registro con correo ya utilizado | Se rechaza sin crear otra cuenta. | HU-01 |
| CP-03 | Registro con campos obligatorios vacíos | Se informa la validación y no se persiste el registro. | HU-01 |
| CP-04 | Inicio de sesión con credenciales válidas | Se inicia el flujo de autenticación correspondiente (`200 OK`, emisión de token y datos de usuario). | HU-02 |
| CP-05 | Inicio de sesión con contraseña incorrecta | Se deniega el acceso con mensaje genérico (`401 Unauthorized`) e incrementa `intentos_login_fallidos`. | HU-02 |
| CP-06 | Acceso a endpoint protegido sin autenticación | Se responde `401 Unauthorized` (`message: 'No autorizado. Inicie sesión para continuar.'`). | HU-02/RNF-02 |
| CP-07 | Emprendedor intenta actualizar negocio ajeno | Se deniega la operación (`403` o respuesta equivalente sin fuga de datos). | HU-04/RNF-02 |
| CP-08 | Creación de publicación propia | Se persiste con propietario y estado inicial correcto. | HU-05 |
| CP-09 | Publicación pendiente consultada desde catálogo | No se devuelve en la lista pública. | HU-05/HU-09 |
| CP-10 | Inicio de sesión con MFA requerido, pero sin segundo factor | No se habilitan operaciones de gestión (`401 Unauthorized` al intentar acceder a rutas privadas). | HU-13/RNF-03 |
| CP-11 | Código TOTP inválido, vencido o repetido | La verificación se rechaza (`401 Unauthorized`) y se incrementan `intentos_login_fallidos`. | HU-13 |
| CP-12 | Gestión/Publicación sin aceptar política vigente | Se bloquea el acceso a las funciones de gestión del panel hasta que el usuario acepte la política vigente. | HU-14 |
| CP-13 | Visitante reporta contenido | Se registra reporte con objetivo y motivo válidos. | HU-15 |
| CP-14 | Visitante o emprendedor intenta consultar bandeja de moderación | Se deniega el acceso (`401 Unauthorized` a visitante y `403 Forbidden` a rol emprendedor; redirección en cliente). | HU-16 |
| CP-15 | Administrador aprueba u oculta una publicación | La acción se ejecuta en transacción, cambia el estado del contenido y queda auditada en `acciones_moderacion`. | HU-16 |
| CP-16 | Se visita un perfil público | Se registra la vista según la regla de deduplicación definida. | HU-17 |
| CP-17 | Un emprendedor consulta estadísticas | Solo se muestran datos de su propio negocio/publicaciones. | HU-18 |
| CP-18 | El endpoint público recibe un parámetro malformado | Se responde con error controlado; no se filtra información interna. | RNF-01/RNF-08 |
| CP-19 | Usuario autenticado (emprendedor con política aceptada) crea su perfil de emprendimiento | El registro se persiste en la base de datos con `estado = 'pendiente_revision'`. El frontend muestra la tarjeta de solo lectura con el estado «En revisión». Un segundo intento de registro para el mismo usuario devuelve `409 Conflict`. | HU-03/RF-06/RNF-02/RNF-06 |
| CP-20 | Consulta del catálogo de un emprendimiento | Al solicitar el catálogo de un emprendimiento, solo se expongan los productos/servicios en estado 'publicado'; se excluyen ítems en borrador, pendientes o retirados. Si el negocio no existe o no está publicado, responde 404. | HU-09 |
| CP-21 | Búsqueda y filtrado de emprendimientos públicos | Al buscar por nombre (?q=) o categoría (?categoria=), solo se devuelven negocios en estado 'publicado' que coincidan con los criterios; se excluyen negocios no publicados o que no coincidan. | HU-12 |
| CP-22 | Inmunidad a SQL Injection en filtros de búsqueda | Se envían cadenas con caracteres SQL maliciosos (' OR '1'='1) en ?q=; el backend las parametriza de forma segura con execute sin alterar la cláusula WHERE ni exponer datos no publicados. | HU-12/RNF-01 |
| CP-23 | Creación de publicación con precio negativo | El backend valida y rechaza la petición con `400 Bad Request` impidiendo guardar valores negativos en la base de datos. | HU-05 |
| CP-25 | Emprendedor edita una publicación propia | Los datos modificados se persisten y el estado se restablece a `pendiente_revision` para re-moderación. | HU-06/RF-07 |
| CP-26 | Intento de editar una publicación ajena o inexistente | La operación se rechaza con `403 Forbidden` (si pertenece a otro emprendimiento) o `404 Not Found` (si no existe), sin alterar datos ajenos. | HU-06/RNF-02 |
| CP-27 | Retiro de publicación propia por usuario autenticado | El estado cambia a `retirado` mediante soft delete sin eliminación física en la base de datos; la publicación deja de ser editable y visible al público. | HU-07/RF-07/RNF-02/RNF-10 |
| CP-28 | Intento de retirar una publicación ajena o inexistente | Se deniega la operación con `404 Not Found` (si no existe) o `403 Forbidden` (si pertenece a otro emprendimiento) garantizando que ningún usuario altere publicaciones ajenas. | HU-07/RNF-02 |
| CP-29 | Carga de la landing page en `/` | La ruta raíz muestra el hero; el botón secundario dice «Registra tu Emprendimiento» (`/registro`) para visitantes y «Ir a mi Panel» (`/panel`) con sesión activa; cada categoría enlaza a `/catalogo?categoria=<id>` y el catálogo la preselecciona; se muestran máximo 6 emprendimientos publicados con estado de carga y mensaje amigable si no hay ninguno. | HU-19 |

Los códigos HTTP exactos se formalizarán en el contrato de la API. No devolver detalles internos, SQL, claves ni trazas al cliente en producción.

## 4. Pruebas con usuarios

Para evaluar utilidad y usabilidad, preparar tareas como:

- Emprendedor: registrarse, completar el perfil y crear una publicación.
- Administrador: revisar una publicación pendiente y resolver un reporte.
- Visitante: buscar un negocio, abrir su catálogo y encontrar el contacto comercial.

Registrar tasa de finalización de tareas, errores observados y comentarios. Definir antes de la prueba el número de participantes, el procedimiento y los criterios de éxito; no inventar resultados. Las visualizaciones de página no son, por sí solas, evidencia de aumento de ventas.

## 5. Evidencias y ejecución

Para cada caso registrar versión/commit probado, datos de prueba, pasos, resultado esperado, resultado observado y estado (aprobado/fallido/pendiente). Usar cuentas y datos ficticios en las pruebas; nunca incluir contraseñas reales, secretos TOTP ni tokens en las evidencias.

### Credenciales de prueba locales en `database/seeds.sql` (Exclusivas para desarrollo)

> **Advertencia de seguridad:** Estas cuentas existen únicamente como semilla de desarrollo local para verificar los flujos de moderación (`HU-16`, `CP-14`, `CP-15`). Nunca deben utilizarse como accesos en entornos de producción.

- **Administrador de prueba:** `admin@impulsa.local` / Contraseña: `Admin1234` (`rol = 'administrador'`)
- **Emprendedor de prueba:** `emprendedor.demo@impulsa.local` / Contraseña: `Emprendedor1234` (`rol = 'emprendedor'`)

### Resultados de pruebas ejecutadas (HU-01, HU-02, HU-03, HU-04, HU-05, HU-06, HU-07, HU-08, HU-09, HU-12, HU-13, HU-14, HU-15, HU-16, HU-17 y HU-18)

| Caso | Endpoint / Flujo | Entrada de prueba | Resultado esperado | Resultado obtenido | Estado |
|---|---|---|---|---|---|
| **CP-01** | `POST /api/v1/auth/registro` | Nombre, correo único, contraseña válida | `201 Created`, usuario persistido con hash `scrypt` | `201 Created`, usuario registrado correctamente | **Aprobado** |
| **CP-02** | `POST /api/v1/auth/registro` | Correo ya registrado | `409 Conflict`, mensaje de duplicidad | `409 Conflict`, mensaje de correo duplicado | **Aprobado** |
| **CP-03** | `POST /api/v1/auth/registro` | Campos vacíos o contraseña débil | `400 Bad Request`, validación informativa | `400 Bad Request`, validación informativa | **Aprobado** |
| **CP-04** | `POST /api/v1/auth/login` | Correo y contraseña correctos (sin MFA) | `200 OK`, emisión de JWT HS256, `requiereMfa: false`, datos del perfil público | `200 OK`, token emitido, perfil autenticado y redirección al panel | **Aprobado** |
| **CP-05** | `POST /api/v1/auth/login` | Correo registrado pero contraseña inválida | `401 Unauthorized` con mensaje genérico `"Correo electrónico o contraseña incorrectos."` e incremento de `intentos_login_fallidos` | `401 Unauthorized` genérico, sin revelar existencia, registro de fallo y reseteo de inputs en cliente | **Aprobado** |
| **CP-06** | `GET /api/v1/auth/perfil` | Petición sin cabecera `Authorization` o token manipulado/expirado | `401 Unauthorized` con `{ message: 'No autorizado. Inicie sesión para continuar.' }` | `401 Unauthorized` con el mensaje exacto esperado | **Aprobado** |
| **CP-10** | `GET /api/v1/auth/perfil` con token provisional de MFA | Petición a endpoint protegido usando `mfaToken` (`mfaVerificado: false`) | `401 Unauthorized` con `{ message: 'No autorizado. Inicie sesión para continuar.' }`. No se habilitan operaciones de gestión | `401 Unauthorized`, acceso a recursos protegidos rechazado estrictamente | **Aprobado** |
| **CP-11** | `POST /api/v1/auth/mfa/verificar` | Código de 6 dígitos incorrecto, vencido o código TOTP repetido en la misma ventana de 30s | `401 Unauthorized`, rechazo de verificación e incremento de `intentos_login_fallidos` en BD | `401 Unauthorized`, rechazo controlado con mensaje en español e incremento de fallos verificado | **Aprobado** |
| **CP-12** | `GET /api/v1/politicas/estado-aceptacion` y panel del emprendedor | Usuario autenticado intenta acceder a la gestión sin haber aceptado la política vigente | Se bloquea la visualización de las herramientas de gestión y se exige la lectura y aceptación explícita de la política vigente | Se presenta el aviso/modal bloqueante de políticas en `/panel`; tras aceptar (`POST /api/v1/politicas/aceptar`), el panel de gestión se desbloquea inmediatamente | **Aprobado** |
| **CP-13** | `POST /api/v1/reportes` y modal de reporte | Envío de reporte sobre emprendimiento o publicación con motivo válido (`informacion_enganosa`, etc.) y ráfaga > 5 peticiones | `201 Created`, inserción correcta en `reportes` (`estado = 'pendiente'`) cumpliendo `chk_reportes_un_objetivo` y bloqueo con `429 Too Many Requests` al exceder 5 envíos/15m | `201 Created` confirmado con ID generado y persistencia en BD; bloqueo por limitador de tasa con 429 verificado | **Aprobado** |
| **CP-14** | `GET /api/v1/moderacion/*` y ruta `/moderacion` | Acceso sin sesión (visitante) o con token de rol `emprendedor` | Visitante recibe `401 Unauthorized` y es redirigido a `/login`; emprendedor recibe `403 Forbidden` (`No tiene permisos para realizar esta acción.`) y es redirigido a `/panel` por `adminGuard` | `401` y `403` verificados en backend; protección de ruta con `authGuard` + `adminGuard` verificada en Angular | **Aprobado** |
| **CP-15** | `POST /api/v1/moderacion/acciones` | Administrador (`admin@impulsa.local`) ejecuta acción `ocultar` o `aprobar` sobre una publicación con detalle de auditoría | Transacción MySQL actualiza el estado en `productos_servicios`, inserta fila de auditoría en `acciones_moderacion` y resuelve el reporte si se vincula `idReporte` | `201 Created`, estado actualizado en BD, registro persistido en `acciones_moderacion` y visible en la pestaña Historial | **Aprobado** |
| **CP-16** | `POST /api/v1/estadisticas/visualizaciones` y `/catalogo/:id` | Envío repetido en la misma ventana de 30 min para negocio y producto publicados; envío con objetivo doble, faltante, negativo o inexistente (`400`/`404`) | Primera visita inserta fila con `session_hash` SHA-256 (64 chars hex) y responde `201` (`registrada: true`); repetición en la misma ventana deduplica vía `INSERT IGNORE` y responde `200` (`registrada: false`) | `201` en primera vista y `200` deduplicada verificados en MySQL; `400` y `404` validados; `session_hash` SHA-256 sin IP en claro confirmado | **Aprobado** |
| **CP-17** | `GET /api/v1/estadisticas/mi-negocio` y `/panel` | Solicitud sin token JWT (`401`), con emprendedor propietario autenticado (`200`) y con usuario sin emprendimiento (`404`) | Consulta estrictamente aislada por `req.user.id` retornando `resumenPerfil`, `resumenPublicaciones` y `metricasPorPublicacion` propios | `401` sin sesión, `200` con métricas exactas del propietario y `404` sin negocio verificados en MySQL | **Aprobado** |
| **CP-19** | `POST /api/v1/emprendimientos` y flujo en `/panel` | Emprendedor autenticado (MFA verificado, política aceptada) envía `nombre`, `descripcion`, `id_categoria_emprendimiento`, `telefono_contacto`, `correo_contacto`, `enlaces_redes` | `201 Created`; fila persistida en `emprendimientos` con `estado = 'pendiente_revision'`. Frontend muestra tarjeta de solo lectura. Un segundo `POST` del mismo usuario devuelve `409 Conflict` con mensaje `'Ya tienes un emprendimiento registrado.'` | 201 Created y 409 Conflict validados | **Aprobado** |
| **CP-20** | `GET /api/v1/emprendimientos/:id/publicaciones` y `/catalogo/:id` | Solicitud de catálogo de un emprendimiento publicado con publicaciones en diversos estados (`publicado`, `pendiente_revision`, `retirado`) | Al solicitar el catálogo de un emprendimiento, solo se expongan los productos/servicios en estado `'publicado'`; responder `404 Not Found` si el negocio no existe o no está publicado | `200 OK`, lista de publicaciones filtrada estrictamente por `estado = 'publicado'`; exclusión de ítems en revisión/retirados y respuesta 404 para negocios inexistentes o no publicados | **Aprobado** |
| **CP-21** | `GET /api/v1/emprendimientos?q=...&categoria=...` y `/catalogo` | Búsqueda por texto en nombre (`q`) y filtrado por categoría activa (`categoria`) | `200 OK`, listado filtrado conteniendo exclusivamente negocios en estado `'publicado'`; actualización reactiva en cuadrícula de Angular y mensaje amigable de 0 resultados si no hay coincidencias | `200 OK`, consulta SQL construida de forma dinámica y segura, debouncing de 300ms verificado en cliente y resultados coincidentes | **Aprobado** |
| **CP-22** | `GET /api/v1/emprendimientos?q=' OR '1'='1` | Envío de caracteres o payload de SQL Injection en el parámetro `q` | Parametrización estricta en `mysql2/execute`; no se altera la cláusula `estado = 'publicado'`, no se produce error 500 ni filtración de información interna | `200 OK`, el texto malicioso se busca literalmente como nombre, retornando 0 resultados sin vulnerabilidad ni alteración del schema | **Aprobado** |
| **CP-22** | `POST /api/v1/publicaciones` | Emprendedor con negocio registrado envía tipo (`producto`/`servicio`), nombre válido, descripción y precio `>= 0` | `201 Created`, registro persistido en `productos_servicios` vinculado a `id_emprendimiento` propio con estado `pendiente_revision` | `201 Created`, publicación asociada a emprendimiento propio y encolada para moderación | **Aprobado** |
| **CP-23** | `POST /api/v1/publicaciones` | Intento de enviar una publicación con precio negativo (ej. `precio: -500`) | `400 Bad Request` con mensaje informativo; la petición es rechazada sin modificar la base de datos | `400 Bad Request` (`El precio no puede ser negativo y debe ser un valor numérico válido.`) verificado | **Aprobado** |
| **CP-25** | `PUT /api/v1/publicaciones/:id` | Modificación de nombre, precio o categoría de un ítem propio por emprendedor autenticado | `200 OK`, registro actualizado en BD con `estado = 'pendiente_revision'` para nueva revisión | `200 OK`, cambios persistidos y estado forzado a 'pendiente_revision' | **Aprobado** |
| **CP-26** | `PUT /api/v1/publicaciones/:id` | Emprendedor intenta actualizar el `id_producto` perteneciente a otro emprendimiento | `403 Forbidden` (`No tiene permisos para editar esta publicación.`), la BD no se modifica (RNF-02) | `403 Forbidden` rechazado de forma controlada mediante JOIN con titularidad por `id_usuario` | **Aprobado** |
| **CP-27** | `PATCH /api/v1/publicaciones/:id/retirar` | Usuario retira publicación propia mediante confirmación interactiva | `200 OK`, `estado = 'retirado'` sin eliminación física (`DELETE`) en MySQL; recarga reactiva y mensaje de éxito | `200 OK`, soft-delete verificado en base de datos y reflejado en el catálogo | **Aprobado** |
| **CP-28** | `PATCH /api/v1/publicaciones/:id/retirar` | Usuario intenta retirar publicación con `:id` perteneciente a otro emprendimiento | `404 Not Found` o `403 Forbidden`, sin modificación en la base de datos (RNF-02) | `404/403` controlado, pertenencia validada por `JOIN productos_servicios-emprendimientos` | **Aprobado** |

---

## 6. Verificación previa y post-despliegue en Railway

### 6.1. Comprobaciones previas al push

1. Verificar sintaxis de los módulos de servidor modificados:
   ```bash
   node --check server/src/config/env.js server/src/app.js server/src/server.js
   ```
2. Compilar el cliente Angular en modo producción (`environment.production.ts` → `apiUrl: '/api/v1'`):
   ```bash
   cd client && npm run build
   ```
   Confirmar que se genera `client/dist/client/browser/index.html` sin errores de TypeScript.

### 6.2. Pruebas de humo post-despliegue en Railway

Una vez desplegado el servicio y ejecutadas las migraciones/semillas sobre MySQL de Railway, validar sobre `https://<tu-dominio>.up.railway.app`:

1. **Salud de la API y conexión MySQL:**
   - `GET /api/v1/health` debe responder `200 OK` con `{ "status": "ok", "service": "impulsa-ipiales-api" }`.
   - `GET /api/v1/categorias/emprendimientos` y `GET /api/v1/politicas/vigente` deben responder `200 OK` con datos reales de MySQL.
2. **Entrega de SPA y aislamiento de `/api/*`:**
   - Abrir `/` y recargar rutas internas directamente en el navegador (`/catalogo`, `/login`, `/panel`) debe responder `200 OK` sirviendo la aplicación Angular con estilos y fuentes cargados sin bloqueos CSP.
   - `GET /api/v1/ruta-inexistente` debe responder `404 Not Found` en formato JSON (`{ "message": "Recurso no encontrado." }`), nunca HTML del fallback SPA.
3. **CORS, proxy y rate limiting:**
   - Realizar inicio de sesión válido desde la interfaz web y confirmar en herramientas de red que las peticiones a `/api/v1/auth/login` responden `200 OK` sin errores CORS.
   - Verificar en los logs de arranque que Express no reporta advertencias de `express-rate-limit` sobre `X-Forwarded-For` (`trust proxy = 1`).
4. **Recursos multimedia:**
   - Verificar que las imágenes de ejemplo o subidas bajo `/uploads/...` cargan correctamente sobre HTTPS desde el mismo origen.
