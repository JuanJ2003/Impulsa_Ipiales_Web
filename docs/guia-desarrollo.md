# Guía de colaboración y desarrollo

## 1. Objetivo

Alinear a los integrantes del equipo en la estructura, la configuración local y el proceso de integración del proyecto.

## 2. Antes de comenzar

- Instalar las versiones de Node.js/npm acordadas por el equipo.
- Tener MySQL local en funcionamiento.
- Clonar el repositorio GitHub cuando esté creado.
- Ejecutar `npm ci` dentro de `client` y `server`, si ambos directorios contienen `package-lock.json` versionados.
- Crear `server/.env` copiando `server/.env.example` y completar los datos locales.
- Crear la base y aplicar los scripts de `database/` en el orden descrito en el README.

Si un directorio todavía no tiene `package-lock.json`, se ejecuta `npm install` para resolver las dependencias una vez y después se versionan `package.json` y `package-lock.json` juntos.

## 3. Ramas y Pull Requests

- `main`: versión integrada; mantenerla ejecutable.
- Ramas de tarea: `feat/registro`, `feat/catalogo-publico`, `feat/perfil-emprendimiento`, `feat/moderacion`, `fix/...` o `docs/...`.
- Integrar mediante Pull Request, con al menos una revisión de otro integrante cuando sea posible.
- No editar directamente `main` salvo una corrección consensuada de arranque.

## 4. Acuerdos de código

- Mantener una única convención de nombres para tablas, campos JSON, rutas y estados.
- No cambiar un endpoint usado por otro módulo sin avisar y actualizar la documentación.
- No subir `.env`, datos personales reales ni secretos.
- No asignar el rol administrador desde un formulario público.
- No confiar solamente en guards de Angular: validar permisos y propiedad de recursos en Express.
- Usar consultas SQL parametrizadas.
- No crear capas o archivos vacíos solo por completar el árbol: agregar la estructura requerida por cada módulo.
- Antes de marcar una historia terminada, probar el flujo y sus escenarios negativos.

## 5. Definition of Done

Una historia puede considerarse terminada cuando:

1. Cumple sus criterios de aceptación.
2. Frontend, API y base de datos están integrados cuando la historia los requiere.
3. Se probaron el escenario correcto y los errores/denegaciones relevantes.
4. El Pull Request fue revisado e integrado.
5. Se actualizó la documentación si cambió el contrato, el modelo o los pasos de ejecución.

## 6. Reparto inicial posible

- Integrante A: infraestructura, base de datos, autenticación y coordinación del contrato API.
- Integrante B: landing page, navegación y catálogo público.
- Integrante C: panel de emprendedor y formularios de negocio/publicaciones.

Este reparto es provisional. Moderación, integración, pruebas y métricas deben distribuirse según las capacidades y el avance del equipo; seguridad no debe quedar sin revisión compartida.
