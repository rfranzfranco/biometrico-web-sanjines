-- =============================================================================
-- SISTEMA WEB BIOCHECK SANJINÉS - BASE DE DATOS OFICIAL
-- Unidad Educativa José Ignacio de Sanjinés 1 - Oruro, Bolivia
-- Esquema: bd_biocheck_web_sanjines (Totalmente aislado para MySQL Workbench 8.0 CE)
-- =============================================================================

CREATE DATABASE IF NOT EXISTS `bd_biocheck_web_sanjines`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_spanish_ci;

USE `bd_biocheck_web_sanjines`;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS `t_auditoria`;
DROP TABLE IF EXISTS `t_justificacion`;
DROP TABLE IF EXISTS `t_tipo_justificacion`;
DROP TABLE IF EXISTS `t_asistencia`;
DROP TABLE IF EXISTS `t_asignacion_horario`;
DROP TABLE IF EXISTS `t_horario`;
DROP TABLE IF EXISTS `t_turno`;
DROP TABLE IF EXISTS `t_huella_biometrica`;
DROP TABLE IF EXISTS `t_usuario`;
DROP TABLE IF EXISTS `t_personal`;
DROP TABLE IF EXISTS `t_cargo`;
DROP TABLE IF EXISTS `t_rol`;
SET FOREIGN_KEY_CHECKS = 1;

