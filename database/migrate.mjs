import fs from 'node:fs';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

console.log('--- LEYENDO SCRIPT DUMP DE ESCRITORIO ---');
const rawDump = fs.readFileSync('../script_contenido_BD/bd_asistencia_sanjines.sql', 'utf8');

let sql = '';
sql += '-- =============================================================================\n';
sql += '-- SISTEMA WEB BIOCHECK SANJINÉS - BASE DE DATOS OFICIAL\n';
sql += '-- Unidad Educativa José Ignacio de Sanjinés 1 - Oruro, Bolivia\n';
sql += '-- Esquema: bd_biocheck_web_sanjines (Totalmente sincronizado con datos reales)\n';
sql += '-- Generado a partir del script oficial de escritorio sin errores de codificación\n';
sql += '-- =============================================================================\n\n';

sql += 'CREATE DATABASE IF NOT EXISTS `bd_biocheck_web_sanjines`\n';
sql += '  CHARACTER SET utf8mb4\n';
sql += '  COLLATE utf8mb4_spanish_ci;\n\n';

sql += 'USE `bd_biocheck_web_sanjines`;\n\n';

sql += 'SET FOREIGN_KEY_CHECKS = 0;\n';
sql += 'DROP TABLE IF EXISTS `t_asignacion_horario`;\n';
sql += 'DROP TABLE IF EXISTS `t_asistencia`;\n';
sql += 'DROP TABLE IF EXISTS `t_auditoria`;\n';
sql += 'DROP TABLE IF EXISTS `t_cargo`;\n';
sql += 'DROP TABLE IF EXISTS `t_horario`;\n';
sql += 'DROP TABLE IF EXISTS `t_huella_biometrica`;\n';
sql += 'DROP TABLE IF EXISTS `t_justificacion`;\n';
sql += 'DROP TABLE IF EXISTS `t_personal`;\n';
sql += 'DROP TABLE IF EXISTS `t_rol`;\n';
sql += 'DROP TABLE IF EXISTS `t_tipo_justificacion`;\n';
sql += 'DROP TABLE IF EXISTS `t_turno`;\n';
sql += 'DROP TABLE IF EXISTS `t_usuario`;\n';
sql += 'SET FOREIGN_KEY_CHECKS = 1;\n\n';

// 1. t_cargo
sql += `
CREATE TABLE \`t_cargo\` (
  \`id_cargo\` int NOT NULL AUTO_INCREMENT,
  \`codigo_cargo\` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT NULL,
  \`nombre_cargo\` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  \`tipo_personal\` varchar(25) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  PRIMARY KEY (\`id_cargo\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

INSERT INTO \`t_cargo\` VALUES 
(1,'4020','Director(a)','Administrativo'),
(2,'4064','Docente de Aula','Docente'),
(3,'4036','Técnica Tecnológica','Docente'),
(4,'4032','Educación Musical','Docente'),
(5,'4028','Educación Física y Deportes','Docente'),
(6,'4057','Valores, Espiritualidad y Religiones','Docente'),
(7,'4080','Secretario(a)','Administrativo'),
(8,'4081','Regente','Administrativo'),
(9,'4083','Portero(a)','Administrativo');
\n`;

// 2. t_rol
sql += `
CREATE TABLE \`t_rol\` (
  \`id_rol\` int NOT NULL AUTO_INCREMENT,
  \`nombre_rol\` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  \`descripcion\` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT NULL,
  PRIMARY KEY (\`id_rol\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

INSERT INTO \`t_rol\` VALUES 
(1,'Directora','Acceso administrativo total al sistema'),
(2,'Secretario','Control operativo de asistencia y registro de personal'),
(3,'Administrador','Configuración técnica y gestión del sistema'),
(4,'Docente','Consulta de marcaciones y trámites de licencias');
\n`;

// 3. t_turno
sql += `
CREATE TABLE \`t_turno\` (
  \`id_turno\` int NOT NULL AUTO_INCREMENT,
  \`nombre_turno\` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  \`tolerancia_minutos\` int NOT NULL DEFAULT '5',
  PRIMARY KEY (\`id_turno\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

INSERT INTO \`t_turno\` VALUES 
(1,'Mañana',5),
(2,'Tarde',5);
\n`;

