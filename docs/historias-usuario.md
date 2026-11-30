# Product Backlog — Historias de usuario

## Convenciones

- **Must:** esencial para el MVP, sujeto a validación de alcance.
- **Should:** importante, si el tiempo lo permite.
- **Could:** deseable y postergable.
- Las historias HU-01 a HU-12 provienen del backlog preliminar de Sprint 0. HU-13 a HU-19 son propuestas para incorporar la retroalimentación del docente; deben validarse con él.

## HU-01 — Registro de emprendedor
**Prioridad:** Must  
**Historia:** Como emprendedor, quiero registrarme en la plataforma para crear una cuenta que me permita gestionar mi emprendimiento.

**Criterios de aceptación**
- El formulario solicita nombre, correo y contraseña, con validaciones claras.
- El correo no puede estar registrado previamente.
- El backend valida los datos y almacena un hash seguro de la contraseña.
- La cuenta pública recibe el rol `emprendedor`; el cliente no puede elegir el rol administrativo.
- El sistema informa el resultado sin revelar detalles internos.

## HU-02 — Inicio de sesión
**Prioridad:** Must  
**Historia:** Como emprendedor, quiero iniciar sesión para acceder a las funciones de gestión.

**Criterios de aceptación**
- Se solicitan correo y contraseña.
- Las credenciales incorrectas son rechazadas con un mensaje genérico.
- Se limitan los intentos fallidos y se registra el evento sin guardar la contraseña.
- Si la política de MFA aplica a la cuenta, no se conceden permisos de gestión hasta completar el segundo factor.
- El cierre de sesión elimina o invalida el estado de autenticación según el mecanismo seleccionado.

## HU-03 — Registrar emprendimiento
**Prioridad:** Must  
**Historia:** Como emprendedor, quiero registrar la información de mi negocio para construir su perfil comercial.

**Criterios de aceptación**
- Solo usuarios autenticados y habilitados pueden crear el perfil.
- El backend asocia el perfil con el usuario autenticado, no con un propietario enviado libremente desde el formulario.
- Se validan los campos obligatorios.
- El perfil queda inicialmente en estado no público/pending según el flujo de revisión establecido.
- El usuario puede consultar el estado de su perfil.

## HU-04 — Editar emprendimiento
**Prioridad:** Must  
**Historia:** Como emprendedor, quiero editar la información de mi emprendimiento para mantenerla actualizada.

**Criterios de aceptación**
- El propietario autenticado puede consultar y editar su perfil.
- No puede modificar el perfil de otra cuenta.
- El backend valida los campos y persiste los cambios.
- Si un cambio afecta el contenido sujeto a aprobación, se aplica la regla de revisión definida por el equipo.

## HU-05 — Crear productos o servicios
**Prioridad:** Must  
**Historia:** Como emprendedor, quiero registrar productos o servicios para mostrarlos en mi catálogo.

**Criterios de aceptación**
- La publicación debe pertenecer al emprendimiento propio.
- Se solicita tipo (`producto` o `servicio`), nombre y los demás campos acordados.
- El precio puede ser opcional, pero si se informa no puede ser negativo.
- Se exige la aceptación de la política vigente cuando corresponda.
- La publicación inicia como pendiente de revisión y no aparece en el catálogo antes de aprobarse.

## HU-06 — Editar productos o servicios
**Prioridad:** Must  
**Historia:** Como emprendedor, quiero editar mis productos o servicios para mantener la información actualizada.

**Criterios de aceptación**
- Solo el propietario puede editar la publicación.
- Se validan los datos y las relaciones de categoría.
- El backend actualiza la información y aplica la regla de revisión de cambios definida para el MVP.

## HU-07 — Retirar una publicación
**Prioridad:** Must  
**Historia:** Como emprendedor, quiero retirar los productos o servicios que ya no ofrezco.

**Criterios de aceptación**
- Solo el propietario puede retirar la publicación.
- La publicación deja de mostrarse públicamente.
- Se conserva la información necesaria para reportes, moderación y métricas; se prefiere un cambio de estado a una eliminación física.

## HU-08 — Consultar emprendimientos
**Prioridad:** Must  
**Historia:** Como visitante, quiero visualizar los emprendimientos publicados para conocer la oferta local.

**Criterios de aceptación**
- La consulta es pública y no requiere iniciar sesión.
- Solo muestra emprendimientos con estado `publicado`.
- La respuesta incluye los campos públicos mínimos y no expone información privada del usuario.
- La lista podrá paginarse cuando se implemente el endpoint definitivo.

## HU-09 — Consultar el catálogo de un emprendimiento
**Prioridad:** Must  
**Historia:** Como visitante, quiero consultar el catálogo de un emprendimiento para conocer su oferta.

**Criterios de aceptación**
- El visitante puede abrir el perfil público y ver las publicaciones habilitadas.
- Solo se muestran publicaciones en estado `publicado`.
- Se presenta la información comercial y los medios de contacto que el negocio haya decidido publicar.

## HU-10 — Clasificar emprendimientos
**Prioridad:** Should  
**Historia:** Como emprendedor, quiero clasificar mi emprendimiento mediante categorías para facilitar su identificación.

**Criterios de aceptación**
- El formulario ofrece categorías activas.
- La categoría elegida se almacena mediante una clave foránea.
- La categoría puede mostrarse y utilizarse como filtro público.

