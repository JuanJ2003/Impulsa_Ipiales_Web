# Modelo de datos — Impulsa Ipiales

## 1. Motor y convenciones

- Motor: MySQL.
- Base: `impulsa_ipiales`.
- Juego de caracteres: `utf8mb4`.
- Colación propuesta: `utf8mb4_0900_ai_ci` (requiere una versión compatible de MySQL 8.0).
- Tablas: InnoDB.
- Identificadores internos: claves numéricas autoincrementales.
- El esquema inicial utiliza claves foráneas, índices y restricciones `CHECK`; se recomienda MySQL 8.0.16 o posterior.

## 2. Archivos SQL y orden de ejecución

```text
database/
├── 00_create_database.sql
├── migrations/
│   └── 001_initial_schema.sql
└── seeds.sql
```

1. `00_create_database.sql`: crear la base con una cuenta administrativa.
2. `migrations/001_initial_schema.sql`: crear las tablas con una cuenta autorizada para DDL.
3. `seeds.sql`: insertar categorías de referencia.

En la etapa actual, la aplicación de migraciones es manual desde Workbench. No se dispone todavía de una herramienta que registre y aplique migraciones automáticamente. El archivo `001_initial_schema.sql` debe tratarse como una migración inicial: una vez que se aplique y el equipo la comparta, los cambios de esquema posteriores se agregan como `002_...sql`, etc.

`CREATE TABLE IF NOT EXISTS` no altera automáticamente una tabla ya existente. Si se modifica una tabla después de ejecutar la migración inicial, debe prepararse una nueva migración o recrearse la base de desarrollo si aún se puede descartar sin perder información.

## 3. Entidades y propósito

| Tabla | Propósito |
|---|---|
| `usuarios` | Cuenta, correo único, hash de contraseña, rol, estado, configuración TOTP y control básico de intentos. |
| `categorias_emprendimientos` | Clasifica negocios. |
| `categorias_publicaciones` | Clasifica productos y servicios. |
| `emprendimientos` | Perfil comercial, propietario, categoría, contacto, enlaces, imagen y estado. |
| `productos_servicios` | Publicación perteneciente a un emprendimiento, con tipo, descripción, precio opcional, categoría, imagen y estado. |
| `politicas_publicacion` | Versiones de las reglas de publicación. |
| `aceptaciones_politicas` | Relaciona un usuario con la política que aceptó y la fecha de aceptación. |
| `reportes` | Reportes sobre exactamente un emprendimiento o una publicación; admite reportante anónimo. |
| `acciones_moderacion` | Auditoría de decisiones administrativas sobre un emprendimiento o una publicación. |
| `visualizaciones` | Vistas de un emprendimiento o publicación, con hash seudonimizado de sesión y ventana temporal. |

## 4. Relaciones principales

- `usuarios 1 — 0..1 emprendimientos`: la restricción `UNIQUE` en `emprendimientos.id_usuario` permite como máximo un emprendimiento por usuario.
- `categorias_emprendimientos 1 — N emprendimientos`.
- `emprendimientos 1 — N productos_servicios`.
- `categorias_publicaciones 1 — N productos_servicios`.
- `usuarios N — M politicas_publicacion` a través de `aceptaciones_politicas`.
- `reportes` referencia un emprendimiento o un producto/servicio, pero no ambos a la vez.
- `acciones_moderacion` registra la persona administradora y exactamente un elemento moderado; puede referenciar el reporte relacionado.
- `visualizaciones` referencia exactamente un emprendimiento o una publicación.

## 5. Estados de negocio

### Cuenta

- `activo`
- `bloqueado`

### Emprendimiento

- `borrador`
- `pendiente_revision`
- `publicado`
- `rechazado`
- `oculto`

### Producto/servicio

- `borrador`
- `pendiente_revision`
- `publicado`
- `rechazado`
- `oculto`
- `retirado`

### Reporte

- `pendiente`
- `en_revision`
- `resuelto`
- `descartado`

### Política

- `borrador`
- `vigente`
- `retirada`

El backend debe definir las transiciones de estado permitidas. No basta con aceptar del cliente un valor arbitrario de `estado`.

## 6. Campos que requieren tratamiento especial

- `usuarios.password_hash`: hash de contraseña de un algoritmo adecuado; nunca contraseña en texto claro.
- `usuarios.mfa_secreto_cifrado`: el nombre documenta que el secreto debe protegerse; MySQL no lo cifra automáticamente. La aplicación debe cifrarlo con una clave de configuración protegida y nunca devolverlo al frontend.
- `reportes.id_reportante`: puede ser `NULL` para admitir reportes anónimos. La política de privacidad y el mecanismo antispam deben definirse con el equipo.
- `visualizaciones.session_hash`: debe ser un hash seudonimizado, no una IP en claro. La aplicación debe generar y gestionar el identificador de sesión y la ventana de conteo.
- `precio`: admite `NULL` y no permite valores negativos.
- `imagen_url`: almacena una referencia a la imagen, no necesariamente el archivo binario. La estrategia de carga/almacenamiento de imágenes sigue pendiente.

## 7. Usuario MySQL de aplicación

No usar `root` desde Node.js. Crear una cuenta específica para la aplicación y otorgar los privilegios mínimos requeridos sobre `impulsa_ipiales.*`. Para ejecutar los scripts de creación de tablas debe utilizarse una cuenta de desarrollo/administración autorizada; la cuenta de ejecución no necesita privilegios DDL habitualmente.

## 8. Validaciones pendientes

- Confirmar si la categoría de emprendimiento y la categoría de publicaciones se utilizarán ambas en el primer MVP; el modelo soporta las dos.
- Definir aprobación previa para cambios posteriores a una publicación ya aprobada.
- Definir la retención de reportes, acciones de moderación y registros de visualizaciones.
- Definir la ventana exacta de conteo de vistas (propuesta inicial: 30 minutos por sesión y elemento).
- Definir cómo crear la primera cuenta de administración fuera del registro público.