// 4. t_tipo_justificacion
sql += `
CREATE TABLE \`t_tipo_justificacion\` (
  \`id_tipo_justificacion\` int NOT NULL AUTO_INCREMENT,
  \`nombre_tipo\` varchar(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  \`requiere_adjunto\` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (\`id_tipo_justificacion\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

INSERT INTO \`t_tipo_justificacion\` VALUES 
(1,'Licencia Médica',1),
(2,'Comisión Oficial',1),
(3,'Duelo Familiar',1),
(4,'Permiso Particular',0),
(5,'Capacitación Institucional',1);
\n`;

// 5. t_personal
sql += `
CREATE TABLE \`t_personal\` (
  \`id_personal\` int NOT NULL AUTO_INCREMENT,
  \`id_cargo\` int NOT NULL,
  \`servicio\` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT '40112',
  \`ci\` varchar(15) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  \`rda\` varchar(15) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  \`nombres\` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  \`apellido_paterno\` varchar(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  \`apellido_materno\` varchar(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT NULL,
  \`celular\` varchar(15) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT NULL,
  \`especialidad\` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT NULL,
  \`formacion\` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT 'Maestro Normalista',
  \`categoria\` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT '0',
  \`anos_servicio\` int DEFAULT '0',
  \`nivel\` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT 'Primario',
  \`asignatura_grado\` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT NULL,
  \`item\` int DEFAULT NULL,
  \`carga_horaria\` int DEFAULT NULL,
  \`estado_laboral\` varchar(15) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL DEFAULT 'Activo',
  \`huellas\` int DEFAULT '0',
  \`tiene_huella\` tinyint(1) DEFAULT '0',
  PRIMARY KEY (\`id_personal\`),
  UNIQUE KEY \`ci\` (\`ci\`),
  UNIQUE KEY \`rda\` (\`rda\`),
  KEY \`fk_personal_cargo\` (\`id_cargo\`),
  CONSTRAINT \`fk_personal_cargo\` FOREIGN KEY (\`id_cargo\`) REFERENCES \`t_cargo\` (\`id_cargo\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;
\n`;

const pLine = rawDump.split(/\r?\n/).find(l => l.startsWith('INSERT INTO `t_personal`'));
const pValues = pLine.substring(pLine.indexOf('VALUES') + 6).trim().replace(/;$/, '');
sql += `INSERT INTO \`t_personal\` (\`id_personal\`, \`id_cargo\`, \`servicio\`, \`ci\`, \`rda\`, \`nombres\`, \`apellido_paterno\`, \`apellido_materno\`, \`celular\`, \`especialidad\`, \`formacion\`, \`categoria\`, \`anos_servicio\`, \`nivel\`, \`asignatura_grado\`, \`item\`, \`carga_horaria\`, \`estado_laboral\`) VALUES \n${pValues};\n\n`;

// 6. t_horario
sql += `
CREATE TABLE \`t_horario\` (
  \`id_horario\` int NOT NULL AUTO_INCREMENT,
  \`id_turno\` int NOT NULL,
  \`dia_semana\` varchar(12) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  \`hora_entrada\` time NOT NULL,
  \`hora_salida\` time NOT NULL,
  \`vigencia_gestion\` int NOT NULL,
  PRIMARY KEY (\`id_horario\`),
  KEY \`fk_horario_turno\` (\`id_turno\`),
  CONSTRAINT \`fk_horario_turno\` FOREIGN KEY (\`id_turno\`) REFERENCES \`t_turno\` (\`id_turno\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;
\n`;
const hLine = rawDump.split(/\r?\n/).find(l => l.startsWith('INSERT INTO `t_horario`'));
if (hLine) sql += `${hLine}\n\n`;

// 7. t_asignacion_horario
sql += `
CREATE TABLE \`t_asignacion_horario\` (
  \`id_asignacion\` int NOT NULL AUTO_INCREMENT,
  \`id_personal\` int NOT NULL,
  \`id_horario\` int NOT NULL,
  \`estado\` varchar(15) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL DEFAULT 'Activo',
  PRIMARY KEY (\`id_asignacion\`),
  KEY \`fk_asig_personal\` (\`id_personal\`),
  KEY \`fk_asig_horario\` (\`id_horario\`),
  CONSTRAINT \`fk_asig_horario\` FOREIGN KEY (\`id_horario\`) REFERENCES \`t_horario\` (\`id_horario\`),
  CONSTRAINT \`fk_asig_personal\` FOREIGN KEY (\`id_personal\`) REFERENCES \`t_personal\` (\`id_personal\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;
\n`;
const asigLine = rawDump.split(/\r?\n/).find(l => l.startsWith('INSERT INTO `t_asignacion_horario`'));
if (asigLine) sql += `${asigLine}\n\n`;