## HU-11 — Gestionar información de contacto
**Prioridad:** Should  
**Historia:** Como emprendedor, quiero añadir información de contacto para facilitar la comunicación con posibles clientes.

**Criterios de aceptación**
- Puedo administrar los datos de contacto y enlaces disponibles.
- Solo los campos que marque como información comercial pública aparecen en el perfil.
- Los enlaces se validan antes de mostrarse.

## HU-12 — Buscar emprendimientos
**Prioridad:** Could / por validar  
**Historia:** Como visitante, quiero buscar o filtrar emprendimientos para encontrar información de mi interés.

**Criterios de aceptación**
- Puedo buscar por nombre y filtrar por categoría si la funcionalidad entra en el alcance.
- Los resultados respetan las mismas reglas de visibilidad que el catálogo.
- La búsqueda no da acceso a información privada.

## HU-13 — Verificación en dos pasos
**Prioridad:** Must propuesta  
**Historia:** Como emprendedor, quiero verificar mi identidad con un segundo factor para proteger mi cuenta.

**Criterios de aceptación**
- El usuario habilita/configura MFA mediante un flujo que no exponga el secreto TOTP.
- Después de verificar la contraseña, el backend exige el código TOTP según la política de autenticación acordada.
- Se rechazan códigos incorrectos, vencidos y reutilizados cuando aplique la ventana de validez.
- Se limitan los intentos y existe un procedimiento de recuperación seguro.
- Los secretos TOTP se almacenan protegidos, no en texto plano.

## HU-14 — Aceptar políticas de publicación
**Prioridad:** Must propuesta  
**Historia:** Como emprendedor, quiero conocer y aceptar las políticas de publicación para comprender qué contenido se permite.

**Criterios de aceptación**
- La versión vigente puede consultarse antes de publicar.
- Se registra usuario, versión y fecha de aceptación.
- No se permite publicar sin la aceptación requerida.
- Las políticas describen contenido engañoso, suplantación, spam, contenido ofensivo, ofertas ilícitas e infracciones de derechos de terceros como motivos posibles de moderación.

## HU-15 — Reportar contenido
**Prioridad:** Must propuesta  
**Historia:** Como visitante, quiero reportar un emprendimiento o publicación posiblemente indebidos para que se revise.

**Criterios de aceptación**
- El formulario permite seleccionar un motivo y aportar una descripción opcional.
- Un reporte se asocia con exactamente un emprendimiento o una publicación.
- El reporte queda registrado con fecha y estado inicial `pendiente`.
- Puede limitarse el abuso de reportes repetidos.
- Los datos del reportante no se hacen públicos.

## HU-16 — Moderar publicaciones y reportes
**Prioridad:** Must propuesta  
**Historia:** Como administrador, quiero revisar reportes y gestionar publicaciones para mantener la confiabilidad del catálogo.

**Criterios de aceptación**
- Solo cuentas con rol `administrador` y sesión válida acceden al módulo.
- El administrador consulta reportes pendientes y en revisión.
- Puede aprobar, rechazar, ocultar o restablecer contenido conforme a las reglas establecidas.
- Se registra administrador, acción, elemento afectado y fecha.
- El catálogo público excluye contenido no publicado.
- No existe un flujo de registro público que otorgue el rol administrativo.

## HU-17 — Registrar visualizaciones
**Prioridad:** Must propuesta  
**Historia:** Como responsable de la plataforma, quiero registrar visualizaciones de perfiles y publicaciones para medir su exposición.

**Criterios de aceptación**
- Se registra el elemento consultado y la fecha.
- El visitante no necesita proporcionar datos personales para generar una visualización.
- Se utiliza un identificador seudonimizado de sesión y una ventana temporal definida para reducir duplicados por recarga.
- El backend solo registra visualizaciones de elementos públicos.
- Se documenta que el contador mide vistas y no garantiza identificar personas únicas ni demostrar ventas.

## HU-18 — Consultar estadísticas
**Prioridad:** Must para métricas básicas; desgloses avanzados Should  
**Historia:** Como emprendedor, quiero consultar las visualizaciones de mis perfiles y publicaciones para conocer su alcance.

**Criterios de aceptación**
- El emprendedor solo consulta estadísticas de sus propios contenidos.
- El panel presenta conteos basados en registros reales.
- El administrador puede consultar indicadores generales, como visualizaciones totales y publicaciones más vistas.
- Los filtros por fecha pueden limitarse a una iteración posterior si no hay tiempo.

## HU-19 — Consultar la página de inicio
**Prioridad:** Should  
**Historia:** Como visitante, quiero consultar una página de inicio que explique qué es Impulsa Ipiales y cómo utilizar la plataforma para entender su propósito y acceder al catálogo.

**Criterios de aceptación**
- La página explica de forma clara el propósito publicitario de Impulsa Ipiales.
- Incluye accesos al catálogo, registro e inicio de sesión según corresponda.
- Se adapta a resoluciones móviles y de escritorio.
- No presenta promesas de ventas ni funcionalidades que no estén implementadas.

## Dependencias

- HU-01 precede a HU-02 y a la gestión del emprendimiento.
- HU-03 precede a HU-05, HU-06 y HU-07.
- HU-14 debe estar disponible antes de habilitar la publicación bajo la política definida.
- HU-16 depende de roles administrativos y del modelo de estados.
- HU-17 depende de las páginas públicas; HU-18 depende de la existencia de datos de visualización.
- HU-13 debe integrarse con el flujo de autenticación antes de considerarse terminada.
