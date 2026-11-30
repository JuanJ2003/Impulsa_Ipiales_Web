-- Selecciona la base de datos destino antes de ejecutar este script
-- (en local: `mysql -u root -p impulsa_ipiales < database/migrations/001_initial_schema.sql`;
-- en Railway: `mysql "$MYSQL_URL" < database/migrations/001_initial_schema.sql`).

-- 1. Usuarios y autenticación
CREATE TABLE IF NOT EXISTS usuarios (
  id_usuario BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(120) NOT NULL,
  correo VARCHAR(254) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  rol ENUM('emprendedor', 'administrador') NOT NULL DEFAULT 'emprendedor',
  estado ENUM('activo', 'bloqueado') NOT NULL DEFAULT 'activo',
  mfa_habilitado TINYINT UNSIGNED NOT NULL DEFAULT 0,
  mfa_secreto_cifrado VARCHAR(512) NULL,
  mfa_configurado_en DATETIME NULL,
  intentos_login_fallidos SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  bloqueado_hasta DATETIME NULL,
  fecha_registro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_usuario),
  CONSTRAINT uq_usuarios_correo UNIQUE (correo),
  CONSTRAINT chk_usuarios_mfa_habilitado CHECK (mfa_habilitado IN (0, 1)),
  INDEX idx_usuarios_rol_estado (rol, estado)
) ENGINE=InnoDB;

-- 2. Categorías de emprendimientos
CREATE TABLE IF NOT EXISTS categorias_emprendimientos (
  id_categoria_emprendimiento INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(100) NOT NULL,
  descripcion VARCHAR(500) NULL,
  activa TINYINT UNSIGNED NOT NULL DEFAULT 1,
  fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_categoria_emprendimiento),
  CONSTRAINT uq_cat_emprendimientos_nombre UNIQUE (nombre),
  CONSTRAINT chk_cat_emprendimientos_activa CHECK (activa IN (0, 1))
) ENGINE=InnoDB;

-- 3. Categorías de productos y servicios
CREATE TABLE IF NOT EXISTS categorias_publicaciones (
  id_categoria_publicacion INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(100) NOT NULL,
  descripcion VARCHAR(500) NULL,
  activa TINYINT UNSIGNED NOT NULL DEFAULT 1,
  fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_categoria_publicacion),
  CONSTRAINT uq_cat_publicaciones_nombre UNIQUE (nombre),
  CONSTRAINT chk_cat_publicaciones_activa CHECK (activa IN (0, 1))
) ENGINE=InnoDB;

-- 4. Versiones de las políticas de publicación
CREATE TABLE IF NOT EXISTS politicas_publicacion (
  id_politica INT UNSIGNED NOT NULL AUTO_INCREMENT,
  version VARCHAR(30) NOT NULL,
  contenido MEDIUMTEXT NOT NULL,
  estado ENUM('borrador', 'vigente', 'retirada') NOT NULL DEFAULT 'borrador',
  creada_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  vigente_desde DATETIME NULL,
  PRIMARY KEY (id_politica),
  CONSTRAINT uq_politicas_version UNIQUE (version),
  INDEX idx_politicas_estado (estado)
) ENGINE=InnoDB;

-- 5. Emprendimientos: un emprendedor administra como máximo un negocio en el MVP.
CREATE TABLE IF NOT EXISTS emprendimientos (
  id_emprendimiento BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_usuario BIGINT UNSIGNED NOT NULL,
  id_categoria_emprendimiento INT UNSIGNED NULL,
  nombre VARCHAR(150) NOT NULL,
  descripcion TEXT NULL,
  telefono VARCHAR(30) NULL,
  correo_contacto VARCHAR(254) NULL,
  direccion VARCHAR(255) NULL,
  whatsapp VARCHAR(30) NULL,
  instagram_url VARCHAR(500) NULL,
  facebook_url VARCHAR(500) NULL,
  sitio_web_url VARCHAR(500) NULL,
  imagen_url VARCHAR(500) NULL,
  estado ENUM('borrador', 'pendiente_revision', 'publicado', 'rechazado', 'oculto')
    NOT NULL DEFAULT 'pendiente_revision',
  fecha_publicacion DATETIME NULL,
  fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_emprendimiento),
  CONSTRAINT uq_emprendimiento_usuario UNIQUE (id_usuario),
  CONSTRAINT fk_emprendimientos_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuarios (id_usuario)
    ON DELETE RESTRICT,
  CONSTRAINT fk_emprendimientos_categoria
    FOREIGN KEY (id_categoria_emprendimiento)
    REFERENCES categorias_emprendimientos (id_categoria_emprendimiento)
    ON DELETE SET NULL,
  INDEX idx_emprendimientos_estado_nombre (estado, nombre),
  INDEX idx_emprendimientos_categoria (id_categoria_emprendimiento)
) ENGINE=InnoDB;

