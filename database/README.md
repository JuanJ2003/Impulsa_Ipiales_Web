# Base de datos del proyecto

## Orden de ejecución

1. Ejecutar `00_create_database.sql` con una cuenta administrativa de MySQL.
2. Crear o verificar la cuenta `impulsa_app` para la ejecución normal de la API.
3. Ejecutar `migrations/001_initial_schema.sql` con una cuenta autorizada a crear tablas dentro de `impulsa_ipiales`.
4. Ejecutar `seeds.sql` para cargar las categorías de referencia.
5. Verificar las tablas y categorías con las consultas siguientes.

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
