-- =============================================================================
-- SISTEMA WEB BIOCHECK SANJINÉS - BASE DE DATOS OFICIAL
-- Unidad Educativa José Ignacio de Sanjinés 1 - Oruro, Bolivia
-- Esquema: bd_biocheck_web_sanjines (Totalmente sincronizado con datos reales)
-- Generado a partir del script oficial de escritorio sin errores de codificación
-- =============================================================================

CREATE DATABASE IF NOT EXISTS `bd_biocheck_web_sanjines`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_spanish_ci;

USE `bd_biocheck_web_sanjines`;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS `t_asignacion_horario`;
DROP TABLE IF EXISTS `t_asistencia`;
DROP TABLE IF EXISTS `t_auditoria`;
DROP TABLE IF EXISTS `t_cargo`;
DROP TABLE IF EXISTS `t_horario`;
DROP TABLE IF EXISTS `t_huella_biometrica`;
DROP TABLE IF EXISTS `t_justificacion`;
DROP TABLE IF EXISTS `t_personal`;
DROP TABLE IF EXISTS `t_rol`;
DROP TABLE IF EXISTS `t_tipo_justificacion`;
DROP TABLE IF EXISTS `t_turno`;
DROP TABLE IF EXISTS `t_usuario`;
SET FOREIGN_KEY_CHECKS = 1;