-- -----------------------------------------------------------------------------
-- 1. Tabla: t_rol (Perfiles de acceso RBAC)
-- -----------------------------------------------------------------------------
CREATE TABLE `t_rol` (
  `id_rol` INT NOT NULL AUTO_INCREMENT,
  `nombre_rol` VARCHAR(30) NOT NULL,
  `descripcion` VARCHAR(150) NULL,
  `nivel_acceso` INT NOT NULL DEFAULT 1,
  `estado` VARCHAR(15) NOT NULL DEFAULT 'Activo',
  PRIMARY KEY (`id_rol`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

-- -----------------------------------------------------------------------------
-- 2. Tabla: t_cargo (Cargos escolares institucionales)
-- -----------------------------------------------------------------------------
CREATE TABLE `t_cargo` (
  `id_cargo` INT NOT NULL AUTO_INCREMENT,
  `codigo_cargo` VARCHAR(15) NULL,
  `nombre_cargo` VARCHAR(60) NOT NULL,
  `tipo_personal` VARCHAR(25) NOT NULL DEFAULT 'Docente',
  `carga_horaria_base` INT NOT NULL DEFAULT 120,
  `estado` VARCHAR(15) NOT NULL DEFAULT 'Activo',
  PRIMARY KEY (`id_cargo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

-- -----------------------------------------------------------------------------
-- 3. Tabla: t_personal (Nómina de personal docente y administrativo)
-- -----------------------------------------------------------------------------
CREATE TABLE `t_personal` (
  `id_personal` INT NOT NULL AUTO_INCREMENT,
  `id_cargo` INT NOT NULL,
  `servicio` VARCHAR(15) NOT NULL DEFAULT '40112',
  `ci` VARCHAR(15) NOT NULL,
  `rda` VARCHAR(15) NOT NULL,
  `nombres` VARCHAR(60) NOT NULL,
  `apellido_paterno` VARCHAR(40) NOT NULL,
  `apellido_materno` VARCHAR(40) NULL,
  `celular` VARCHAR(15) NULL,
  `especialidad` VARCHAR(80) NULL,
  `formacion` VARCHAR(80) NOT NULL DEFAULT 'Maestro Normalista',
  `categoria` VARCHAR(20) NOT NULL DEFAULT '0',
  `anos_servicio` INT NOT NULL DEFAULT 0,
  `nivel` VARCHAR(30) NOT NULL DEFAULT 'Primario',
  `asignatura_grado` VARCHAR(120) NULL,
  `item` INT NULL,
  `carga_horaria` INT NOT NULL DEFAULT 120,
  `estado_laboral` VARCHAR(20) NOT NULL DEFAULT 'Activo',
  `huellas` INT NOT NULL DEFAULT 0,
  `tiene_huella` TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id_personal`),
  UNIQUE KEY `uk_personal_ci` (`ci`),
  UNIQUE KEY `uk_personal_rda` (`rda`),
  KEY `fk_personal_cargo` (`id_cargo`),
  CONSTRAINT `fk_personal_cargo` FOREIGN KEY (`id_cargo`) REFERENCES `t_cargo` (`id_cargo`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

-- -----------------------------------------------------------------------------
-- 4. Tabla: t_usuario (Credenciales y cuentas con seguridad criptográfica)
-- -----------------------------------------------------------------------------
CREATE TABLE `t_usuario` (
  `id_usuario` INT NOT NULL AUTO_INCREMENT,
  `id_personal` INT NOT NULL,
  `id_rol` INT NOT NULL,
  `nombre_usuario` VARCHAR(40) NOT NULL,
  `contrasena` VARCHAR(128) NOT NULL,
  `salt` VARCHAR(32) NOT NULL,
  `estado` VARCHAR(15) NOT NULL DEFAULT 'Activo',
  `ultimo_acceso` DATETIME NULL,
  PRIMARY KEY (`id_usuario`),
  UNIQUE KEY `uk_usuario_personal` (`id_personal`),
  UNIQUE KEY `uk_usuario_nombre` (`nombre_usuario`),
  KEY `fk_usuario_rol` (`id_rol`),
  CONSTRAINT `fk_usuario_personal` FOREIGN KEY (`id_personal`) REFERENCES `t_personal` (`id_personal`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_usuario_rol` FOREIGN KEY (`id_rol`) REFERENCES `t_rol` (`id_rol`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

-- -----------------------------------------------------------------------------
-- 5. Tabla: t_turno (Turnos escolares con tolerancia reglamentaria)
-- -----------------------------------------------------------------------------
CREATE TABLE `t_turno` (
  `id_turno` INT NOT NULL AUTO_INCREMENT,
  `nombre_turno` VARCHAR(30) NOT NULL,
  `tolerancia_minutos` INT NOT NULL DEFAULT 5,
  `hora_inicio_defecto` TIME NOT NULL DEFAULT '08:00:00',
  `hora_fin_defecto` TIME NOT NULL DEFAULT '12:30:00',
  `estado` VARCHAR(15) NOT NULL DEFAULT 'Activo',
  PRIMARY KEY (`id_turno`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

-- -----------------------------------------------------------------------------
-- 6. Tabla: t_horario (Franjas horarias por día de la semana)
-- -----------------------------------------------------------------------------
CREATE TABLE `t_horario` (
  `id_horario` INT NOT NULL AUTO_INCREMENT,
  `id_turno` INT NOT NULL,
  `dia_semana` VARCHAR(15) NOT NULL,
  `hora_entrada` TIME NOT NULL,
  `hora_salida` TIME NOT NULL,
  `vigencia_gestion` INT NOT NULL DEFAULT 2026,
  `estado` VARCHAR(15) NOT NULL DEFAULT 'Activo',
  PRIMARY KEY (`id_horario`),
  KEY `fk_horario_turno` (`id_turno`),
  CONSTRAINT `fk_horario_turno` FOREIGN KEY (`id_turno`) REFERENCES `t_turno` (`id_turno`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

-- -----------------------------------------------------------------------------
-- 7. Tabla: t_asignacion_horario (Vinculación de funcionarios a horarios)
-- -----------------------------------------------------------------------------
CREATE TABLE `t_asignacion_horario` (
  `id_asignacion` INT NOT NULL AUTO_INCREMENT,
  `id_personal` INT NOT NULL,
  `id_turno` INT NOT NULL DEFAULT 1,
  `dia_semana` VARCHAR(15) NOT NULL,
  `hora_entrada` TIME NOT NULL,
  `hora_salida` TIME NOT NULL,
  `vigencia_gestion` INT NOT NULL DEFAULT 2026,
  `estado` VARCHAR(15) NOT NULL DEFAULT 'Activo',
  PRIMARY KEY (`id_asignacion`),
  KEY `fk_asig_personal` (`id_personal`),
  KEY `fk_asig_turno` (`id_turno`),
  CONSTRAINT `fk_asig_personal` FOREIGN KEY (`id_personal`) REFERENCES `t_personal` (`id_personal`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_asig_turno` FOREIGN KEY (`id_turno`) REFERENCES `t_turno` (`id_turno`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

-- -----------------------------------------------------------------------------
-- 8. Tabla: t_huella_biometrica (Plantillas biométricas FMD DigitalPersona)
-- -----------------------------------------------------------------------------
CREATE TABLE `t_huella_biometrica` (
  `id_huella` INT NOT NULL AUTO_INCREMENT,
  `id_personal` INT NOT NULL,
  `numero_dedo` INT NOT NULL COMMENT '0=Meñique Izq a 9=Meñique Der, 2=Índice Der',
  `calidad_muestra` INT NOT NULL DEFAULT 100,
  `plantilla_fmd` MEDIUMTEXT NULL COMMENT 'Plantilla simulada o FMD real en Base64',
  `fecha_registro` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_huella`),
  UNIQUE KEY `uk_personal_dedo` (`id_personal`, `numero_dedo`),
  CONSTRAINT `fk_huella_personal` FOREIGN KEY (`id_personal`) REFERENCES `t_personal` (`id_personal`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

-- -----------------------------------------------------------------------------
-- 9. Tabla: t_asistencia (Marcaciones biométricas de entrada y salida)
-- -----------------------------------------------------------------------------
CREATE TABLE `t_asistencia` (
  `id_asistencia` INT NOT NULL AUTO_INCREMENT,
  `id_personal` INT NOT NULL,
  `fecha` DATE NOT NULL,
  `hora_marcada` TIME NOT NULL,
  `tipo_marca` VARCHAR(15) NOT NULL COMMENT 'Entrada o Salida',
  `minutos_atraso` INT NOT NULL DEFAULT 0,
  `estado_asistencia` VARCHAR(25) NOT NULL DEFAULT 'Presente',
  `observaciones` TEXT NULL,
  PRIMARY KEY (`id_asistencia`),
  UNIQUE KEY `uq_personal_fecha_tipo` (`id_personal`, `fecha`, `tipo_marca`),
  CONSTRAINT `fk_asistencia_personal` FOREIGN KEY (`id_personal`) REFERENCES `t_personal` (`id_personal`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

-- -----------------------------------------------------------------------------
-- 10. Tabla: t_tipo_justificacion (Catálogo oficial de licencias Magisterio)
-- -----------------------------------------------------------------------------
CREATE TABLE `t_tipo_justificacion` (
  `id_tipo_justificacion` INT NOT NULL AUTO_INCREMENT,
  `codigo` VARCHAR(10) NOT NULL,
  `nombre_tipo` VARCHAR(60) NOT NULL,
  `descripcion` TEXT NULL,
  `dias_sugeridos` INT NULL,
  `requiere_adjunto` TINYINT(1) NOT NULL DEFAULT 1,
  `tipo_documento_requerido` VARCHAR(100) NULL,
  `estado` VARCHAR(15) NOT NULL DEFAULT 'Activo',
  PRIMARY KEY (`id_tipo_justificacion`),
  UNIQUE KEY `uk_tipo_codigo` (`codigo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

-- -----------------------------------------------------------------------------
-- 11. Tabla: t_justificacion (Solicitudes y dictámenes de licencias)
-- -----------------------------------------------------------------------------
CREATE TABLE `t_justificacion` (
  `id_justificacion` INT NOT NULL AUTO_INCREMENT,
  `id_personal` INT NOT NULL,
  `id_tipo_justificacion` INT NOT NULL,
  `fecha_solicitud` DATE NOT NULL,
  `fecha_inicio` DATE NOT NULL,
  `fecha_fin` DATE NOT NULL,
  `dias_solicitados` INT NOT NULL,
  `motivo` TEXT NOT NULL,
  `documento_adjunto` VARCHAR(255) NULL,
  `tipo_documento` VARCHAR(100) NULL,
  `estado` VARCHAR(25) NOT NULL DEFAULT 'Pendiente',
  `dictaminado_por` VARCHAR(100) NULL,
  `fecha_dictamen` DATETIME NULL,
  `observacion_dictamen` TEXT NULL,
  PRIMARY KEY (`id_justificacion`),
  KEY `fk_justificacion_personal` (`id_personal`),
  KEY `fk_justificacion_tipo` (`id_tipo_justificacion`),
  CONSTRAINT `fk_justificacion_personal` FOREIGN KEY (`id_personal`) REFERENCES `t_personal` (`id_personal`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_justificacion_tipo` FOREIGN KEY (`id_tipo_justificacion`) REFERENCES `t_tipo_justificacion` (`id_tipo_justificacion`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

-- -----------------------------------------------------------------------------
-- 12. Tabla: t_auditoria (Bitácora de seguridad y trazabilidad)
-- -----------------------------------------------------------------------------
CREATE TABLE `t_auditoria` (
  `id_auditoria` INT NOT NULL AUTO_INCREMENT,
  `id_usuario` INT NULL,
  `usuario` VARCHAR(50) NOT NULL,
  `nombre_responsable` VARCHAR(100) NULL,
  `rol` VARCHAR(40) NULL,
  `modulo` VARCHAR(50) NOT NULL,
  `accion` VARCHAR(50) NOT NULL,
  `descripcion` TEXT NOT NULL,
  `ip_origen` VARCHAR(60) NULL,
  `nivel_severidad` VARCHAR(20) NOT NULL DEFAULT 'Info',
  `fecha_hora` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_auditoria`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

-- =============================================================================
-- POBLACIÓN DE DATOS SEMILLA (SEEDS)
-- =============================================================================

-- 1. Roles institucionales
INSERT INTO `t_rol` (`id_rol`, `nombre_rol`, `descripcion`, `nivel_acceso`, `estado`) VALUES
  (1, 'Directora', 'Supervisión, fiscalización general y dictamen de licencias', 4, 'Activo'),
  (2, 'Secretaria', 'Operación diaria, control de asistencia y registro de personal', 2, 'Activo'),
  (3, 'Administrador', 'Configuración técnica, seguridad, gestión de cuentas y auditoría', 3, 'Activo'),
  (4, 'Docente', 'Consulta de marcaciones propias y trámites de licencias', 1, 'Activo');

-- 2. Cargos institucionales
INSERT INTO `t_cargo` (`id_cargo`, `codigo_cargo`, `nombre_cargo`, `tipo_personal`, `carga_horaria_base`, `estado`) VALUES
  (1, 'DIR-01', 'Directora Institucional', 'Administrativo', 120, 'Activo'),
  (2, 'SEC-01', 'Secretaria de Dirección', 'Administrativo', 120, 'Activo'),
  (3, 'SIS-01', 'Administrador de Sistemas', 'Administrativo', 120, 'Activo'),
  (4, 'DOC-PRI', 'Docente de Aula Primaria', 'Docente', 120, 'Activo'),
  (5, 'DOC-TEC', 'Docente de Área Técnica', 'Docente', 120, 'Activo'),
  (6, 'DOC-EF', 'Docente de Educación Física', 'Docente', 120, 'Activo'),
  (7, 'DOC-MUS', 'Docente de Educación Musical', 'Docente', 120, 'Activo'),
  (8, 'REG-01', 'Regente Escolar', 'Administrativo', 120, 'Activo'),
  (9, 'POR-01', 'Auxiliar de Portería y Mantenimiento', 'Administrativo', 120, 'Activo');

-- 3. Turnos
INSERT INTO `t_turno` (`id_turno`, `nombre_turno`, `tolerancia_minutos`, `hora_inicio_defecto`, `hora_fin_defecto`, `estado`) VALUES
  (1, 'Mañana', 5, '08:00:00', '12:30:00', 'Activo'),
  (2, 'Tarde', 5, '13:30:00', '18:00:00', 'Activo');

-- 4. Horarios base (Lunes a Viernes)
INSERT INTO `t_horario` (`id_horario`, `id_turno`, `dia_semana`, `hora_entrada`, `hora_salida`, `vigencia_gestion`, `estado`) VALUES
  (1, 1, 'Lunes', '08:00:00', '12:30:00', 2026, 'Activo'),
  (2, 2, 'Lunes', '13:30:00', '18:00:00', 2026, 'Activo'),
  (3, 1, 'Martes', '08:00:00', '12:30:00', 2026, 'Activo'),
  (4, 2, 'Martes', '13:30:00', '18:00:00', 2026, 'Activo'),
  (5, 1, 'Miércoles', '08:00:00', '12:30:00', 2026, 'Activo'),
  (6, 2, 'Miércoles', '13:30:00', '18:00:00', 2026, 'Activo'),
  (7, 1, 'Jueves', '08:00:00', '12:30:00', 2026, 'Activo'),
  (8, 2, 'Jueves', '13:30:00', '18:00:00', 2026, 'Activo'),
  (9, 1, 'Viernes', '08:00:00', '12:30:00', 2026, 'Activo'),
  (10, 2, 'Viernes', '13:30:00', '18:00:00', 2026, 'Activo');

-- 5. Tipos de Justificación y Licencias (Reglamento Magisterio Fiscal)
INSERT INTO `t_tipo_justificacion` (`id_tipo_justificacion`, `codigo`, `nombre_tipo`, `descripcion`, `dias_sugeridos`, `requiere_adjunto`, `tipo_documento_requerido`, `estado`) VALUES
  (1, 'MED', 'Baja Médica / Enfermedad', 'Atención médica o reposo prescrito por la Caja Nacional de Salud (CNS) o médico tratante.', NULL, 1, 'Certificado Médico CNS / Formulario AVC-04', 'Activo'),
  (2, 'COM', 'Comisión Oficial de Servicios', 'Convocatorias distritales, departamentales, eventos pedagógicos, científicos o deportivos del Ministerio.', NULL, 1, 'Memorándum de Comisión / Circular Distrital', 'Activo'),
  (3, 'DUE', 'Licencia por Duelo / Luto', 'Fallecimiento de cónyuge, padres o hijos (3 días hábiles normativos según normativa laboral).', 3, 1, 'Certificado de Defunción', 'Activo'),
  (4, 'MAT', 'Maternidad / Paternidad', 'Baja pre y post-natal materna o 3 días hábiles de licencia por paternidad remunerada.', NULL, 1, 'Baja Médica CNS / Certificado de Nacimiento', 'Activo'),
  (5, 'PER', 'Asuntos Particulares', 'Permiso personal normado por reglamento escolar (hasta 2 días continuos, máximo 6 días al año).', 2, 0, 'Nota de Solicitud Formal', 'Activo'),
  (6, 'MTM', 'Licencia por Matrimonio', 'Permiso de 3 días hábiles con goce de haberes conforme a la normativa laboral.', 3, 1, 'Certificado de Matrimonio', 'Activo'),
  (7, 'CAP', 'Capacitación Pedagógica', 'Talleres oficiales UNEFCO, PROFOCOM o cursos de actualización docente autorizados.', 1, 1, 'Convocatoria Oficial / Constancia de Asistencia', 'Activo');

-- 6. Personal (Nómina oficial de 15 funcionarios U.E. Sanjinés 1)
INSERT INTO `t_personal` (`id_personal`, `id_cargo`, `servicio`, `ci`, `rda`, `nombres`, `apellido_paterno`, `apellido_materno`, `celular`, `especialidad`, `formacion`, `categoria`, `anos_servicio`, `nivel`, `asignatura_grado`, `item`, `carga_horaria`, `estado_laboral`, `huellas`, `tiene_huella`) VALUES
  (1, 1, '40112', '3514892', '10982', 'María Elena', 'Vásquez', 'Gómez', '71829012', 'Gestión Educativa e Institucional', 'Licenciatura en Educación', 'Mérito', 22, 'Primario', 'Dirección General', 101, 120, 'Activo', 1, 1),
  (2, 2, '40112', '4089123', '20412', 'Patricia', 'Flores', 'Condori', '72910293', 'Secretariado Ejecutivo y Asistencia', 'Técnico Superior en Administración', '3ra', 11, 'Primario', 'Secretaría de Dirección', 102, 120, 'Activo', 1, 1),
  (3, 3, '40112', '5012394', '30911', 'Carlos', 'Mamani', 'Quispe', '73820194', 'Sistemas Informáticos y Redes', 'Ingeniería de Sistemas', '2da', 7, 'Primario', 'Soporte Técnico y Biometría', 103, 120, 'Activo', 1, 1),
  (4, 4, '40112', '4521908', '40519', 'Juan Carlos', 'Pérez', 'Morales', '74901823', 'Matemática y Razonamiento Lógico', 'Maestro Normalista', '1ra', 14, 'Primario', '5to y 6to Primaria', 201, 88, 'Activo', 1, 1),
  (5, 4, '40112', '6023842', '40130', 'Rosario', 'Dávila', 'Choque', '75019284', 'Lenguaje y Comunicación', 'Maestro Normalista', '1ra', 13, 'Primario', '4to Primaria', 105, 88, 'Licencia', 1, 1),
  (13548, 9, '40112', '5724094', '572409', 'Rolando', 'Aguilar', 'Flores', '71823019', 'Portería y Custodia', 'Bachiller en Humanidades', '0', 15, 'Primario', 'Portería y Mantenimiento', 13548, 120, 'Activo', 3, 1),
  (6102, 4, '40112', '3088187', '308818', 'Celia', 'Andrade', 'Palacios', '72910384', 'Docente de Aula Primaria', 'Maestro Normalista', '1ra', 12, 'Primario', '3ro Primaria', 6102, 88, 'Activo', 0, 0),
  (6100, 4, '40112', '2775571', '277557', 'Rossemary', 'Angulo', 'Rodriguez', '74019283', 'Docente de Aula Primaria', 'Maestro Normalista', 'Mérito', 21, 'Primario', '4to Primaria', 6100, 88, 'Activo', 0, 0),
  (6134, 7, '40112', '3057140', '305714', 'Irineo', 'Antonio', 'Ibarra', '73901824', 'Educación Musical y Coros', 'Maestro Normalista', '0', 8, 'Primario', '1ro a 6to Primaria', 6134, 80, 'Activo', 0, 0),
  (6104, 4, '40112', '2756793', '275679', 'Elizabeth', 'Bedoya', 'Rocha', '71092834', 'Docente de Aula Primaria', 'Maestro Normalista', '4ta', 6, 'Primario', '2do Primaria', 6104, 88, 'Activo', 0, 0),
  (6110, 4, '40112', '2775288', '277528', 'Adriana', 'Callapa', 'Condori', '76541298', 'Docente de Aula Primaria', 'Maestro Normalista', 'Mérito', 20, 'Primario', '1ro Primaria', 6110, 88, 'Activo', 0, 0),
  (984, 4, '40112', '3504898', '350489', 'Cecilia Celia', 'Cayoja', 'Ninaja', '72349018', 'Docente de Nivel Inicial', 'Maestro Normalista', '2da', 10, 'Inicial', '2da Sección Inicial', 984, 88, 'Activo', 0, 0),
  (6136, 5, '40112', '3059576', '305957', 'Maria Sandra G.', 'Cespedes', 'Camargo', '78912340', 'Técnica Tecnológica', 'Licenciatura en Educación Técnica', 'Mérito', 18, 'Primario', '4to, 5to y 6to Primaria', 6136, 96, 'Activo', 0, 0),
  (6084, 1, '40112', '3055891', '124587', 'Betty', 'Cortez', 'Choque', '74129834', 'Dirección Institucional', 'Licenciatura en Ciencias de la Educación', '0', 16, 'Primario', 'Dirección', 6084, 120, 'Activo', 0, 0),
  (6154, 8, '40112', '4043254', '404325', 'Iran Anacely', 'Flores', 'Melendres', '71902834', 'Regencia y Control de Patios', 'Bachiller en Humanidades', '5ta', 4, 'Primario', 'Regencia Escolar', 6154, 120, 'Activo', 0, 0);

-- 7. Cuentas de Usuario (Contraseñas con SHA-256 + salt de 32 chars)
-- Contraseña por defecto para todas las cuentas: admin123 (o Directora123* para directora)
INSERT INTO `t_usuario` (`id_usuario`, `id_personal`, `id_rol`, `nombre_usuario`, `contrasena`, `salt`, `estado`, `ultimo_acceso`) VALUES
  (1, 1, 1, 'directora', '6c52307588089b45a886f589a41e2d59473550a1151bc9038bbb34b25e59d4ea', 'sanjines_salt_token_seguro_2026', 'Activo', NOW()),
  (2, 2, 2, 'secretaria', '6c52307588089b45a886f589a41e2d59473550a1151bc9038bbb34b25e59d4ea', 'sanjines_salt_token_seguro_2026', 'Activo', NOW()),
  (3, 3, 3, 'admin', '6c52307588089b45a886f589a41e2d59473550a1151bc9038bbb34b25e59d4ea', 'sanjines_salt_token_seguro_2026', 'Activo', NOW()),
  (4, 4, 4, 'docente', '6c52307588089b45a886f589a41e2d59473550a1151bc9038bbb34b25e59d4ea', 'sanjines_salt_token_seguro_2026', 'Activo', NOW()),
  (5, 5, 4, 'rosario.davila', '6c52307588089b45a886f589a41e2d59473550a1151bc9038bbb34b25e59d4ea', 'sanjines_salt_token_seguro_2026', 'Activo', NOW());

-- 8. Huellas Biométricas (Muestras de ejemplo con índice anatómico)
INSERT INTO `t_huella_biometrica` (`id_huella`, `id_personal`, `numero_dedo`, `calidad_muestra`, `plantilla_fmd`, `fecha_registro`) VALUES
  (1, 1, 2, 100, 'SIMULATED_DP4500_FMD_ISO19794_BASE64_TEMPLATE', '2026-10-18 10:00:00'),
  (2, 2, 2, 100, 'SIMULATED_DP4500_FMD_ISO19794_BASE64_TEMPLATE', '2026-10-18 10:15:00'),
  (3, 3, 2, 100, 'SIMULATED_DP4500_FMD_ISO19794_BASE64_TEMPLATE', '2026-10-18 10:30:00'),
  (4, 4, 2, 100, 'SIMULATED_DP4500_FMD_ISO19794_BASE64_TEMPLATE', '2026-10-18 10:45:00'),
  (5, 5, 2, 100, 'SIMULATED_DP4500_FMD_ISO19794_BASE64_TEMPLATE', '2026-10-18 10:50:00'),
  (6, 13548, 1, 100, 'SIMULATED_DP4500_FMD_ISO19794_BASE64_TEMPLATE', '2026-10-18 11:00:00'),
  (7, 13548, 2, 100, 'SIMULATED_DP4500_FMD_ISO19794_BASE64_TEMPLATE', '2026-10-18 11:05:00'),
  (8, 13548, 3, 100, 'SIMULATED_DP4500_FMD_ISO19794_BASE64_TEMPLATE', '2026-10-18 11:10:00');

-- 9. Asignaciones de Horario (Personal de muestra a Turno Mañana)
INSERT INTO `t_asignacion_horario` (`id_asignacion`, `id_personal`, `id_turno`, `dia_semana`, `hora_entrada`, `hora_salida`, `vigencia_gestion`, `estado`) VALUES
  (1, 1, 1, 'Lunes', '08:00:00', '12:30:00', 2026, 'Activo'),
  (2, 1, 1, 'Martes', '08:00:00', '12:30:00', 2026, 'Activo'),
  (3, 1, 1, 'Miércoles', '08:00:00', '12:30:00', 2026, 'Activo'),
  (4, 1, 1, 'Jueves', '08:00:00', '12:30:00', 2026, 'Activo'),
  (5, 1, 1, 'Viernes', '08:00:00', '12:30:00', 2026, 'Activo'),
  (6, 2, 1, 'Lunes', '08:00:00', '12:30:00', 2026, 'Activo'),
  (7, 2, 1, 'Martes', '08:00:00', '12:30:00', 2026, 'Activo'),
  (8, 2, 1, 'Miércoles', '08:00:00', '12:30:00', 2026, 'Activo'),
  (9, 2, 1, 'Jueves', '08:00:00', '12:30:00', 2026, 'Activo'),
  (10, 2, 1, 'Viernes', '08:00:00', '12:30:00', 2026, 'Activo'),
  (11, 3, 1, 'Lunes', '08:00:00', '12:30:00', 2026, 'Activo'),
  (12, 3, 1, 'Martes', '08:00:00', '12:30:00', 2026, 'Activo'),
  (13, 3, 1, 'Miércoles', '08:00:00', '12:30:00', 2026, 'Activo'),
  (14, 3, 1, 'Jueves', '08:00:00', '12:30:00', 2026, 'Activo'),
  (15, 3, 1, 'Viernes', '08:00:00', '12:30:00', 2026, 'Activo'),
  (16, 4, 1, 'Lunes', '08:00:00', '12:30:00', 2026, 'Activo'),
  (17, 4, 1, 'Martes', '08:00:00', '12:30:00', 2026, 'Activo'),
  (18, 4, 1, 'Miércoles', '08:00:00', '12:30:00', 2026, 'Activo'),
  (19, 4, 1, 'Jueves', '08:00:00', '12:30:00', 2026, 'Activo'),
  (20, 4, 1, 'Viernes', '10:15:00', '12:30:00', 2026, 'Activo');

-- 10. Justificaciones de inasistencia iniciales
INSERT INTO `t_justificacion` (`id_justificacion`, `id_personal`, `id_tipo_justificacion`, `fecha_solicitud`, `fecha_inicio`, `fecha_fin`, `dias_solicitados`, `motivo`, `documento_adjunto`, `tipo_documento`, `estado`, `dictaminado_por`, `fecha_dictamen`, `observacion_dictamen`) VALUES
  (1, 5, 1, '2026-11-01', '2026-11-01', '2026-11-05', 5, 'Tratamiento por laringitis aguda y reposo médico prescrito por medicina general de la CNS Policlínico Oruro.', 'BajaMedica_CNS_RosarioDavila.pdf', 'Certificado Médico CNS / Formulario AVC-04', 'Aprobada', 'Lic. María Elena Vásquez Gómez (Directora)', '2026-11-01 08:30:00', 'Aprobado conforme a certificado médico oficial de la Caja Nacional de Salud.'),
  (2, 4, 7, '2026-11-02', '2026-11-04', '2026-11-05', 2, 'Participación en el Taller de Estrategias Lógico-Matemáticas convocado por UNEFCO Oruro.', 'Convocatoria_Taller_UNEFCO_Oruro.pdf', 'Convocatoria Oficial / Constancia de Asistencia', 'Pendiente', NULL, NULL, NULL),
  (3, 3, 2, '2026-10-14', '2026-10-15', '2026-10-16', 2, 'Mantenimiento preventivo e instalación de servidores en la Dirección Distrital de Educación de Oruro.', 'Memorandum_DDE_Sistemas_Mamani.pdf', 'Memorándum de Comisión / Circular Distrital', 'Aprobada', 'Lic. María Elena Vásquez Gómez (Directora)', '2026-10-14 16:45:00', 'Comisión oficial autorizada por requerimiento distrital.'),
  (4, 13548, 5, '2026-10-20', '2026-10-22', '2026-10-23', 2, 'Trámite personal impostergable en oficinas de Derechos Reales.', 'Nota_Solicitud_Permiso_Aguilar.pdf', 'Nota de Solicitud Formal', 'Rechazada', 'Lic. María Elena Vásquez Gómez (Directora)', '2026-10-21 11:20:00', 'No procede por coincidir con la jornada de mantenimiento y limpieza general sin personal de relevo.');

-- 11. Auditoría inicial y trazabilidad de eventos
INSERT INTO `t_auditoria` (`id_auditoria`, `id_usuario`, `usuario`, `nombre_responsable`, `rol`, `modulo`, `accion`, `descripcion`, `ip_origen`, `nivel_severidad`, `fecha_hora`) VALUES
  (1, 3, 'admin', 'Carlos Mamani Quispe', 'Administrador', 'Autenticación', 'Inicio de Sesión', 'Autenticación exitosa en el sistema institucional mediante credenciales de administrador.', '192.168.1.15 (Terminal Secretaría)', 'Info', '2026-11-02 08:15:20'),
  (2, 1, 'directora', 'Lic. María Elena Vásquez Gómez', 'Directora', 'Licencias', 'Dictamen', 'Aprobación de Solicitud de Baja Médica CNS #1 para Prof. Rosario Dávila Choque (5 días laborables).', '192.168.1.10 (Dirección General)', 'Info', '2026-11-01 08:30:15'),
  (3, 2, 'Sistema', 'Motor Automático UWE', 'Sistema', 'Personal', 'Sincronización', 'Actualización automática de estado laboral a "Licencia" para el funcionario Rosario Dávila Choque.', '127.0.0.1 (Servicio Interno)', 'Info', '2026-11-01 08:30:16'),
  (4, 2, 'secretaria', 'Patricia Flores Condori', 'Secretaria', 'Biometría', 'Enrolamiento', 'Enrolamiento de huella dactilar (Índice Derecho) en sensor HID DigitalPersona 4500 para Prof. Juan Carlos Pérez Morales.', '192.168.1.15 (Terminal Secretaría)', 'Info', '2026-10-31 16:45:10'),
  (5, 3, 'admin', 'Carlos Mamani Quispe', 'Administrador', 'Horarios', 'Modificación', 'Parametrización de horario escolar semanal para el personal docente de aula (08:00 - 12:30).', '192.168.1.15 (Terminal Secretaría)', 'Info', '2026-10-30 14:10:35'),
  (6, 1, 'directora', 'Desconocido / Intento Fallido', 'Autenticación', 'Autenticación', 'Inicio de Sesión', 'Intento de inicio de sesión fallido: contraseña incorrecta proporcionada para la cuenta "directora".', '192.168.1.42 (WiFi Docentes)', 'Advertencia', '2026-10-28 19:22:45'),
  (7, 3, 'admin', 'Carlos Mamani Quispe', 'Administrador', 'Usuarios', 'Modificación', 'Restablecimiento forzado de contraseña de acceso para el usuario "secretaria" con doble confirmación.', '192.168.1.15 (Terminal Secretaría)', 'Crítico', '2026-10-26 11:05:12'),
  (8, 3, 'admin', 'Carlos Mamani Quispe', 'Administrador', 'Usuarios', 'Creación', 'Creación de cuenta de acceso institucional 1:1 para el funcionario Prof. Juan Carlos Pérez Morales (rol Docente).', '192.168.1.15 (Terminal Secretaría)', 'Info', '2026-10-24 09:12:00');

-- 12. Marcaciones de Asistencia de prueba para monitoreo inicial
INSERT INTO `t_asistencia` (`id_asistencia`, `id_personal`, `fecha`, `hora_marcada`, `tipo_marca`, `minutos_atraso`, `estado_asistencia`, `observaciones`) VALUES
  (1, 1, CURDATE(), '07:45:10', 'Entrada', 0, 'Presente', 'Ingreso puntual - Directora General'),
  (2, 2, CURDATE(), '07:52:30', 'Entrada', 0, 'Presente', 'Ingreso puntual - Secretaría'),
  (3, 4, CURDATE(), '08:04:15', 'Entrada', 0, 'Tolerancia', 'Ingreso dentro de los 5 minutos de tolerancia normativa'),
  (4, 3, CURDATE(), '08:12:00', 'Entrada', 7, 'Atraso', 'Ingreso con atraso de 7 minutos computables para descuento');

-- =============================================================================
-- FIN DEL SCRIPT DE INICIALIZACIÓN - bd_biocheck_web_sanjines
-- =============================================================================
