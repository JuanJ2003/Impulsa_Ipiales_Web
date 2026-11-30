-- Categorías, políticas y datos semilla iniciales para desarrollo local.
-- Compatible con el esquema de migrations/001_initial_schema.sql.
-- Puede ejecutarse repetidamente de forma idempotente.
-- Selecciona la base de datos destino antes de ejecutar este script
-- (en local: `impulsa_ipiales`; en Railway: la base por defecto de `MYSQLDATABASE` / `MYSQL_URL`).

INSERT INTO categorias_emprendimientos (nombre, descripcion) VALUES
  ('Alimentos y bebidas', 'Restaurantes, panaderías, cafeterías y alimentos.'),
  ('Ropa y accesorios', 'Prendas de vestir, calzado y accesorios.'),
  ('Belleza y cuidado personal', 'Peluquería, estética y productos de cuidado personal.'),
  ('Hogar y decoración', 'Artículos para el hogar, decoración y mobiliario.'),
  ('Servicios profesionales', 'Servicios técnicos, profesionales y empresariales.'),
  ('Tecnología', 'Productos y servicios tecnológicos.'),
  ('Otros', 'Emprendimientos de otras categorías.')
ON DUPLICATE KEY UPDATE
  descripcion = CASE nombre
    WHEN 'Alimentos y bebidas' THEN 'Restaurantes, panaderías, cafeterías y alimentos.'
    WHEN 'Ropa y accesorios' THEN 'Prendas de vestir, calzado y accesorios.'
    WHEN 'Belleza y cuidado personal' THEN 'Peluquería, estética y productos de cuidado personal.'
    WHEN 'Hogar y decoración' THEN 'Artículos para el hogar, decoración y mobiliario.'
    WHEN 'Servicios profesionales' THEN 'Servicios técnicos, profesionales y empresariales.'
    WHEN 'Tecnología' THEN 'Productos y servicios tecnológicos.'
    WHEN 'Otros' THEN 'Emprendimientos de otras categorías.'
    ELSE descripcion
  END,
  activa = 1;

INSERT INTO categorias_publicaciones (nombre, descripcion) VALUES
  ('Alimentos y bebidas', 'Productos alimenticios y bebidas.'),
  ('Ropa y accesorios', 'Prendas de vestir, calzado y complementos.'),
  ('Belleza y cuidado personal', 'Productos de belleza y cuidado personal.'),
  ('Hogar y decoración', 'Productos para el hogar y la decoración.'),
  ('Servicios profesionales', 'Servicios ofrecidos por profesionales o negocios.'),
  ('Tecnología', 'Productos y servicios tecnológicos.'),
  ('Otros', 'Productos o servicios de otras categorías.')
ON DUPLICATE KEY UPDATE
  descripcion = CASE nombre
    WHEN 'Alimentos y bebidas' THEN 'Productos alimenticios y bebidas.'
    WHEN 'Ropa y accesorios' THEN 'Prendas de vestir, calzado y complementos.'
    WHEN 'Belleza y cuidado personal' THEN 'Productos de belleza y cuidado personal.'
    WHEN 'Hogar y decoración' THEN 'Productos para el hogar y la decoración.'
    WHEN 'Servicios profesionales' THEN 'Servicios ofrecidos por profesionales o negocios.'
    WHEN 'Tecnología' THEN 'Productos y servicios tecnológicos.'
    WHEN 'Otros' THEN 'Productos o servicios de otras categorías.'
    ELSE descripcion
  END,
  activa = 1;

-- Semilla de política de publicación vigente (HU-14)
INSERT IGNORE INTO politicas_publicacion (version, contenido, estado, vigente_desde) VALUES (
  '1.0',
  'Política de Publicación de Impulsa Ipiales (Versión 1.0): Al registrar su emprendimiento y publicar productos o servicios en la plataforma, usted se compromete a suministrar información veraz, clara y verificable. Queda estrictamente prohibido publicar contenido engañoso, suplantación de identidad o de marcas, spam o publicaciones repetitivas no deseadas, contenido ofensivo o discriminatorio, ofertas de productos o actividades ilícitas, así como cualquier material que infrinja derechos de autor o propiedad intelectual de terceros. El incumplimiento de estas normas dará lugar a la moderación, ocultamiento o retiro definitivo de las publicaciones y posibles sanciones sobre la cuenta.',
  'vigente',
  NOW()
);

-- =============================================================================
-- Semillas de usuarios, emprendimiento, publicaciones y reporte (HU-16)
-- =============================================================================
-- Credenciales de prueba locales exclusivas para desarrollo y verificación
-- (NUNCA utilizar como credenciales en entornos de producción):
--   1) Administrador:    admin@impulsa.local             / Admin1234
--   2) Emprendedor demo: emprendedor.demo@impulsa.local  / Emprendedor1234
-- =============================================================================

