-- Selecciona la base de datos destino antes de ejecutar este script
-- (en local: `impulsa_ipiales`; en Railway: la base por defecto de `MYSQLDATABASE` / `MYSQL_URL`).

-- Migración 002: Tabla de tokens de un solo uso para recuperación de contraseña.
-- Almacena únicamente el hash SHA-256 del token (nunca el valor en claro).
CREATE TABLE IF NOT EXISTS tokens_recuperacion (
  id_token BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_usuario BIGINT UNSIGNED NOT NULL,
  token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  expira_en DATETIME NOT NULL,
  usado TINYINT(1) NOT NULL DEFAULT 0,
  fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_token),
  CONSTRAINT uq_tokens_recuperacion_hash UNIQUE (token_hash),
  CONSTRAINT fk_tokens_recuperacion_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuarios (id_usuario)
    ON DELETE CASCADE,
  INDEX idx_tokens_recuperacion_usuario (id_usuario, usado, expira_en)
) ENGINE=InnoDB;