// 8. t_huella_biometrica
sql += `
CREATE TABLE \`t_huella_biometrica\` (
  \`id_huella\` int NOT NULL AUTO_INCREMENT,
  \`id_personal\` int NOT NULL,
  \`numero_dedo\` int NOT NULL,
  \`plantilla_fmd\` mediumtext NULL,
  \`calidad_muestra\` int NOT NULL DEFAULT '100',
  \`fecha_registro\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id_huella\`),
  UNIQUE KEY \`uk_personal_dedo\` (\`id_personal\`,\`numero_dedo\`),
  CONSTRAINT \`fk_huella_personal\` FOREIGN KEY (\`id_personal\`) REFERENCES \`t_personal\` (\`id_personal\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

INSERT INTO \`t_huella_biometrica\` (\`id_huella\`, \`id_personal\`, \`numero_dedo\`, \`plantilla_fmd\`, \`calidad_muestra\`, \`fecha_registro\`) VALUES
(1, 1, 2, 'SIMULATED_FMD_DP4500_TEMPLATE_1', 100, '2026-10-18 10:00:00'),
(2, 2, 2, 'SIMULATED_FMD_DP4500_TEMPLATE_2', 100, '2026-10-18 10:15:00'),
(3, 30, 2, 'SIMULATED_FMD_DP4500_TEMPLATE_30', 100, '2026-10-18 10:30:00');

UPDATE \`t_personal\` SET \`huellas\` = 1, \`tiene_huella\` = 1 WHERE \`id_personal\` IN (1, 2, 30);
\n`;

// 9. t_asistencia
sql += `
CREATE TABLE \`t_asistencia\` (
  \`id_asistencia\` int NOT NULL AUTO_INCREMENT,
  \`id_personal\` int NOT NULL,
  \`id_horario\` int DEFAULT NULL,
  \`fecha\` date NOT NULL,
  \`hora_marcada\` time NOT NULL,
  \`tipo_marca\` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  \`minutos_atraso\` int NOT NULL DEFAULT '0',
  \`estado_asistencia\` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  \`observaciones\` text CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci,
  PRIMARY KEY (\`id_asistencia\`),
  UNIQUE KEY \`uq_personal_fecha_tipo\` (\`id_personal\`,\`fecha\`,\`tipo_marca\`),
  KEY \`fk_asistencia_horario\` (\`id_horario\`),
  KEY \`fk_asistencia_personal\` (\`id_personal\`),
  CONSTRAINT \`fk_asistencia_horario\` FOREIGN KEY (\`id_horario\`) REFERENCES \`t_horario\` (\`id_horario\`),
  CONSTRAINT \`fk_asistencia_personal\` FOREIGN KEY (\`id_personal\`) REFERENCES \`t_personal\` (\`id_personal\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;
\n`;
const asistLine = rawDump.split(/\r?\n/).find(l => l.startsWith('INSERT INTO `t_asistencia`'));
if (asistLine) sql += `${asistLine}\n\n`;

// 10. t_justificacion
sql += `
CREATE TABLE \`t_justificacion\` (
  \`id_justificacion\` int NOT NULL AUTO_INCREMENT,
  \`id_personal\` int NOT NULL,
  \`id_tipo_justificacion\` int NOT NULL,
  \`motivo\` varchar(150) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  \`fecha_inicio\` date NOT NULL,
  \`fecha_fin\` date NOT NULL,
  \`estado_aprobacion\` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL DEFAULT 'Pendiente',
  \`documento_adjunto\` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci DEFAULT NULL,
  PRIMARY KEY (\`id_justificacion\`),
  KEY \`fk_justificacion_personal\` (\`id_personal\`),
  KEY \`fk_justificacion_tipo\` (\`id_tipo_justificacion\`),
  CONSTRAINT \`fk_justificacion_personal\` FOREIGN KEY (\`id_personal\`) REFERENCES \`t_personal\` (\`id_personal\`),
  CONSTRAINT \`fk_justificacion_tipo\` FOREIGN KEY (\`id_tipo_justificacion\`) REFERENCES \`t_tipo_justificacion\` (\`id_tipo_justificacion\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;
\n`;
const justLine = rawDump.split(/\r?\n/).find(l => l.startsWith('INSERT INTO `t_justificacion`'));
if (justLine) sql += `${justLine}\n\n`;