-- 6. Productos y servicios publicados por un emprendimiento.
CREATE TABLE IF NOT EXISTS productos_servicios (
  id_producto BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_emprendimiento BIGINT UNSIGNED NOT NULL,
  id_categoria_publicacion INT UNSIGNED NULL,
  tipo ENUM('producto', 'servicio') NOT NULL,
  nombre VARCHAR(150) NOT NULL,
  descripcion TEXT NULL,
  precio DECIMAL(12,2) NULL,
  imagen_url VARCHAR(500) NULL,
  estado ENUM('borrador', 'pendiente_revision', 'publicado', 'rechazado', 'oculto', 'retirado')
    NOT NULL DEFAULT 'pendiente_revision',
  fecha_publicacion DATETIME NULL,
  fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_producto),
  CONSTRAINT fk_productos_emprendimiento
    FOREIGN KEY (id_emprendimiento) REFERENCES emprendimientos (id_emprendimiento)
    ON DELETE RESTRICT,
  CONSTRAINT fk_productos_categoria
    FOREIGN KEY (id_categoria_publicacion)
    REFERENCES categorias_publicaciones (id_categoria_publicacion)
    ON DELETE SET NULL,
  CONSTRAINT chk_productos_precio CHECK (precio IS NULL OR precio >= 0),
  INDEX idx_productos_emprendimiento_estado (id_emprendimiento, estado),
  INDEX idx_productos_estado_fecha (estado, fecha_publicacion),
  INDEX idx_productos_categoria (id_categoria_publicacion)
) ENGINE=InnoDB;

-- 7. Registro de aceptación de políticas por parte de usuarios.
CREATE TABLE IF NOT EXISTS aceptaciones_politicas (
  id_aceptacion BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_usuario BIGINT UNSIGNED NOT NULL,
  id_politica INT UNSIGNED NOT NULL,
  aceptada_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_aceptacion),
  CONSTRAINT uq_aceptacion_usuario_politica UNIQUE (id_usuario, id_politica),
  CONSTRAINT fk_aceptaciones_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuarios (id_usuario)
    ON DELETE RESTRICT,
  CONSTRAINT fk_aceptaciones_politica
    FOREIGN KEY (id_politica) REFERENCES politicas_publicacion (id_politica)
    ON DELETE RESTRICT,
  INDEX idx_aceptaciones_politica (id_politica)
) ENGINE=InnoDB;

-- 8. Reportes de perfiles o publicaciones. El reportante puede ser anónimo.
-- Nota MySQL: las columnas incluidas en CHECK no deben tener acciones referenciales
-- ON UPDATE/ON DELETE en sus claves foráneas. Por eso se omiten esas cláusulas
-- en las FK hacia emprendimientos y productos; el comportamiento predeterminado
-- impide borrar/actualizar una fila padre referenciada.
CREATE TABLE IF NOT EXISTS reportes (
  id_reporte BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_reportante BIGINT UNSIGNED NULL,
  id_emprendimiento BIGINT UNSIGNED NULL,
  id_producto BIGINT UNSIGNED NULL,
  motivo ENUM(
    'informacion_enganosa',
    'suplantacion',
    'spam',
    'contenido_ofensivo',
    'posible_actividad_ilicita',
    'derechos_de_terceros',
    'otro'
  ) NOT NULL,
  descripcion VARCHAR(1500) NULL,
  estado ENUM('pendiente', 'en_revision', 'resuelto', 'descartado')
    NOT NULL DEFAULT 'pendiente',
  id_administrador_resolucion BIGINT UNSIGNED NULL,
  notas_resolucion TEXT NULL,
  fecha_resolucion DATETIME NULL,
  fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_reporte),
  CONSTRAINT chk_reportes_un_objetivo CHECK (
    (id_emprendimiento IS NOT NULL AND id_producto IS NULL) OR
    (id_emprendimiento IS NULL AND id_producto IS NOT NULL)
  ),
  CONSTRAINT fk_reportes_reportante
    FOREIGN KEY (id_reportante) REFERENCES usuarios (id_usuario)
    ON DELETE SET NULL,
  CONSTRAINT fk_reportes_emprendimiento
    FOREIGN KEY (id_emprendimiento) REFERENCES emprendimientos (id_emprendimiento),
  CONSTRAINT fk_reportes_producto
    FOREIGN KEY (id_producto) REFERENCES productos_servicios (id_producto),
  CONSTRAINT fk_reportes_admin
    FOREIGN KEY (id_administrador_resolucion) REFERENCES usuarios (id_usuario)
    ON DELETE SET NULL,
  INDEX idx_reportes_estado_fecha (estado, fecha_creacion),
  INDEX idx_reportes_emprendimiento (id_emprendimiento, estado),
  INDEX idx_reportes_producto (id_producto, estado)
) ENGINE=InnoDB;

