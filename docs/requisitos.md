# Especificación de requisitos — Impulsa Ipiales

## 1. Objetivo del sistema

Construir una plataforma web publicitaria que permita a emprendimientos y comerciantes de Ipiales presentar su negocio y promocionar productos o servicios, y que facilite a visitantes la consulta de esta oferta comercial.

La plataforma no procesará compras, pagos ni pedidos dentro del MVP.

## 2. Actores

- **Visitante:** consulta perfiles y publicaciones públicas; puede reportar contenido.
- **Emprendedor:** se registra, autentica, acepta las políticas y gestiona su emprendimiento y publicaciones.
- **Administrador/moderador:** revisa reportes, controla la publicación del contenido y consulta métricas generales.

El rol administrador no estará disponible desde el registro público. Las cuentas administrativas se crearán mediante un procedimiento controlado.

## 3. Requisitos funcionales

Las prioridades reflejan la propuesta técnica después de la retroalimentación del docente. Deben validarse con el docente y ajustarse al tiempo disponible. `Must` significa esencial para el MVP; `Should`, importante si la capacidad del equipo lo permite; `Could`, deseable.

| ID | Requisito | Prioridad | Historia relacionada |
|---|---|---|---|
| RF-01 | Presentar una landing page informativa del proyecto. | Should | HU-19 |
| RF-02 | Consultar emprendimientos y sus publicaciones habilitadas públicamente. | Must | HU-08, HU-09 |
| RF-03 | Registrar cuentas de emprendedores y rechazar correos duplicados. | Must | HU-01 |
| RF-04 | Permitir iniciar y cerrar sesión. | Must | HU-02 |
| RF-05 | Proteger las operaciones de gestión con autenticación reforzada de dos pasos. | Must propuesta | HU-13 |
| RF-06 | Crear y actualizar el perfil propio del emprendimiento. | Must | HU-03, HU-04 |
| RF-07 | Crear, editar y retirar productos o servicios propios. | Must | HU-05, HU-06, HU-07 |
| RF-08 | Presentar las políticas de publicación y registrar su aceptación versionada. | Must propuesta | HU-14 |
| RF-09 | Mantener el contenido pendiente/rechazado/oculto fuera del catálogo público. | Must propuesta | HU-16 |
| RF-10 | Permitir reportar perfiles o publicaciones por posibles incumplimientos. | Must propuesta | HU-15 |
| RF-11 | Permitir que el administrador revise reportes y modere contenidos. | Must propuesta | HU-16 |
| RF-12 | Registrar visualizaciones de perfiles y publicaciones con una regla contra recargas repetidas. | Must propuesta | HU-17 |
| RF-13 | Mostrar estadísticas propias al emprendedor e indicadores generales al administrador. | Must propuesta (métricas básicas) | HU-18 |
| RF-14 | Clasificar emprendimientos y publicaciones mediante categorías. | Should | HU-10 |
| RF-15 | Mostrar información de contacto y enlaces sociales; soportar imágenes si se alcanza a implementar. | Should | HU-11 |
| RF-16 | Buscar o filtrar emprendimientos. | Could / Should por validar | HU-12 |

### Fuera del alcance del MVP

- Carrito de compras, pedidos y checkout.
- Pasarela de pagos y procesamiento de transacciones.
- Cobro de comisiones por ventas.
- Reconocimiento facial propio o almacenamiento de huellas biométricas.
- Sistema de anuncios pagados o monetización avanzada.

## 4. Requisitos no funcionales

| ID | Requisito | Criterio verificable inicial |
|---|---|---|
| RNF-01 | Seguridad de contraseñas | Nunca almacenar contraseñas en texto plano; usar un hash adecuado. |
| RNF-02 | Autorización | Toda operación privada se valida en backend; el propietario solo gestiona sus propios recursos. |
| RNF-03 | Segundo factor | Para las cuentas a las que se exija MFA, no habilitar operaciones de gestión antes de completar su configuración/verificación requerida. |
| RNF-04 | Protección de datos | No publicar correo privado, secretos MFA, hashes, tokens ni datos internos. |
| RNF-05 | Integridad relacional | Las relaciones principales están reforzadas mediante claves foráneas y restricciones de MySQL. |
| RNF-06 | Usabilidad | Interfaces en español, mensajes comprensibles y formularios con etiquetas/validaciones claras. |
| RNF-07 | Diseño responsivo | Las vistas principales se adaptan a móvil y escritorio. |
| RNF-08 | Mantenibilidad | Separación entre rutas, controladores, servicios y repositorios en los módulos que lo requieran. |
| RNF-09 | Rendimiento básico | Paginar/listar resultados de catálogos y usar índices pertinentes; evitar consultas sin límite en endpoints públicos. |
| RNF-10 | Trazabilidad | Registrar acciones de moderación y errores relevantes sin almacenar secretos. |
| RNF-11 | Configuración segura | Secretos locales en `.env`; no versionar credenciales; usar HTTPS en cualquier despliegue público. |
| RNF-12 | Compatibilidad | Fijar y documentar versiones de Node, Angular, npm y MySQL usadas por el equipo. |

Los requisitos de rendimiento y disponibilidad no tienen todavía umbrales numéricos acordados. Si el docente solicita métricas formales, el equipo deberá fijar condiciones de prueba (dispositivo, red, carga y umbral de respuesta) antes de afirmar que se cumplen.

## 5. Reglas de negocio iniciales

1. Cada cuenta pública registrada tendrá el rol `emprendedor`; no podrá asignarse a sí misma el rol `administrador`.
2. En el MVP, cada emprendedor administra como máximo un emprendimiento.
3. El emprendimiento y las publicaciones no aparecen en el catálogo hasta encontrarse en estado `publicado`.
4. Una publicación pertenece a un único emprendimiento.
5. Un usuario solo puede editar/retirar publicaciones de su propio emprendimiento.
6. Toda moderación debe ser realizada por una cuenta con rol autorizado y registrarse en el historial.
7. El visitante puede reportar el perfil de un emprendimiento o una publicación; el reporte no oculta automáticamente el contenido, salvo que se establezca una regla explícita para ciertos casos.
8. Las métricas representan visualizaciones registradas, no prueban por sí mismas ventas ni visitantes humanos únicos.
9. Los retiros de publicaciones se implementarán preferentemente mediante cambio de estado, para conservar referencias de reportes, moderación y métricas.

## 6. Supuestos y decisiones por validar

- Confirmar con el docente si todas las nuevas publicaciones requieren aprobación previa.
- Confirmar si MFA debe ser obligatorio para todos los emprendedores desde su primer ingreso o solo antes de ejecutar acciones de gestión/publicación; se recomienda exigirlo para las cuentas que gestionan contenido.
- Aprobar el contenido de las políticas de publicación y el proceso de apelación/restablecimiento.
- Definir la ventana para contar visualizaciones repetidas; 30 minutos es solo una propuesta técnica inicial.
- Acordar una muestra de emprendedores y visitantes para validar usabilidad y utilidad.