CREATE TABLE `t_cargo` (
  `id_cargo` int NOT NULL AUTO_INCREMENT,
  `codigo_cargo` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT NULL,
  `nombre_cargo` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  `tipo_personal` varchar(25) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  PRIMARY KEY (`id_cargo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

INSERT INTO `t_cargo` VALUES 
(1,'4020','Director(a)','Administrativo'),
(2,'4064','Docente de Aula','Docente'),
(3,'4036','Técnica Tecnológica','Docente'),
(4,'4032','Educación Musical','Docente'),
(5,'4028','Educación Física y Deportes','Docente'),
(6,'4057','Valores, Espiritualidad y Religiones','Docente'),
(7,'4080','Secretario(a)','Administrativo'),
(8,'4081','Regente','Administrativo'),
(9,'4083','Portero(a)','Administrativo');


CREATE TABLE `t_rol` (
  `id_rol` int NOT NULL AUTO_INCREMENT,
  `nombre_rol` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  `descripcion` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT NULL,
  PRIMARY KEY (`id_rol`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

INSERT INTO `t_rol` VALUES 
(1,'Directora','Acceso administrativo total al sistema'),
(2,'Secretario','Control operativo de asistencia y registro de personal'),
(3,'Administrador','Configuración técnica y gestión del sistema'),
(4,'Docente','Consulta de marcaciones y trámites de licencias');


CREATE TABLE `t_turno` (
  `id_turno` int NOT NULL AUTO_INCREMENT,
  `nombre_turno` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  `tolerancia_minutos` int NOT NULL DEFAULT '5',
  PRIMARY KEY (`id_turno`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

INSERT INTO `t_turno` VALUES 
(1,'Mañana',5),
(2,'Tarde',5);


CREATE TABLE `t_tipo_justificacion` (
  `id_tipo_justificacion` int NOT NULL AUTO_INCREMENT,
  `nombre_tipo` varchar(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  `requiere_adjunto` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_tipo_justificacion`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

INSERT INTO `t_tipo_justificacion` VALUES 
(1,'Licencia Médica',1),
(2,'Comisión Oficial',1),
(3,'Duelo Familiar',1),
(4,'Permiso Particular',0),
(5,'Capacitación Institucional',1);


CREATE TABLE `t_personal` (
  `id_personal` int NOT NULL AUTO_INCREMENT,
  `id_cargo` int NOT NULL,
  `servicio` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT '40112',
  `ci` varchar(15) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  `rda` varchar(15) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  `nombres` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  `apellido_paterno` varchar(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  `apellido_materno` varchar(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT NULL,
  `celular` varchar(15) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT NULL,
  `especialidad` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT NULL,
  `formacion` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT 'Maestro Normalista',
  `categoria` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT '0',
  `anos_servicio` int DEFAULT '0',
  `nivel` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT 'Primario',
  `asignatura_grado` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT NULL,
  `item` int DEFAULT NULL,
  `carga_horaria` int DEFAULT NULL,
  `estado_laboral` varchar(15) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL DEFAULT 'Activo',
  `huellas` int DEFAULT '0',
  `tiene_huella` tinyint(1) DEFAULT '0',
  PRIMARY KEY (`id_personal`),
  UNIQUE KEY `ci` (`ci`),
  UNIQUE KEY `rda` (`rda`),
  KEY `fk_personal_cargo` (`id_cargo`),
  CONSTRAINT `fk_personal_cargo` FOREIGN KEY (`id_cargo`) REFERENCES `t_cargo` (`id_cargo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

INSERT INTO `t_personal` (`id_personal`, `id_cargo`, `servicio`, `ci`, `rda`, `nombres`, `apellido_paterno`, `apellido_materno`, `celular`, `especialidad`, `formacion`, `categoria`, `anos_servicio`, `nivel`, `asignatura_grado`, `item`, `carga_horaria`, `estado_laboral`) VALUES 
(1,1,'40112','3055891','124587','Betty','Cortez','Choque','72381920','LICENCIADA','Licenciatura','0',24,'Primario','Directora institucionalizada',6084,NULL,'Activo'),(2,2,'40112','2797198','279719','Carmen Antonieta','Mamani','Lima','71829301','ED.BASICA','Maestro Normalista','0',23,'Primario','MAEP 4°C',6088,88,'Activo'),(3,2,'40112','3072404','307240','Rosmery','Flores','Nuñez','71829302','ED.BASICA','Maestro Normalista','M',26,'Primario','MAEP 5°B',6092,88,'Activo'),(4,2,'40112','3509917','350991','Marisol','Ocaña','Colque','71829303','ED.BASICA','Maestro Normalista','2da',20,'Primario','MAEP 6°B',6096,88,'Activo'),(5,2,'40112','2775571','277557','Rossemary','Angulo','Rodriguez','71829304','ED.BASICA','Maestro Normalista','M',35,'Primario','MAEP 6°A',6100,88,'Activo'),(6,2,'40112','3088187','308818','Celia','Andrade','Palacios','71829305','ED.BASICA','Maestro Normalista','1ra',21,'Primario','MAEP 3°B',6102,88,'Activo'),(7,2,'40112','2756793','275679','Elizabeth','Bedoya','Rocha','71829306','ED.BASICA','Maestro Normalista','4ta',20,'Primario','MAEP 1° \"B\"',6104,88,'Activo'),(8,2,'40112','3674484','367448','Ruth','Espada','Chumacero','71829307','ED.BASICA','Maestro Normalista','3ra',17,'Primario','MAEP 2° \"A\"',6108,88,'Activo'),(9,2,'40112','2775288','277528','Adriana','Callapa','Condori','71829308','ED.BASICA','Maestro Normalista','M',32,'Primario','MAEP 5° \"A\"',6110,88,'Activo'),(10,2,'40112','2737595','273759','Esther E.','Parrado','Sarmiento','71829309','ED.BASICA','Maestro Normalista','0',30,'Primario','MAEP 3° \"C\"',6112,88,'Activo'),(11,2,'40112','3050941','305094','Rosario','Ordoñez','Tapia','71829310','ED.BASICA','Maestro Normalista','M',30,'Primario','MAEP 4° \"B\"',6116,88,'Activo'),(12,2,'40112','4024941','402494','Martha Rocio','Pacoricona','Martinez','71829311','ED.BASICA','Maestro Normalista','0',22,'Primario','MAEP 2° \"C\"',6120,88,'Activo'),(13,2,'40112','2763210','276321','Sonia','Huarachi','Coro','71829312','ED.BASICA','Maestro Normalista','M',35,'Primario','MAEP 6° \"C\"',6124,88,'Activo'),(14,5,'40112','5739829','573982','Jhosset Fernando','Perez','Mamani','71829313','PROF. EFD P-S','Maestro Normalista','3ra',16,'Primario','EFD (2-4) ABC',6128,48,'Activo'),(15,5,'40112','5723894','572389','Reynaldo','Vidal','Saravia','71829314','PROF. EFD P-S','Maestro Normalista','1ra',16,'Primario','EDF (3-5-6) ABC',6130,72,'Activo'),(16,4,'40112','5737173','573717','Litto','Huanca','Condori','71829315','PROF. EMU P-S','Maestro Normalista','5ta',8,'Primario','EM (1-2-3) ABC',6132,64,'Activo'),(17,4,'40112','3057140','305714','Irineo','Antonio','Ibarra','71829316','PROF. EMU P-S','Maestro Normalista','0',31,'Primario','EM (3-4-5-6) 3B,5AB,ABC',6134,80,'Activo'),(18,3,'40112','3059576','305957','Maria Sandra G.','Cespedes','Camargo','71829317','PROF TEC TECNG','Maestro Normalista','M',31,'Primario','TT 1A,B,C-2A,B,C,3A,B,C,4AB,5B',6136,96,'Activo'),(19,2,'40112','2734665','273466','Elizabeth','Ignacio','Ramirez','71829318','ED.BASICA','Maestro Normalista','M',34,'Primario','MAEP 3° \"A\"',6138,88,'Activo'),(20,3,'40112','6603741','660374','Maria Cristina','Requena','Laime','71829319','PROF TEC TECNG','Maestro Normalista','4ta',8,'SEC.','TT (4-5-6) A-,A-C-A,B,C',6140,48,'Activo'),(21,2,'40112','2805607','280560','Maritza','Vasquez','Medina','71829320','ED.BASICA','Maestro Normalista','0',24,'Primario','MAEP 1° \"C\"',6142,88,'Activo'),(22,5,'40112','3512052','351205','Dayana Giomara','Sejas','Toro','71829321','PROF. EFD P-S','Maestro Normalista','M',24,'Primario','EFD 1 ABC',6144,24,'Activo'),(23,6,'40112','3089635','308963','Norma','Montaño','Siles','71829322','PROF. REL P-S','Maestro Normalista','M',26,'Primario','RVE (2-4-5-6) 4A,BC,6B,ABC',6148,80,'Activo'),(24,2,'40112','3094000','309400','Gimena','Mendoza','Flores','71829323','ED.BASICA','Maestro Normalista','M',24,'Primario','MAEP 5° \"C\"',6150,88,'Activo'),(25,8,'40112','4043254','404325','Iran Anacely','Flores','Melendres','71829324','OPERADOR DE COMP.','Técnico Medio','5ta',9,'Primario','Asis. Administrativo',6154,NULL,'Activo'),(26,6,'40112','3058121','305812','Gladis','Marca','Huanca','71829325','VER PRIM','Maestro Normalista','0',23,'Primario','RVE (1-3-6) ABC',6156,64,'Activo'),(27,2,'40112','3055961','305596','Rose Mary','Pérez','Quispe','71829326','ED.BASICA','Maestro Normalista','M',24,'Primario','MAEP 4° \"A\"',13492,88,'Activo'),(28,2,'40112','2738388','273838','Marina','Yucra','Chambi','71829327','ED.BASICA','Maestro Normalista','M',34,'Primario','MAEP 2° \"B\"',13506,88,'Activo'),(29,7,'40112','3073948','307394','Florentino','Marza','Martinez','71829328','C.JURIDICAS','Licenciatura','0',34,'Primario','Adm. - Secretario',13546,NULL,'Activo'),(30,9,'40112','5724094','572409','Rolando','Aguilar','Flores','71829329','Bachiller','Bachiller','s/c',1,'Primario','Portero',13548,NULL,'Activo'),(31,2,'40112','3066961','306696','Janisse Frida','Pérez','Luna','71829330','ED.BASICA','Maestro Normalista','M',26,'Primario','MAEP 1° \"A\"',21624,88,'Activo'),(32,2,'40111','4024582','402458','Silvia Rocio','Copacaba','Vergara','71829331','ED. INICIAL FAM COM','Maestro Normalista','5ta',8,'INICIAL','MAEI 2 SECC A',974,88,'Activo'),(33,2,'40111','2772939-1R','277293','Olga Ninfa','Guzman','Miranda','71829332','ED. INICIAL FAM COM','Maestro Normalista','M',33,'INICIAL','MAEI 2 SECC B',975,88,'Activo'),(34,2,'40111','3504898','350489','Cecilia Celia','Cayoja','Ninaja','71829333','ED. INICIAL FAM COM','Maestro Normalista','2da',20,'INICIAL','MAEI 1 SECC A',984,88,'Activo'),(35,2,'40111','3061199','306119','Eva Rudht','Challapa','Quechover','71829334','ED. INICIAL FAM COM','Maestro Normalista','M',28,'INICIAL','MAEI 1 SECC B',986,88,'Activo');


CREATE TABLE `t_horario` (
  `id_horario` int NOT NULL AUTO_INCREMENT,
  `id_turno` int NOT NULL,
  `dia_semana` varchar(12) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  `hora_entrada` time NOT NULL,
  `hora_salida` time NOT NULL,
  `vigencia_gestion` int NOT NULL,
  PRIMARY KEY (`id_horario`),
  KEY `fk_horario_turno` (`id_turno`),
  CONSTRAINT `fk_horario_turno` FOREIGN KEY (`id_turno`) REFERENCES `t_turno` (`id_turno`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

INSERT INTO `t_horario` VALUES (1,1,'Lunes','08:00:00','12:30:00',2026),(2,1,'Martes','08:00:00','12:30:00',2026),(3,1,'Miércoles','08:00:00','12:30:00',2026),(4,1,'Jueves','08:00:00','12:30:00',2026),(5,1,'Viernes','08:00:00','12:30:00',2026),(6,1,'Lunes','08:00:00','10:00:00',2026),(7,1,'Martes','09:30:00','12:30:00',2026),(8,1,'Jueves','08:00:00','11:15:00',2026),(9,1,'Viernes','10:15:00','12:30:00',2026),(10,1,'Lunes','08:45:00','11:15:00',2026),(11,1,'Martes','10:30:00','13:00:00',2026),(12,1,'Miércoles','08:00:00','10:00:00',2026),(13,1,'Jueves','09:30:00','10:30:00',2026),(14,1,'Viernes','09:30:00','12:00:00',2026),(15,1,'Martes','08:00:00','11:15:00',2026),(16,1,'Jueves','08:45:00','10:30:00',2026),(17,1,'Lunes','08:00:00','10:30:00',2026),(18,1,'Martes','11:00:00','12:30:00',2026),(19,2,'Lunes','14:00:00','18:30:00',2026),(20,2,'Lunes','14:00:00','18:30:00',2026),(21,2,'Martes','14:00:00','18:30:00',2026),(22,2,'Martes','14:00:00','18:30:00',2026),(23,2,'Miércoles','14:00:00','18:30:00',2026),(24,2,'Miércoles','14:00:00','18:30:00',2026),(25,2,'Jueves','14:00:00','18:30:00',2026),(26,2,'Jueves','14:00:00','18:30:00',2026),(27,2,'Viernes','14:00:00','18:30:00',2026),(28,2,'Viernes','14:00:00','18:30:00',2026),(29,1,'Lunes','07:45:00','12:30:00',2026),(30,1,'Martes','07:45:00','12:30:00',2026),(31,1,'Miércoles','07:45:00','12:30:00',2026),(32,1,'Jueves','07:45:00','12:30:00',2026);


CREATE TABLE `t_asignacion_horario` (
  `id_asignacion` int NOT NULL AUTO_INCREMENT,
  `id_personal` int NOT NULL,
  `id_horario` int NOT NULL,
  `estado` varchar(15) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL DEFAULT 'Activo',
  PRIMARY KEY (`id_asignacion`),
  KEY `fk_asig_personal` (`id_personal`),
  KEY `fk_asig_horario` (`id_horario`),
  CONSTRAINT `fk_asig_horario` FOREIGN KEY (`id_horario`) REFERENCES `t_horario` (`id_horario`),
  CONSTRAINT `fk_asig_personal` FOREIGN KEY (`id_personal`) REFERENCES `t_personal` (`id_personal`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

INSERT INTO `t_asignacion_horario` VALUES (1,1,1,'Inactivo'),(2,1,2,'Inactivo'),(3,1,3,'Inactivo'),(4,1,4,'Inactivo'),(5,1,5,'Inactivo'),(6,1,1,'Inactivo'),(7,1,2,'Inactivo'),(8,1,3,'Inactivo'),(9,1,4,'Inactivo'),(10,1,5,'Inactivo'),(11,1,6,'Inactivo'),(12,1,15,'Inactivo'),(13,1,8,'Inactivo'),(14,1,9,'Inactivo'),(35,30,1,'Inactivo'),(36,30,2,'Inactivo'),(37,30,3,'Inactivo'),(38,30,4,'Inactivo'),(39,30,5,'Inactivo'),(40,30,1,'Inactivo'),(41,30,2,'Inactivo'),(42,30,3,'Inactivo'),(43,30,4,'Inactivo'),(44,30,5,'Inactivo'),(45,6,1,'Inactivo'),(46,6,2,'Inactivo'),(47,6,3,'Inactivo'),(48,6,4,'Inactivo'),(49,6,5,'Inactivo'),(50,5,1,'Inactivo'),(51,5,2,'Inactivo'),(52,5,3,'Inactivo'),(53,5,4,'Inactivo'),(54,5,5,'Inactivo'),(55,17,1,'Inactivo'),(56,17,2,'Inactivo'),(57,17,3,'Inactivo'),(58,17,4,'Inactivo'),(59,17,5,'Inactivo'),(60,7,1,'Inactivo'),(61,7,2,'Inactivo'),(62,7,3,'Inactivo'),(63,7,4,'Inactivo'),(64,7,5,'Inactivo'),(65,9,1,'Inactivo'),(66,9,2,'Inactivo'),(67,9,3,'Inactivo'),(68,9,4,'Inactivo'),(69,9,5,'Inactivo'),(70,34,1,'Inactivo'),(71,34,2,'Inactivo'),(72,34,3,'Inactivo'),(73,34,4,'Inactivo'),(74,34,5,'Inactivo'),(75,18,1,'Inactivo'),(76,18,2,'Inactivo'),(77,18,3,'Inactivo'),(78,18,4,'Inactivo'),(79,18,5,'Inactivo'),(80,35,1,'Inactivo'),(81,35,2,'Inactivo'),(82,35,3,'Inactivo'),(83,35,4,'Inactivo'),(84,35,5,'Inactivo'),(85,32,1,'Inactivo'),(86,32,2,'Inactivo'),(87,32,3,'Inactivo'),(88,32,4,'Inactivo'),(89,32,5,'Inactivo'),(90,1,1,'Inactivo'),(91,1,2,'Inactivo'),(92,1,3,'Inactivo'),(93,1,4,'Inactivo'),(94,1,5,'Inactivo'),(95,8,1,'Inactivo'),(96,8,2,'Inactivo'),(97,8,3,'Inactivo'),(98,8,4,'Inactivo'),(99,8,5,'Inactivo'),(100,25,1,'Inactivo'),(101,25,2,'Inactivo'),(102,25,3,'Inactivo'),(103,25,4,'Inactivo'),(104,25,5,'Inactivo'),(105,3,1,'Inactivo'),(106,3,2,'Inactivo'),(107,3,3,'Inactivo'),(108,3,4,'Inactivo'),(109,3,5,'Inactivo'),(110,33,1,'Inactivo'),(111,33,2,'Inactivo'),(112,33,3,'Inactivo'),(113,33,4,'Inactivo'),(114,33,5,'Inactivo'),(115,16,1,'Inactivo'),(116,16,2,'Inactivo'),(117,16,3,'Inactivo'),(118,16,4,'Inactivo'),(119,16,5,'Inactivo'),(120,13,1,'Inactivo'),(121,13,2,'Inactivo'),(122,13,3,'Inactivo'),(123,13,4,'Inactivo'),(124,13,5,'Inactivo'),(125,19,1,'Inactivo'),(126,19,2,'Inactivo'),(127,19,3,'Inactivo'),(128,19,4,'Inactivo'),(129,19,5,'Inactivo'),(130,2,1,'Inactivo'),(131,2,2,'Inactivo'),(132,2,3,'Inactivo'),(133,2,4,'Inactivo'),(134,2,5,'Inactivo'),(135,26,1,'Inactivo'),(136,26,2,'Inactivo'),(137,26,3,'Inactivo'),(138,26,4,'Inactivo'),(139,26,5,'Inactivo'),(140,29,1,'Inactivo'),(141,29,2,'Inactivo'),(142,29,3,'Inactivo'),(143,29,4,'Inactivo'),(144,29,5,'Inactivo'),(145,24,1,'Inactivo'),(146,24,2,'Inactivo'),(147,24,3,'Inactivo'),(148,24,4,'Inactivo'),(149,24,5,'Inactivo'),(150,23,1,'Inactivo'),(151,23,2,'Inactivo'),(152,23,3,'Inactivo'),(153,23,4,'Inactivo'),(154,23,5,'Inactivo'),(155,4,1,'Inactivo'),(156,4,2,'Inactivo'),(157,4,3,'Inactivo'),(158,4,4,'Inactivo'),(159,4,5,'Inactivo'),(160,11,1,'Inactivo'),(161,11,2,'Inactivo'),(162,11,3,'Inactivo'),(163,11,4,'Inactivo'),(164,11,5,'Inactivo'),(165,12,1,'Inactivo'),(166,12,2,'Inactivo'),(167,12,3,'Inactivo'),(168,12,4,'Inactivo'),(169,12,5,'Inactivo'),(170,10,1,'Inactivo'),(171,10,2,'Inactivo'),(172,10,3,'Inactivo'),(173,10,4,'Inactivo'),(174,10,5,'Inactivo'),(175,31,1,'Inactivo'),(176,31,2,'Inactivo'),(177,31,3,'Inactivo'),(178,31,4,'Inactivo'),(179,31,5,'Inactivo'),(180,14,1,'Inactivo'),(181,14,2,'Inactivo'),(182,14,3,'Inactivo'),(183,14,4,'Inactivo'),(184,14,5,'Inactivo'),(185,27,1,'Inactivo'),(186,27,2,'Inactivo'),(187,27,3,'Inactivo'),(188,27,4,'Inactivo'),(189,27,5,'Inactivo'),(190,20,1,'Inactivo'),(191,20,2,'Inactivo'),(192,20,3,'Inactivo'),(193,20,4,'Inactivo'),(194,20,5,'Inactivo'),(195,22,1,'Inactivo'),(196,22,2,'Inactivo'),(197,22,3,'Inactivo'),(198,22,4,'Inactivo'),(199,22,5,'Inactivo'),(200,21,1,'Inactivo'),(201,21,2,'Inactivo'),(202,21,3,'Inactivo'),(203,21,4,'Inactivo'),(204,21,5,'Inactivo'),(205,15,1,'Inactivo'),(206,15,2,'Inactivo'),(207,15,3,'Inactivo'),(208,15,4,'Inactivo'),(209,15,5,'Inactivo'),(210,28,1,'Inactivo'),(211,28,2,'Inactivo'),(212,28,3,'Inactivo'),(213,28,4,'Inactivo'),(214,28,5,'Inactivo'),(215,30,1,'Activo'),(216,30,2,'Activo'),(217,30,3,'Activo'),(218,30,4,'Activo'),(219,30,5,'Activo'),(220,6,1,'Activo'),(221,6,2,'Activo'),(222,6,3,'Activo'),(223,6,4,'Activo'),(224,6,5,'Activo'),(225,5,1,'Activo'),(226,5,2,'Activo'),(227,5,3,'Activo'),(228,5,4,'Activo'),(229,5,5,'Activo'),(230,17,1,'Activo'),(231,17,2,'Activo'),(232,17,3,'Activo'),(233,17,4,'Activo'),(234,17,5,'Activo'),(235,7,1,'Activo'),(236,7,2,'Activo'),(237,7,3,'Activo'),(238,7,4,'Activo'),(239,7,5,'Activo'),(240,9,1,'Activo'),(241,9,2,'Activo'),(242,9,3,'Activo'),(243,9,4,'Activo'),(244,9,5,'Activo'),(245,34,1,'Activo'),(246,34,2,'Activo'),(247,34,3,'Activo'),(248,34,4,'Activo'),(249,34,5,'Activo'),(250,18,1,'Activo'),(251,18,2,'Activo'),(252,18,3,'Activo'),(253,18,4,'Activo'),(254,18,5,'Activo'),(255,35,1,'Activo'),(256,35,2,'Activo'),(257,35,3,'Activo'),(258,35,4,'Activo'),(259,35,5,'Activo'),(260,32,1,'Activo'),(261,32,2,'Activo'),(262,32,3,'Activo'),(263,32,4,'Activo'),(264,32,5,'Activo'),(265,1,1,'Activo'),(266,1,2,'Activo'),(267,1,3,'Activo'),(268,1,4,'Activo'),(269,1,5,'Activo'),(270,8,1,'Activo'),(271,8,2,'Activo'),(272,8,3,'Activo'),(273,8,4,'Activo'),(274,8,5,'Activo'),(275,25,1,'Activo'),(276,25,2,'Activo'),(277,25,3,'Activo'),(278,25,4,'Activo'),(279,25,5,'Activo'),(280,3,1,'Activo'),(281,3,2,'Activo'),(282,3,3,'Activo'),(283,3,4,'Activo'),(284,3,5,'Activo'),(285,33,1,'Activo'),(286,33,2,'Activo'),(287,33,3,'Activo'),(288,33,4,'Activo'),(289,33,5,'Activo'),(290,16,1,'Activo'),(291,16,2,'Activo'),(292,16,3,'Activo'),(293,16,4,'Activo'),(294,16,5,'Activo'),(295,13,1,'Activo'),(296,13,2,'Activo'),(297,13,3,'Activo'),(298,13,4,'Activo'),(299,13,5,'Activo'),(300,19,1,'Activo'),(301,19,2,'Activo'),(302,19,3,'Activo'),(303,19,4,'Activo'),(304,19,5,'Activo'),(305,2,1,'Activo'),(306,2,2,'Activo'),(307,2,3,'Activo'),(308,2,4,'Activo'),(309,2,5,'Activo'),(310,26,1,'Activo'),(311,26,2,'Activo'),(312,26,3,'Activo'),(313,26,4,'Activo'),(314,26,5,'Activo'),(315,29,1,'Activo'),(316,29,2,'Activo'),(317,29,3,'Activo'),(318,29,4,'Activo'),(319,29,5,'Activo'),(320,24,1,'Activo'),(321,24,2,'Activo'),(322,24,3,'Activo'),(323,24,4,'Activo'),(324,24,5,'Activo'),(325,23,1,'Activo'),(326,23,2,'Activo'),(327,23,3,'Activo'),(328,23,4,'Activo'),(329,23,5,'Activo'),(330,4,1,'Activo'),(331,4,2,'Activo'),(332,4,3,'Activo'),(333,4,4,'Activo'),(334,4,5,'Activo'),(335,11,1,'Activo'),(336,11,2,'Activo'),(337,11,3,'Activo'),(338,11,4,'Activo'),(339,11,5,'Activo'),(340,12,1,'Activo'),(341,12,2,'Activo'),(342,12,3,'Activo'),(343,12,4,'Activo'),(344,12,5,'Activo'),(345,10,1,'Activo'),(346,10,2,'Activo'),(347,10,3,'Activo'),(348,10,4,'Activo'),(349,10,5,'Activo'),(350,31,1,'Activo'),(351,31,2,'Activo'),(352,31,3,'Activo'),(353,31,4,'Activo'),(354,31,5,'Activo'),(355,14,1,'Activo'),(356,14,2,'Activo'),(357,14,3,'Activo'),(358,14,4,'Activo'),(359,14,5,'Activo'),(360,27,1,'Activo'),(361,27,2,'Activo'),(362,27,3,'Activo'),(363,27,4,'Activo'),(364,27,5,'Activo'),(365,20,1,'Activo'),(366,20,2,'Activo'),(367,20,3,'Activo'),(368,20,4,'Activo'),(369,20,5,'Activo'),(370,22,1,'Activo'),(371,22,2,'Activo'),(372,22,3,'Activo'),(373,22,4,'Activo'),(374,22,5,'Activo'),(375,21,1,'Activo'),(376,21,2,'Activo'),(377,21,3,'Activo'),(378,21,4,'Activo'),(379,21,5,'Activo'),(380,15,1,'Activo'),(381,15,2,'Activo'),(382,15,3,'Activo'),(383,15,4,'Activo'),(384,15,5,'Activo'),(385,28,1,'Activo'),(386,28,2,'Activo'),(387,28,3,'Activo'),(388,28,4,'Activo'),(389,28,5,'Activo');


CREATE TABLE `t_huella_biometrica` (
  `id_huella` int NOT NULL AUTO_INCREMENT,
  `id_personal` int NOT NULL,
  `numero_dedo` int NOT NULL,
  `plantilla_fmd` mediumtext NULL,
  `calidad_muestra` int NOT NULL DEFAULT '100',
  `fecha_registro` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_huella`),
  UNIQUE KEY `uk_personal_dedo` (`id_personal`,`numero_dedo`),
  CONSTRAINT `fk_huella_personal` FOREIGN KEY (`id_personal`) REFERENCES `t_personal` (`id_personal`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

INSERT INTO `t_huella_biometrica` (`id_huella`, `id_personal`, `numero_dedo`, `plantilla_fmd`, `calidad_muestra`, `fecha_registro`) VALUES
(1, 1, 2, 'SIMULATED_FMD_DP4500_TEMPLATE_1', 100, '2026-10-18 10:00:00'),
(2, 2, 2, 'SIMULATED_FMD_DP4500_TEMPLATE_2', 100, '2026-10-18 10:15:00'),
(3, 30, 2, 'SIMULATED_FMD_DP4500_TEMPLATE_30', 100, '2026-10-18 10:30:00');

UPDATE `t_personal` SET `huellas` = 1, `tiene_huella` = 1 WHERE `id_personal` IN (1, 2, 30);


CREATE TABLE `t_asistencia` (
  `id_asistencia` int NOT NULL AUTO_INCREMENT,
  `id_personal` int NOT NULL,
  `id_horario` int DEFAULT NULL,
  `fecha` date NOT NULL,
  `hora_marcada` time NOT NULL,
  `tipo_marca` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  `minutos_atraso` int NOT NULL DEFAULT '0',
  `estado_asistencia` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  `observaciones` text CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci,
  PRIMARY KEY (`id_asistencia`),
  UNIQUE KEY `uq_personal_fecha_tipo` (`id_personal`,`fecha`,`tipo_marca`),
  KEY `fk_asistencia_horario` (`id_horario`),
  KEY `fk_asistencia_personal` (`id_personal`),
  CONSTRAINT `fk_asistencia_horario` FOREIGN KEY (`id_horario`) REFERENCES `t_horario` (`id_horario`),
  CONSTRAINT `fk_asistencia_personal` FOREIGN KEY (`id_personal`) REFERENCES `t_personal` (`id_personal`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

INSERT INTO `t_asistencia` VALUES (19,1,6,'2026-09-28','08:04:00','Entrada',0,'Puntual','Ingreso puntual (08:00, tolerancia: 5 min)'),(20,1,15,'2026-09-29','08:08:00','Entrada',3,'Justificado','Atraso de 3 min excediendo tolerancia (08:05, oficial: 08:00) | Justificado: consulta medica'),(21,1,8,'2026-10-01','08:05:00','Entrada',0,'Puntual','Ingreso puntual (08:00, tolerancia: 5 min)'),(24,30,1,'2026-10-19','08:02:34','Entrada',0,'Puntual','Ingreso puntual (08:00, tolerancia: 5 min)');


CREATE TABLE `t_justificacion` (
  `id_justificacion` int NOT NULL AUTO_INCREMENT,
  `id_personal` int NOT NULL,
  `id_tipo_justificacion` int NOT NULL,
  `motivo` varchar(150) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  `fecha_inicio` date NOT NULL,
  `fecha_fin` date NOT NULL,
  `estado_aprobacion` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL DEFAULT 'Pendiente',
  `documento_adjunto` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT NULL,
  PRIMARY KEY (`id_justificacion`),
  KEY `fk_justificacion_personal` (`id_personal`),
  KEY `fk_justificacion_tipo` (`id_tipo_justificacion`),
  CONSTRAINT `fk_justificacion_personal` FOREIGN KEY (`id_personal`) REFERENCES `t_personal` (`id_personal`),
  CONSTRAINT `fk_justificacion_tipo` FOREIGN KEY (`id_tipo_justificacion`) REFERENCES `t_tipo_justificacion` (`id_tipo_justificacion`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

INSERT INTO `t_justificacion` VALUES (1,1,5,'consulta medica','2026-09-29','2026-09-29','Aprobado','JUST_1_20261010215020_60a814.jpg');


CREATE TABLE `t_usuario` (
  `id_usuario` int NOT NULL AUTO_INCREMENT,
  `id_personal` int NOT NULL,
  `id_rol` int NOT NULL,
  `nombre_usuario` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  `contrasena` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  `salt` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  `estado` varchar(15) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL DEFAULT 'Activo',
  `ultimo_acceso` datetime DEFAULT NULL,
  PRIMARY KEY (`id_usuario`),
  UNIQUE KEY `id_personal` (`id_personal`),
  UNIQUE KEY `nombre_usuario` (`nombre_usuario`),
  KEY `fk_usuario_rol` (`id_rol`),
  CONSTRAINT `fk_usuario_personal` FOREIGN KEY (`id_personal`) REFERENCES `t_personal` (`id_personal`),
  CONSTRAINT `fk_usuario_rol` FOREIGN KEY (`id_rol`) REFERENCES `t_rol` (`id_rol`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

INSERT INTO `t_usuario` (`id_usuario`, `id_personal`, `id_rol`, `nombre_usuario`, `contrasena`, `salt`, `estado`, `ultimo_acceso`) VALUES 
(1, 1, 1, 'directora', '6b461c2a65933e1e284d02d10b0edaa5a82363c3cf4e6df28c60d1d5aa00ad84', 'Sanjines#2026*Salt', 'Activo', NOW()),
(2, 29, 2, 'secretaria', '6b461c2a65933e1e284d02d10b0edaa5a82363c3cf4e6df28c60d1d5aa00ad84', 'Sanjines#2026*Salt', 'Activo', NOW()),
(3, 25, 3, 'admin', '6b461c2a65933e1e284d02d10b0edaa5a82363c3cf4e6df28c60d1d5aa00ad84', 'Sanjines#2026*Salt', 'Activo', NOW()),
(4, 2, 4, 'docente', '6b461c2a65933e1e284d02d10b0edaa5a82363c3cf4e6df28c60d1d5aa00ad84', 'Sanjines#2026*Salt', 'Activo', NOW());


CREATE TABLE `t_auditoria` (
  `id_auditoria` int NOT NULL AUTO_INCREMENT,
  `id_usuario` int NOT NULL,
  `modulo` varchar(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  `accion` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  `descripcion` text CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  `fecha_hora` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_auditoria`),
  KEY `fk_auditoria_usuario` (`id_usuario`),
  CONSTRAINT `fk_auditoria_usuario` FOREIGN KEY (`id_usuario`) REFERENCES `t_usuario` (`id_usuario`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

INSERT INTO `t_auditoria` VALUES (1,1,'Gestión de Personal','INSERT','Registro de funcionario: Requena Laime Maria Cristina (CI: 3525140, RDA: 41021)','2026-09-28 15:54:37'),(2,1,'Gestión de Personal','UPDATE','Modificación de datos: Requena Laime Maria Cristina (ID: 5, CI: 3525140)','2026-09-28 16:10:41'),(3,1,'Gestión de Personal','UPDATE','Modificación de Espada Chumacero Ruth (CI: 3524581) -> Ítem: \'6108\' -> \'6109\'; Celular: \'72345678\' -> \'74345678\'','2026-09-28 16:20:37'),(4,1,'Gestión de Personal','UPDATE','Modificación de Mamani Choque Carlos Alberto -> Modificación desde interfaz','2026-09-28 18:30:56'),(5,1,'Gestión de Personal','INSERT','Nuevo registro: Flores Quispe Miriam Roxana (CI: 5938210, RDA: 3948201)','2026-09-28 18:56:05'),(6,1,'Gestión de Personal','INSERT','Nuevo registro: Torrez Gomez Juan Carlos (CI: 4091823, RDA: 1829304)','2026-09-28 18:56:47'),(7,1,'Gestión de Personal','UPDATE','Modificación de Mamani Choque Carlos Alberto -> Celular: \'75849302\' -> \'75855110\'; Horas: \'96\' -> \'80\'','2026-09-28 18:58:01'),(8,1,'Gestión de Personal','UPDATE','Baja lógica aplicada a: Torrez Gomez Juan Carlos (ID: 11)','2026-09-28 18:59:11'),(9,1,'Gestión de Personal','INSERT','Enrolamiento biométrico de huella (Dedo: Índice Derecho) para: Espada Chumacero Ruth (ID: 2)','2026-09-28 22:11:30'),(10,1,'Gestión de Personal','INSERT','Enrolamiento de nueva huella biométrica (Dedo: Medio Derecho) para: Espada Chumacero Ruth','2026-09-28 22:22:34'),(11,1,'Gestión de Personal','INSERT','Enrolamiento de nueva huella biométrica (Dedo: Anular Derecho) para: Espada Chumacero Ruth','2026-09-28 22:24:37'),(12,1,'Gestión de Personal','UPDATE','Renovación de huella biométrica (Dedo: Índice Derecho) para: Espada Chumacero Ruth','2026-09-28 22:25:43'),(13,1,'Gestión de Personal','DELETE','Eliminación de huella biométrica (Dedo: Anular Derecho) para: Espada Chumacero Ruth (ID: 2)','2026-09-28 22:37:55'),(14,1,'Gestión de Personal','INSERT','Enrolamiento de huella biométrica (Dedo: Pulgar Derecho) para: Espada Chumacero Ruth','2026-09-28 22:41:09'),(15,1,'Gestión de Personal','INSERT','Nuevo registro: mejia ely  (CI: 3113221, RDA: 123)','2026-09-29 15:07:31'),(16,1,'Gestión de Personal','INSERT','Enrolamiento de huella biométrica (Dedo: Índice Derecho) para: mejia ely','2026-09-29 15:09:50'),(17,1,'Asignación de Horarios','INSERT','Asignación de horario para Cortez Choque Betty: Turno Mañana (08:00 - 12:30), Días [Lunes, Martes, Miércoles, Jueves, Viernes], Gestión 2026','2026-10-03 19:03:03'),(18,1,'Asignación de Horarios','UPDATE','Desasignación de horario de Cortez Choque Betty para los días [Lunes, Martes, Miércoles, Jueves, Viernes], Gestión 2026','2026-10-03 19:03:03'),(19,1,'Asignación de Horarios','INSERT','Asignación de horario para Cortez Choque Betty: Turno Mañana (08:00 - 12:30), Días [Lunes, Martes, Miércoles, Jueves, Viernes], Gestión 2026','2026-10-03 19:37:24'),(20,1,'Asignación de Horarios','UPDATE','Desasignación de horario de Cortez Choque Betty para los días [Lunes, Martes, Miércoles, Jueves, Viernes], Gestión 2026','2026-10-03 19:37:24'),(21,1,'Asignación de Horarios','INSERT','Asignación semanal pedagógica para Cortez Choque Betty: [Lunes: 08:00-10:00; Martes: 09:30-12:30; Miércoles: Libre; Jueves: 08:00-11:15; Viernes: 10:15-12:30], Gestión 2026','2026-10-03 19:42:18'),(22,1,'Asignación de Horarios','INSERT','Asignación semanal pedagógica para Espada Chumacero Ruth: [Lunes: 08:45-11:15; Martes: 10:30-13:00; Miércoles: 08:00-10:00; Jueves: 09:30-10:30; Viernes: 09:30-12:00], Gestión 2026','2026-10-03 20:47:26'),(23,1,'Asignación de Horarios','INSERT','Asignación semanal pedagógica para Requena Laime Maria Cristina: [Lunes: 08:00-12:30; Martes: 08:00-12:30; Miércoles: 08:00-12:30; Jueves: 08:00-12:30; Viernes: 08:00-12:30], Gestión 2026','2026-10-03 20:50:24'),(24,1,'Asignación de Horarios','INSERT','Asignación semanal pedagógica para Espada Chumacero Ruth: [Lunes: 08:45-11:15; Martes: 10:30-13:00; Miércoles: 08:00-10:00; Jueves: 09:30-10:30; Viernes: Libre], Gestión 2026','2026-10-03 20:58:38'),(25,1,'Gestión de Personal','UPDATE','Baja lógica aplicada a: Requena Laime Maria Cristina (ID: 5)','2026-10-03 21:00:14'),(26,1,'Gestión de Personal','UPDATE','Modificación de Requena Laime Maria Cristina -> Estado: \'Baja\' -> \'Activo\'','2026-10-03 21:00:39'),(27,1,'Asignación de Horarios','UPDATE','Modificación de horario para Cortez Choque Betty: Martes: 09:30 a 12:30 -> 08:00 a 11:15, Gestión 2026','2026-10-03 21:10:01'),(28,1,'Asignación de Horarios','UPDATE','Modificación de horario para Espada Chumacero Ruth: Jueves: 09:30-10:30 -> 08:45-10:30, Gestión 2026','2026-10-03 21:13:15'),(31,1,'Gestión de Personal','INSERT','Enrolamiento de huella biométrica (Dedo: Índice Izquierdo) para: Flores Quispe Miriam Roxana','2026-10-03 21:46:12'),(34,1,'Gestión de Personal','DELETE','Eliminación de huella biométrica (Dedo: Índice Izquierdo) para: Flores Quispe Miriam Roxana (ID: 10)','2026-10-03 22:40:33'),(35,1,'Gestión de Personal','INSERT','Enrolamiento de huella biométrica (Dedo: Índice Izquierdo) para: Requena Laime Maria Cristina','2026-10-03 22:41:17'),(36,1,'Gestión de Personal','INSERT','Enrolamiento de huella biométrica (Dedo: Medio Izquierdo) para: Requena Laime Maria Cristina','2026-10-03 22:41:37'),(37,1,'Asignación de Horarios','INSERT','Asignación semanal pedagógica para mejia ely: [Lunes: 08:00-10:30; Martes: 11:00-12:30; Miércoles: Libre; Jueves: Libre; Viernes: Libre], Gestión 2026','2026-10-06 15:18:13'),(38,1,'Justificaciones y Licencias','INSERT','Registro de justificación #1 (ID Funcionario: 1) del 2026-09-29 al 2026-09-29. Estado: Pendiente. Motivo: consulta medica','2026-10-10 21:50:21'),(39,1,'Justificaciones y Licencias','UPDATE','Cambio de estado en justificación #1 a \'Aprobado\'. Funcionario ID: 1.','2026-10-10 21:50:41'),(40,1,'Justificaciones y Licencias','INSERT','Registro de justificación #2 (ID Funcionario: 5) del 2026-09-29 al 2026-09-29. Estado: Pendiente. Motivo: consulta medica general','2026-10-10 22:18:32'),(41,1,'Justificaciones y Licencias','UPDATE','Cambio de estado en justificación #2 a \'Aprobado\'. Funcionario ID: 5.','2026-10-10 22:18:37'),(42,1,'Asignación de Horarios','INSERT','Asignación semanal pedagógica para Mamani Choque Carlos Alberto: [Lunes: 07:45-12:30; Martes: 07:45-12:30; Miércoles: 07:45-12:30; Jueves: 07:45-12:30; Viernes: Libre], Gestión 2026','2026-10-13 15:14:59'),(43,1,'Gestión de Personal','INSERT','Enrolamiento de huella biométrica (Dedo: Pulgar Derecho) para: Mamani Choque Carlos Alberto','2026-10-13 15:16:12'),(44,1,'Justificaciones y Licencias','INSERT','Registro de justificación #3 (ID Funcionario: 12) del 2026-10-13 al 2026-10-13. Estado: Pendiente. Motivo: licencia medica','2026-10-13 15:59:37'),(45,1,'Justificaciones y Licencias','UPDATE','Cambio de estado en justificación #3 a \'Aprobado\'. Funcionario ID: 12.','2026-10-13 16:00:06'),(46,1,'Gestión de Personal','UPDATE','Modificación de Pérez Gómez Juan Carlos -> Categoría: \'3ra\' -> \'2da\'; Años Serv.: \'12\' -> \'15\'; Asignatura/Grado: \'MAEP 3° \"B\"\' -> \'MAEP 4° \"A\"\'','2026-10-17 18:59:30'),(47,1,'Gestión de Personal','INSERT','Enrolamiento de huella biométrica (Dedo: Índice Derecho) para: Aguilar Flores Rolando','2026-10-18 21:22:41'),(48,1,'Gestión de Personal','INSERT','Enrolamiento de huella biométrica (Dedo: Medio Derecho) para: Aguilar Flores Rolando','2026-10-18 21:22:59'),(49,1,'Gestión de Personal','INSERT','Enrolamiento de huella biométrica (Dedo: Pulgar Derecho) para: Aguilar Flores Rolando','2026-10-18 21:23:17'),(50,1,'Asignación de Horarios','INSERT','Asignación semanal pedagógica para Aguilar Flores Rolando: [Lunes: 08:00-12:30; Martes: 08:00-12:30; Miércoles: 08:00-12:30; Jueves: 08:00-12:30; Viernes: 08:00-12:30], Gestión 2026','2026-10-18 21:35:09'),(51,1,'Seguridad y Usuarios','INSERT','Creación de usuario \'secretario_qa\' para personal ID 30 con rol ID 2','2026-11-02 15:56:55'),(52,1,'Seguridad y Usuarios','UPDATE','Cambio de estado del usuario \'secretario_qa\' (ID 3) a \'Inactivo\'','2026-11-02 15:56:55'),(53,1,'Seguridad y Usuarios','UPDATE','Cambio de estado del usuario \'secretario_qa\' (ID 3) a \'Activo\'','2026-11-02 15:56:55'),(54,1,'Seguridad y Usuarios','PASSWORD_RESET','Restablecimiento de contraseña para el usuario \'secretario_qa\' (ID 3)','2026-11-02 15:56:55'),(55,1,'Autenticación','LOGIN','Inicio de sesión exitoso del usuario \'admin\' (Directora)','2026-11-02 16:00:01'),(56,1,'Asignación de Horarios','INSERT','Asignación masiva semanal aplicada a 35 funcionario(s) activos, Gestión 2026','2026-11-02 16:10:37'),(57,1,'Asignación de Horarios','INSERT','Asignación masiva semanal aplicada a 35 funcionario(s) activos, Gestión 2026','2026-11-02 16:21:42'),(58,1,'Seguridad y Respaldo','RESTORE','Restauración de base de datos desde: \'backup_sanjines_20261102_162716.sql\'','2026-11-02 16:27:18'),(59,1,'Autenticación','LOGIN','Inicio de sesión exitoso del usuario \'admin\' (Directora)','2026-11-02 16:29:42'),(60,1,'Seguridad y Respaldo','BACKUP','Generación de copia de seguridad: \'backup_sanjines_20261102_163035.sql\' (51.699 bytes)','2026-11-02 16:30:36'),(61,1,'Autenticación','LOGIN','Inicio de sesión exitoso del usuario \'admin\' (Directora)','2026-11-02 22:21:19');