-- 9. Historial de acciones de moderación. Los registros se conservan como auditoría.
-- Las FK de id_emprendimiento e id_producto omiten acciones referenciales porque
-- ambas columnas participan en chk_moderacion_un_objetivo.
CREATE TABLE IF NOT EXISTS acciones_moderacion (
  id_accion BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_administrador BIGINT UNSIGNED NOT NULL,
  id_reporte BIGINT UNSIGNED NULL,
  id_emprendimiento BIGINT UNSIGNED NULL,
  id_producto BIGINT UNSIGNED NULL,
  accion ENUM('aprobar', 'rechazar', 'ocultar', 'restablecer', 'retirar') NOT NULL,
  detalle VARCHAR(1500) NULL,
  fecha_accion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_accion),
  CONSTRAINT chk_moderacion_un_objetivo CHECK (
    (id_emprendimiento IS NOT NULL AND id_producto IS NULL) OR
    (id_emprendimiento IS NULL AND id_producto IS NOT NULL)
  ),
  CONSTRAINT fk_moderacion_admin
    FOREIGN KEY (id_administrador) REFERENCES usuarios (id_usuario)
    ON DELETE RESTRICT,
  CONSTRAINT fk_moderacion_reporte
    FOREIGN KEY (id_reporte) REFERENCES reportes (id_reporte)
    ON DELETE SET NULL,
  CONSTRAINT fk_moderacion_emprendimiento
    FOREIGN KEY (id_emprendimiento) REFERENCES emprendimientos (id_emprendimiento),
  CONSTRAINT fk_moderacion_producto
    FOREIGN KEY (id_producto) REFERENCES productos_servicios (id_producto),
  INDEX idx_moderacion_admin_fecha (id_administrador, fecha_accion),
  INDEX idx_moderacion_reporte (id_reporte)
) ENGINE=InnoDB;

-- 10. Visualizaciones: almacenar hash seudonimizado de sesión, nunca la IP en claro.
-- Las FK de id_emprendimiento e id_producto omiten acciones referenciales porque
-- ambas columnas participan en chk_visualizaciones_un_objetivo.
-- La aplicación calcula ventana_inicio (por ejemplo, bloques de 30 minutos) antes de insertar.
CREATE TABLE IF NOT EXISTS visualizaciones (
  id_visualizacion BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_emprendimiento BIGINT UNSIGNED NULL,
  id_producto BIGINT UNSIGNED NULL,
  session_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  ventana_inicio DATETIME NOT NULL,
  fecha_visualizacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_visualizacion),
  CONSTRAINT chk_visualizaciones_un_objetivo CHECK (
    (id_emprendimiento IS NOT NULL AND id_producto IS NULL) OR
    (id_emprendimiento IS NULL AND id_producto IS NOT NULL)
  ),
  CONSTRAINT fk_visualizaciones_emprendimiento
    FOREIGN KEY (id_emprendimiento) REFERENCES emprendimientos (id_emprendimiento),
  CONSTRAINT fk_visualizaciones_producto
    FOREIGN KEY (id_producto) REFERENCES productos_servicios (id_producto),
  CONSTRAINT uq_vista_emprendimiento_sesion_ventana
    UNIQUE (id_emprendimiento, session_hash, ventana_inicio),
  CONSTRAINT uq_vista_producto_sesion_ventana
    UNIQUE (id_producto, session_hash, ventana_inicio),
  INDEX idx_visualizaciones_emprendimiento_fecha (id_emprendimiento, fecha_visualizacion),
  INDEX idx_visualizaciones_producto_fecha (id_producto, fecha_visualizacion),
  INDEX idx_visualizaciones_fecha (fecha_visualizacion)
) ENGINE=InnoDB;

-- Comprobación final del esquema (debe listar las tablas creadas).
SHOW TABLES;