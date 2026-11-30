-- Ejecutar con una cuenta administrativa de MySQL (por ejemplo, root).
-- Si la base ya existe, este script no la modifica.
CREATE DATABASE IF NOT EXISTS impulsa_ipiales
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

-- Verificación opcional:
-- SHOW CREATE DATABASE impulsa_ipiales;
