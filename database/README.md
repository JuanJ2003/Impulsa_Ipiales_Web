# Base de datos del proyecto

## Orden de ejecución

1. En entorno **local**, ejecutar `00_create_database.sql` con una cuenta administrativa de MySQL y crear/verificar la cuenta `impulsa_app`. En **Railway**, omitir este paso porque el servicio MySQL ya provisiona la base de datos por defecto (`MYSQLDATABASE`, normalmente `railway`).
2. Ejecutar las migraciones en orden indicando la base de datos destino (`impulsa_ipiales` en local o `$MYSQLDATABASE` / `$MYSQL_URL` en Railway):
   - `migrations/001_initial_schema.sql`
   - `migrations/002_tokens_recuperacion.sql`
   - `migrations/003_producto_imagenes.sql`
3. Ejecutar `seeds.sql` para cargar categorías, la política vigente `1.0` y datos semilla iniciales (en producción real, cambiar o retirar las cuentas `.local` de prueba).
4. Verificar las tablas y categorías con las consultas siguientes (seleccionando primero la base de datos destino).

```sql
USE impulsa_ipiales;
SHOW TABLES;
SELECT id_categoria_emprendimiento, nombre FROM categorias_emprendimientos;
SELECT id_categoria_publicacion, nombre FROM categorias_publicaciones;
```

## Usuario de la aplicación

Desde una conexión administrativa, crea una cuenta específica si todavía no existe. Sustituye el marcador por una contraseña local segura:

```sql
CREATE USER 'impulsa_app'@'localhost'
  IDENTIFIED BY 'REEMPLAZA_POR_UNA_CLAVE_SEGURA';

GRANT SELECT, INSERT, UPDATE, DELETE
  ON impulsa_ipiales.*
  TO 'impulsa_app'@'localhost';
```

Si la cuenta ya existe, no vuelvas a ejecutar `CREATE USER`; consulta `SHOW GRANTS FOR 'impulsa_app'@'localhost';` y ajusta sus permisos si es necesario. La cuenta de ejecución no necesita permisos para crear tablas; las migraciones se ejecutan por separado con una cuenta de desarrollo autorizada.

## Qué se considera población inicial

`seeds.sql` solo carga categorías de referencia. No crea emprendedores, contraseñas ni cuentas administrativas. Las cuentas deben crearse mediante el flujo de autenticación una vez que esté implementado; la primera cuenta administradora debe provisionarse mediante un procedimiento controlado y documentado.

## Migraciones

La aplicación de migraciones es manual por ahora. `001_initial_schema.sql` está diseñada para una base vacía. No modifiques una migración que ya se haya ejecutado y compartido por el equipo; registra los cambios posteriores en un archivo nuevo, por ejemplo `002_agregar_campo_x.sql`.