// 11. t_usuario
sql += `
CREATE TABLE \`t_usuario\` (
  \`id_usuario\` int NOT NULL AUTO_INCREMENT,
  \`id_personal\` int NOT NULL,
  \`id_rol\` int NOT NULL,
  \`nombre_usuario\` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  \`contrasena\` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  \`salt\` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  \`estado\` varchar(15) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL DEFAULT 'Activo',
  \`ultimo_acceso\` datetime DEFAULT NULL,
  PRIMARY KEY (\`id_usuario\`),
  UNIQUE KEY \`id_personal\` (\`id_personal\`),
  UNIQUE KEY \`nombre_usuario\` (\`nombre_usuario\`),
  KEY \`fk_usuario_rol\` (\`id_rol\`),
  CONSTRAINT \`fk_usuario_personal\` FOREIGN KEY (\`id_personal\`) REFERENCES \`t_personal\` (\`id_personal\`),
  CONSTRAINT \`fk_usuario_rol\` FOREIGN KEY (\`id_rol\`) REFERENCES \`t_rol\` (\`id_rol\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;

INSERT INTO \`t_usuario\` (\`id_usuario\`, \`id_personal\`, \`id_rol\`, \`nombre_usuario\`, \`contrasena\`, \`salt\`, \`estado\`, \`ultimo_acceso\`) VALUES 
(1, 1, 1, 'directora', '6b461c2a65933e1e284d02d10b0edaa5a82363c3cf4e6df28c60d1d5aa00ad84', 'Sanjines#2026*Salt', 'Activo', NOW()),
(2, 29, 2, 'secretaria', '6b461c2a65933e1e284d02d10b0edaa5a82363c3cf4e6df28c60d1d5aa00ad84', 'Sanjines#2026*Salt', 'Activo', NOW()),
(3, 25, 3, 'admin', '6b461c2a65933e1e284d02d10b0edaa5a82363c3cf4e6df28c60d1d5aa00ad84', 'Sanjines#2026*Salt', 'Activo', NOW()),
(4, 2, 4, 'docente', '6b461c2a65933e1e284d02d10b0edaa5a82363c3cf4e6df28c60d1d5aa00ad84', 'Sanjines#2026*Salt', 'Activo', NOW());
\n`;

// 12. t_auditoria
sql += `
CREATE TABLE \`t_auditoria\` (
  \`id_auditoria\` int NOT NULL AUTO_INCREMENT,
  \`id_usuario\` int NOT NULL,
  \`modulo\` varchar(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  \`accion\` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  \`descripcion\` text CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci NOT NULL,
  \`fecha_hora\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id_auditoria\`),
  KEY \`fk_auditoria_usuario\` (\`id_usuario\`),
  CONSTRAINT \`fk_auditoria_usuario\` FOREIGN KEY (\`id_usuario\`) REFERENCES \`t_usuario\` (\`id_usuario\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish_ci;
\n`;
const audLine = rawDump.split(/\r?\n/).find(l => l.startsWith('INSERT INTO `t_auditoria`'));
if (audLine) sql += `${audLine}\n\n`;

const outPath = 'database/init_bd_biocheck_web_sanjines.sql';
fs.writeFileSync(outPath, sql, 'utf8');
console.log('Script SQL generado exitosamente en:', outPath);

// Ejecutar en MySQL
console.log('--- APLICANDO DIRECTAMENTE EN MYSQL bd_biocheck_web_sanjines (UTF-8) ---');
const conn = await mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  multipleStatements: true,
  charset: 'utf8mb4',
});

await conn.query(sql);
console.log('¡Base de datos bd_biocheck_web_sanjines migrada exitosamente!');

const [rowsP] = await conn.query('SELECT COUNT(*) AS total FROM bd_biocheck_web_sanjines.t_personal');
console.log('Total personal:', rowsP[0].total);

const [sampleP] = await conn.query('SELECT id_personal, nombres, apellido_paterno, apellido_materno, asignatura_grado FROM bd_biocheck_web_sanjines.t_personal WHERE id_personal IN (1, 2, 3, 23)');
console.log('Muestra de personal con caracteres especiales:', sampleP);

const [rowsC] = await conn.query('SELECT * FROM bd_biocheck_web_sanjines.t_cargo');
console.log('Cargos (sin mojibake):', rowsC.map(c => `${c.id_cargo}: ${c.nombre_cargo}`));

const [rowsTJ] = await conn.query('SELECT * FROM bd_biocheck_web_sanjines.t_tipo_justificacion');
console.log('Tipos justificación (sin mojibake):', rowsTJ.map(tj => `${tj.id_tipo_justificacion}: ${tj.nombre_tipo}`));

await conn.end();