INSERT IGNORE INTO usuarios (nombre, correo, password_hash, rol, estado) VALUES
  (
    'Administrador General',
    'admin@impulsa.local',
    'scrypt$a9b1fbd88e50d7925523857477990ac1$8b35d1342d61fadd4c019fc68e2a86e897bcae531966995d517649e99de5a2231476f10ca47c5440a3c6995f9c906324f18571439d315c907d6caf7c182ffcf2',
    'administrador',
    'activo'
  ),
  (
    'Emprendedor Demo Ipiales',
    'emprendedor.demo@impulsa.local',
    'scrypt$c552fbe51d59a391a7994e9bc72516c4$1b7e8d7798d7b3c7d3f939ccb109b8babec93c1e985eb5777e3458f58e30df5005eb1a04be6edaa6621c4e775810f736913e1399c01bdc5d2a8d6b8c5b2c3e4f',
    'emprendedor',
    'activo'
  );

-- Emprendimiento de prueba en estado 'pendiente_revision'
INSERT IGNORE INTO emprendimientos (
  id_usuario,
  id_categoria_emprendimiento,
  nombre,
  descripcion,
  telefono,
  correo_contacto,
  direccion,
  whatsapp,
  estado
)
SELECT
  u.id_usuario,
  (SELECT id_categoria_emprendimiento FROM categorias_emprendimientos WHERE nombre = 'Alimentos y bebidas' LIMIT 1),
  'Café y Delicias Las Lajas',
  'Emprendimiento local dedicado a la tostión artesanal de café de altura y repostería tradicional en Ipiales.',
  '3150001122',
  'contacto@cafelaslajas.local',
  'Carrera 6 # 14-25, Centro, Ipiales',
  '573150001122',
  'pendiente_revision'
FROM usuarios u
WHERE u.correo = 'emprendedor.demo@impulsa.local';

-- Publicación 1: Producto en estado 'pendiente_revision'
INSERT INTO productos_servicios (
  id_emprendimiento,
  id_categoria_publicacion,
  tipo,
  nombre,
  descripcion,
  precio,
  estado,
  fecha_publicacion
)
SELECT
  e.id_emprendimiento,
  (SELECT id_categoria_publicacion FROM categorias_publicaciones WHERE nombre = 'Alimentos y bebidas' LIMIT 1),
  'producto',
  'Café Especial Tostión Media 500g',
  'Café molido o en grano cultivado a 2.100 msnm con notas achocolatadas y cítricas.',
  28000.00,
  'pendiente_revision',
  NULL
FROM emprendimientos e
INNER JOIN usuarios u ON u.id_usuario = e.id_usuario
WHERE u.correo = 'emprendedor.demo@impulsa.local'
  AND NOT EXISTS (
    SELECT 1 FROM productos_servicios ps
    WHERE ps.id_emprendimiento = e.id_emprendimiento
      AND ps.nombre = 'Café Especial Tostión Media 500g'
  );

-- Publicación 2: Servicio en estado 'publicado'
INSERT INTO productos_servicios (
  id_emprendimiento,
  id_categoria_publicacion,
  tipo,
  nombre,
  descripcion,
  precio,
  estado,
  fecha_publicacion
)
SELECT
  e.id_emprendimiento,
  (SELECT id_categoria_publicacion FROM categorias_publicaciones WHERE nombre = 'Alimentos y bebidas' LIMIT 1),
  'servicio',
  'Cata Barista y Degustación para Eventos',
  'Servicio de barra de filtrado y experiencia guiada de cata de cafés especiales para eventos empresariales y familiares.',
  120000.00,
  'publicado',
  NOW()
FROM emprendimientos e
INNER JOIN usuarios u ON u.id_usuario = e.id_usuario
WHERE u.correo = 'emprendedor.demo@impulsa.local'
  AND NOT EXISTS (
    SELECT 1 FROM productos_servicios ps
    WHERE ps.id_emprendimiento = e.id_emprendimiento
      AND ps.nombre = 'Cata Barista y Degustación para Eventos'
  );

-- Reporte de ejemplo en estado 'pendiente' sobre la publicación 'publicado' (cumple chk_reportes_un_objetivo)
INSERT INTO reportes (
  id_reportante,
  id_emprendimiento,
  id_producto,
  motivo,
  descripcion,
  estado
)
SELECT
  NULL,
  NULL,
  ps.id_producto,
  'informacion_enganosa',
  'El precio publicado no coincide con la tarifa informada al contactar por teléfono y las condiciones del servicio no están especificadas.',
  'pendiente'
FROM productos_servicios ps
INNER JOIN emprendimientos e ON e.id_emprendimiento = ps.id_emprendimiento
INNER JOIN usuarios u ON u.id_usuario = e.id_usuario
WHERE u.correo = 'emprendedor.demo@impulsa.local'
  AND ps.nombre = 'Cata Barista y Degustación para Eventos'
  AND NOT EXISTS (
    SELECT 1 FROM reportes r
    WHERE r.id_producto = ps.id_producto
      AND r.motivo = 'informacion_enganosa'
  );
