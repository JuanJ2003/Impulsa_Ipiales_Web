-- Selecciona la base de datos destino antes de ejecutar este script
-- (en local: `impulsa_ipiales`; en Railway: la base por defecto de `MYSQLDATABASE` / `MYSQL_URL`).

-- Migración 003: Galería de hasta 4 imágenes por producto/servicio.
-- La primera imagen (orden = 1) se sincroniza siempre con productos_servicios.imagen_url.
CREATE TABLE IF NOT EXISTS producto_imagenes (
  id_imagen BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_producto BIGINT UNSIGNED NOT NULL,
  url_imagen VARCHAR(500) NOT NULL,
  orden TINYINT UNSIGNED NOT NULL DEFAULT 1,
  fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_imagen),
  INDEX idx_producto_imagenes_producto_orden (id_producto, orden),
  CONSTRAINT fk_producto_imagenes_producto
    FOREIGN KEY (id_producto) REFERENCES productos_servicios (id_producto)
    ON DELETE CASCADE
) ENGINE=InnoDB;
