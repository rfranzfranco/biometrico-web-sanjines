/**
 * ============================================================================
 * BioCheck Sanjinés - Semillas y Datos Simulados Institucionales (mockData.js)
 * Unidad Educativa José Ignacio de Sanjinés 1 - Oruro, Bolivia
 * Asignatura: INF3911A - Desarrollo de Aplicaciones Web
 * ============================================================================
 * Centraliza la base de datos simulada del sistema web de control de asistencia.
 * Proporciona colecciones mock para inicializar localStorage y alimentar la
 * arquitectura MVVM desacoplada de la interfaz gráfica.
 */

import { Rol } from '../models/Rol.js'

// ============================================================================
// 1. ROLES INSTITUCIONALES (t_rol)
// ============================================================================
export const mockRoles = [
  { id_rol: 1, nombre_rol: Rol.ROLES.DIRECTORA, descripcion: 'Supervisión, fiscalización general y dictamen de licencias' },
  { id_rol: 2, nombre_rol: Rol.ROLES.SECRETARIA, descripcion: 'Operación diaria, control de asistencia y registro de personal' },
  { id_rol: 3, nombre_rol: Rol.ROLES.ADMINISTRADOR, descripcion: 'Configuración técnica, seguridad, gestión de cuentas y auditoría' },
  { id_rol: 4, nombre_rol: Rol.ROLES.DOCENTE, descripcion: 'Consulta de marcaciones propias y trámites de licencias' },
]

export const mockRolesMap = {
  1: new Rol(mockRoles[0]),
  2: new Rol(mockRoles[1]),
  3: new Rol(mockRoles[2]),
  4: new Rol(mockRoles[3]),
}

// ============================================================================
// 2. CATÁLOGO DE CARGOS ESCOLARES (t_cargo)
// ============================================================================
export const mockCargos = [
  {
    "id_cargo": 1,
    "codigo_cargo": "4020",
    "nombre_cargo": "Director(a)",
    "tipo_personal": "Administrativo"
  },
  {
    "id_cargo": 2,
    "codigo_cargo": "4064",
    "nombre_cargo": "Docente de Aula",
    "tipo_personal": "Docente"
  },
  {
    "id_cargo": 3,
    "codigo_cargo": "4036",
    "nombre_cargo": "Técnica Tecnológica",
    "tipo_personal": "Docente"
  },
  {
    "id_cargo": 4,
    "codigo_cargo": "4032",
    "nombre_cargo": "Educación Musical",
    "tipo_personal": "Docente"
  },
  {
    "id_cargo": 5,
    "codigo_cargo": "4028",
    "nombre_cargo": "Educación Física y Deportes",
    "tipo_personal": "Docente"
  },
  {
    "id_cargo": 6,
    "codigo_cargo": "4057",
    "nombre_cargo": "Valores, Espiritualidad y Religiones",
    "tipo_personal": "Docente"
  },
  {
    "id_cargo": 7,
    "codigo_cargo": "4080",
    "nombre_cargo": "Secretario(a)",
    "tipo_personal": "Administrativo"
  },
  {
    "id_cargo": 8,
    "codigo_cargo": "4081",
    "nombre_cargo": "Regente",
    "tipo_personal": "Administrativo"
  },
  {
    "id_cargo": 9,
    "codigo_cargo": "4083",
    "nombre_cargo": "Portero(a)",
    "tipo_personal": "Administrativo"
  }
]

// ============================================================================
// 3. NÓMINA DE PERSONAL DOCENTE Y ADMINISTRATIVO (t_personal)
// ============================================================================
export const mockPersonal = [
  {
    "id_personal": 1,
    "id_cargo": 1,
    "servicio": "40112",
    "ci": "3055891",
    "rda": "124587",
    "nombres": "Betty",
    "apellido_paterno": "Cortez",
    "apellido_materno": "Choque",
    "celular": "72381920",
    "especialidad": "LICENCIADA",
    "formacion": "Licenciatura",
    "categoria": "0",
    "anos_servicio": 24,
    "nivel": "Primario",
    "asignatura_grado": "Directora institucionalizada",
    "item": 6084,
    "carga_horaria": null,
    "estado_laboral": "Activo",
    "huellas": 1,
    "tiene_huella": true
  },
  {
    "id_personal": 2,
    "id_cargo": 2,
    "servicio": "40112",
    "ci": "2797198",
    "rda": "279719",
    "nombres": "Carmen Antonieta",
    "apellido_paterno": "Mamani",
    "apellido_materno": "Lima",
    "celular": "71829301",
    "especialidad": "ED.BASICA",
    "formacion": "Maestro Normalista",
    "categoria": "0",
    "anos_servicio": 23,
    "nivel": "Primario",
    "asignatura_grado": "MAEP 4°C",
    "item": 6088,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 1,
    "tiene_huella": true
  },
  {
    "id_personal": 3,
    "id_cargo": 2,
    "servicio": "40112",
    "ci": "3072404",
    "rda": "307240",
    "nombres": "Rosmery",
    "apellido_paterno": "Flores",
    "apellido_materno": "Nuñez",
    "celular": "71829302",
    "especialidad": "ED.BASICA",
    "formacion": "Maestro Normalista",
    "categoria": "M",
    "anos_servicio": 26,
    "nivel": "Primario",
    "asignatura_grado": "MAEP 5°B",
    "item": 6092,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 4,
    "id_cargo": 2,
    "servicio": "40112",
    "ci": "3509917",
    "rda": "350991",
    "nombres": "Marisol",
    "apellido_paterno": "Ocaña",
    "apellido_materno": "Colque",
    "celular": "71829303",
    "especialidad": "ED.BASICA",
    "formacion": "Maestro Normalista",
    "categoria": "2da",
    "anos_servicio": 20,
    "nivel": "Primario",
    "asignatura_grado": "MAEP 6°B",
    "item": 6096,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 5,
    "id_cargo": 2,
    "servicio": "40112",
    "ci": "2775571",
    "rda": "277557",
    "nombres": "Rossemary",
    "apellido_paterno": "Angulo",
    "apellido_materno": "Rodriguez",
    "celular": "71829304",
    "especialidad": "ED.BASICA",
    "formacion": "Maestro Normalista",
    "categoria": "M",
    "anos_servicio": 35,
    "nivel": "Primario",
    "asignatura_grado": "MAEP 6°A",
    "item": 6100,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 6,
    "id_cargo": 2,
    "servicio": "40112",
    "ci": "3088187",
    "rda": "308818",
    "nombres": "Celia",
    "apellido_paterno": "Andrade",
    "apellido_materno": "Palacios",
    "celular": "71829305",
    "especialidad": "ED.BASICA",
    "formacion": "Maestro Normalista",
    "categoria": "1ra",
    "anos_servicio": 21,
    "nivel": "Primario",
    "asignatura_grado": "MAEP 3°B",
    "item": 6102,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 7,
    "id_cargo": 2,
    "servicio": "40112",
    "ci": "2756793",
    "rda": "275679",
    "nombres": "Elizabeth",
    "apellido_paterno": "Bedoya",
    "apellido_materno": "Rocha",
    "celular": "71829306",
    "especialidad": "ED.BASICA",
    "formacion": "Maestro Normalista",
    "categoria": "4ta",
    "anos_servicio": 20,
    "nivel": "Primario",
    "asignatura_grado": "MAEP 1° \"B\"",
    "item": 6104,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 8,
    "id_cargo": 2,
    "servicio": "40112",
    "ci": "3674484",
    "rda": "367448",
    "nombres": "Ruth",
    "apellido_paterno": "Espada",
    "apellido_materno": "Chumacero",
    "celular": "71829307",
    "especialidad": "ED.BASICA",
    "formacion": "Maestro Normalista",
    "categoria": "3ra",
    "anos_servicio": 17,
    "nivel": "Primario",
    "asignatura_grado": "MAEP 2° \"A\"",
    "item": 6108,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 9,
    "id_cargo": 2,
    "servicio": "40112",
    "ci": "2775288",
    "rda": "277528",
    "nombres": "Adriana",
    "apellido_paterno": "Callapa",
    "apellido_materno": "Condori",
    "celular": "71829308",
    "especialidad": "ED.BASICA",
    "formacion": "Maestro Normalista",
    "categoria": "M",
    "anos_servicio": 32,
    "nivel": "Primario",
    "asignatura_grado": "MAEP 5° \"A\"",
    "item": 6110,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 10,
    "id_cargo": 2,
    "servicio": "40112",
    "ci": "2737595",
    "rda": "273759",
    "nombres": "Esther E.",
    "apellido_paterno": "Parrado",
    "apellido_materno": "Sarmiento",
    "celular": "71829309",
    "especialidad": "ED.BASICA",
    "formacion": "Maestro Normalista",
    "categoria": "0",
    "anos_servicio": 30,
    "nivel": "Primario",
    "asignatura_grado": "MAEP 3° \"C\"",
    "item": 6112,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 11,
    "id_cargo": 2,
    "servicio": "40112",
    "ci": "3050941",
    "rda": "305094",
    "nombres": "Rosario",
    "apellido_paterno": "Ordoñez",
    "apellido_materno": "Tapia",
    "celular": "71829310",
    "especialidad": "ED.BASICA",
    "formacion": "Maestro Normalista",
    "categoria": "M",
    "anos_servicio": 30,
    "nivel": "Primario",
    "asignatura_grado": "MAEP 4° \"B\"",
    "item": 6116,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 12,
    "id_cargo": 2,
    "servicio": "40112",
    "ci": "4024941",
    "rda": "402494",
    "nombres": "Martha Rocio",
    "apellido_paterno": "Pacoricona",
    "apellido_materno": "Martinez",
    "celular": "71829311",
    "especialidad": "ED.BASICA",
    "formacion": "Maestro Normalista",
    "categoria": "0",
    "anos_servicio": 22,
    "nivel": "Primario",
    "asignatura_grado": "MAEP 2° \"C\"",
    "item": 6120,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 13,
    "id_cargo": 2,
    "servicio": "40112",
    "ci": "2763210",
    "rda": "276321",
    "nombres": "Sonia",
    "apellido_paterno": "Huarachi",
    "apellido_materno": "Coro",
    "celular": "71829312",
    "especialidad": "ED.BASICA",
    "formacion": "Maestro Normalista",
    "categoria": "M",
    "anos_servicio": 35,
    "nivel": "Primario",
    "asignatura_grado": "MAEP 6° \"C\"",
    "item": 6124,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 14,
    "id_cargo": 5,
    "servicio": "40112",
    "ci": "5739829",
    "rda": "573982",
    "nombres": "Jhosset Fernando",
    "apellido_paterno": "Perez",
    "apellido_materno": "Mamani",
    "celular": "71829313",
    "especialidad": "PROF. EFD P-S",
    "formacion": "Maestro Normalista",
    "categoria": "3ra",
    "anos_servicio": 16,
    "nivel": "Primario",
    "asignatura_grado": "EFD (2-4) ABC",
    "item": 6128,
    "carga_horaria": 48,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 15,
    "id_cargo": 5,
    "servicio": "40112",
    "ci": "5723894",
    "rda": "572389",
    "nombres": "Reynaldo",
    "apellido_paterno": "Vidal",
    "apellido_materno": "Saravia",
    "celular": "71829314",
    "especialidad": "PROF. EFD P-S",
    "formacion": "Maestro Normalista",
    "categoria": "1ra",
    "anos_servicio": 16,
    "nivel": "Primario",
    "asignatura_grado": "EDF (3-5-6) ABC",
    "item": 6130,
    "carga_horaria": 72,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 16,
    "id_cargo": 4,
    "servicio": "40112",
    "ci": "5737173",
    "rda": "573717",
    "nombres": "Litto",
    "apellido_paterno": "Huanca",
    "apellido_materno": "Condori",
    "celular": "71829315",
    "especialidad": "PROF. EMU P-S",
    "formacion": "Maestro Normalista",
    "categoria": "5ta",
    "anos_servicio": 8,
    "nivel": "Primario",
    "asignatura_grado": "EM (1-2-3) ABC",
    "item": 6132,
    "carga_horaria": 64,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 17,
    "id_cargo": 4,
    "servicio": "40112",
    "ci": "3057140",
    "rda": "305714",
    "nombres": "Irineo",
    "apellido_paterno": "Antonio",
    "apellido_materno": "Ibarra",
    "celular": "71829316",
    "especialidad": "PROF. EMU P-S",
    "formacion": "Maestro Normalista",
    "categoria": "0",
    "anos_servicio": 31,
    "nivel": "Primario",
    "asignatura_grado": "EM (3-4-5-6) 3B,5AB,ABC",
    "item": 6134,
    "carga_horaria": 80,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 18,
    "id_cargo": 3,
    "servicio": "40112",
    "ci": "3059576",
    "rda": "305957",
    "nombres": "Maria Sandra G.",
    "apellido_paterno": "Cespedes",
    "apellido_materno": "Camargo",
    "celular": "71829317",
    "especialidad": "PROF TEC TECNG",
    "formacion": "Maestro Normalista",
    "categoria": "M",
    "anos_servicio": 31,
    "nivel": "Primario",
    "asignatura_grado": "TT 1A,B,C-2A,B,C,3A,B,C,4AB,5B",
    "item": 6136,
    "carga_horaria": 96,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 19,
    "id_cargo": 2,
    "servicio": "40112",
    "ci": "2734665",
    "rda": "273466",
    "nombres": "Elizabeth",
    "apellido_paterno": "Ignacio",
    "apellido_materno": "Ramirez",
    "celular": "71829318",
    "especialidad": "ED.BASICA",
    "formacion": "Maestro Normalista",
    "categoria": "M",
    "anos_servicio": 34,
    "nivel": "Primario",
    "asignatura_grado": "MAEP 3° \"A\"",
    "item": 6138,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 20,
    "id_cargo": 3,
    "servicio": "40112",
    "ci": "6603741",
    "rda": "660374",
    "nombres": "Maria Cristina",
    "apellido_paterno": "Requena",
    "apellido_materno": "Laime",
    "celular": "71829319",
    "especialidad": "PROF TEC TECNG",
    "formacion": "Maestro Normalista",
    "categoria": "4ta",
    "anos_servicio": 8,
    "nivel": "SEC.",
    "asignatura_grado": "TT (4-5-6) A-,A-C-A,B,C",
    "item": 6140,
    "carga_horaria": 48,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 21,
    "id_cargo": 2,
    "servicio": "40112",
    "ci": "2805607",
    "rda": "280560",
    "nombres": "Maritza",
    "apellido_paterno": "Vasquez",
    "apellido_materno": "Medina",
    "celular": "71829320",
    "especialidad": "ED.BASICA",
    "formacion": "Maestro Normalista",
    "categoria": "0",
    "anos_servicio": 24,
    "nivel": "Primario",
    "asignatura_grado": "MAEP 1° \"C\"",
    "item": 6142,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 22,
    "id_cargo": 5,
    "servicio": "40112",
    "ci": "3512052",
    "rda": "351205",
    "nombres": "Dayana Giomara",
    "apellido_paterno": "Sejas",
    "apellido_materno": "Toro",
    "celular": "71829321",
    "especialidad": "PROF. EFD P-S",
    "formacion": "Maestro Normalista",
    "categoria": "M",
    "anos_servicio": 24,
    "nivel": "Primario",
    "asignatura_grado": "EFD 1 ABC",
    "item": 6144,
    "carga_horaria": 24,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 23,
    "id_cargo": 6,
    "servicio": "40112",
    "ci": "3089635",
    "rda": "308963",
    "nombres": "Norma",
    "apellido_paterno": "Montaño",
    "apellido_materno": "Siles",
    "celular": "71829322",
    "especialidad": "PROF. REL P-S",
    "formacion": "Maestro Normalista",
    "categoria": "M",
    "anos_servicio": 26,
    "nivel": "Primario",
    "asignatura_grado": "RVE (2-4-5-6) 4A,BC,6B,ABC",
    "item": 6148,
    "carga_horaria": 80,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 24,
    "id_cargo": 2,
    "servicio": "40112",
    "ci": "3094000",
    "rda": "309400",
    "nombres": "Gimena",
    "apellido_paterno": "Mendoza",
    "apellido_materno": "Flores",
    "celular": "71829323",
    "especialidad": "ED.BASICA",
    "formacion": "Maestro Normalista",
    "categoria": "M",
    "anos_servicio": 24,
    "nivel": "Primario",
    "asignatura_grado": "MAEP 5° \"C\"",
    "item": 6150,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 25,
    "id_cargo": 8,
    "servicio": "40112",
    "ci": "4043254",
    "rda": "404325",
    "nombres": "Iran Anacely",
    "apellido_paterno": "Flores",
    "apellido_materno": "Melendres",
    "celular": "71829324",
    "especialidad": "OPERADOR DE COMP.",
    "formacion": "Técnico Medio",
    "categoria": "5ta",
    "anos_servicio": 9,
    "nivel": "Primario",
    "asignatura_grado": "Asis. Administrativo",
    "item": 6154,
    "carga_horaria": null,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 26,
    "id_cargo": 6,
    "servicio": "40112",
    "ci": "3058121",
    "rda": "305812",
    "nombres": "Gladis",
    "apellido_paterno": "Marca",
    "apellido_materno": "Huanca",
    "celular": "71829325",
    "especialidad": "VER PRIM",
    "formacion": "Maestro Normalista",
    "categoria": "0",
    "anos_servicio": 23,
    "nivel": "Primario",
    "asignatura_grado": "RVE (1-3-6) ABC",
    "item": 6156,
    "carga_horaria": 64,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 27,
    "id_cargo": 2,
    "servicio": "40112",
    "ci": "3055961",
    "rda": "305596",
    "nombres": "Rose Mary",
    "apellido_paterno": "Pérez",
    "apellido_materno": "Quispe",
    "celular": "71829326",
    "especialidad": "ED.BASICA",
    "formacion": "Maestro Normalista",
    "categoria": "M",
    "anos_servicio": 24,
    "nivel": "Primario",
    "asignatura_grado": "MAEP 4° \"A\"",
    "item": 13492,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 28,
    "id_cargo": 2,
    "servicio": "40112",
    "ci": "2738388",
    "rda": "273838",
    "nombres": "Marina",
    "apellido_paterno": "Yucra",
    "apellido_materno": "Chambi",
    "celular": "71829327",
    "especialidad": "ED.BASICA",
    "formacion": "Maestro Normalista",
    "categoria": "M",
    "anos_servicio": 34,
    "nivel": "Primario",
    "asignatura_grado": "MAEP 2° \"B\"",
    "item": 13506,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 29,
    "id_cargo": 7,
    "servicio": "40112",
    "ci": "3073948",
    "rda": "307394",
    "nombres": "Florentino",
    "apellido_paterno": "Marza",
    "apellido_materno": "Martinez",
    "celular": "71829328",
    "especialidad": "C.JURIDICAS",
    "formacion": "Licenciatura",
    "categoria": "0",
    "anos_servicio": 34,
    "nivel": "Primario",
    "asignatura_grado": "Adm. - Secretario",
    "item": 13546,
    "carga_horaria": null,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 30,
    "id_cargo": 9,
    "servicio": "40112",
    "ci": "5724094",
    "rda": "572409",
    "nombres": "Rolando",
    "apellido_paterno": "Aguilar",
    "apellido_materno": "Flores",
    "celular": "71829329",
    "especialidad": "Bachiller",
    "formacion": "Bachiller",
    "categoria": "s/c",
    "anos_servicio": 1,
    "nivel": "Primario",
    "asignatura_grado": "Portero",
    "item": 13548,
    "carga_horaria": null,
    "estado_laboral": "Activo",
    "huellas": 1,
    "tiene_huella": true
  },
  {
    "id_personal": 31,
    "id_cargo": 2,
    "servicio": "40112",
    "ci": "3066961",
    "rda": "306696",
    "nombres": "Janisse Frida",
    "apellido_paterno": "Pérez",
    "apellido_materno": "Luna",
    "celular": "71829330",
    "especialidad": "ED.BASICA",
    "formacion": "Maestro Normalista",
    "categoria": "M",
    "anos_servicio": 26,
    "nivel": "Primario",
    "asignatura_grado": "MAEP 1° \"A\"",
    "item": 21624,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 32,
    "id_cargo": 2,
    "servicio": "40111",
    "ci": "4024582",
    "rda": "402458",
    "nombres": "Silvia Rocio",
    "apellido_paterno": "Copacaba",
    "apellido_materno": "Vergara",
    "celular": "71829331",
    "especialidad": "ED. INICIAL FAM COM",
    "formacion": "Maestro Normalista",
    "categoria": "5ta",
    "anos_servicio": 8,
    "nivel": "INICIAL",
    "asignatura_grado": "MAEI 2 SECC A",
    "item": 974,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 33,
    "id_cargo": 2,
    "servicio": "40111",
    "ci": "2772939-1R",
    "rda": "277293",
    "nombres": "Olga Ninfa",
    "apellido_paterno": "Guzman",
    "apellido_materno": "Miranda",
    "celular": "71829332",
    "especialidad": "ED. INICIAL FAM COM",
    "formacion": "Maestro Normalista",
    "categoria": "M",
    "anos_servicio": 33,
    "nivel": "INICIAL",
    "asignatura_grado": "MAEI 2 SECC B",
    "item": 975,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 34,
    "id_cargo": 2,
    "servicio": "40111",
    "ci": "3504898",
    "rda": "350489",
    "nombres": "Cecilia Celia",
    "apellido_paterno": "Cayoja",
    "apellido_materno": "Ninaja",
    "celular": "71829333",
    "especialidad": "ED. INICIAL FAM COM",
    "formacion": "Maestro Normalista",
    "categoria": "2da",
    "anos_servicio": 20,
    "nivel": "INICIAL",
    "asignatura_grado": "MAEI 1 SECC A",
    "item": 984,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  },
  {
    "id_personal": 35,
    "id_cargo": 2,
    "servicio": "40111",
    "ci": "3061199",
    "rda": "306119",
    "nombres": "Eva Rudht",
    "apellido_paterno": "Challapa",
    "apellido_materno": "Quechover",
    "celular": "71829334",
    "especialidad": "ED. INICIAL FAM COM",
    "formacion": "Maestro Normalista",
    "categoria": "M",
    "anos_servicio": 28,
    "nivel": "INICIAL",
    "asignatura_grado": "MAEI 1 SECC B",
    "item": 986,
    "carga_horaria": 88,
    "estado_laboral": "Activo",
    "huellas": 0,
    "tiene_huella": false
  }
]

// ============================================================================
// 4. USUARIOS DEL SISTEMA (t_usuario)
// ============================================================================
export const mockUsuarios = [
  {
    id_usuario: 1,
    id_personal: 1,
    id_rol: 1,
    nombre_usuario: 'directora',
    estado: 'Activo',
    ultimo_acceso: 'Hoy, 07:35 AM',
  },
  {
    id_usuario: 2,
    id_personal: 29,
    id_rol: 2,
    nombre_usuario: 'secretaria',
    estado: 'Activo',
    ultimo_acceso: 'Hoy, 07:40 AM',
  },
  {
    id_usuario: 3,
    id_personal: 25,
    id_rol: 3,
    nombre_usuario: 'admin',
    estado: 'Activo',
    ultimo_acceso: 'Hoy, 08:15 AM',
  },
  {
    id_usuario: 4,
    id_personal: 2,
    id_rol: 4,
    nombre_usuario: 'docente',
    estado: 'Activo',
    ultimo_acceso: 'Ayer, 12:45 PM',
  },
]

const cargoPorId = (idCargo) => mockCargos.find((c) => c.id_cargo === Number(idCargo)) || null

const personalPorId = (idPersonal) =>
  mockPersonal.find((p) => p.id_personal === Number(idPersonal)) || null

const nombreCompletoDe = (p) =>
  p ? `${p.nombres} ${p.apellido_paterno} ${p.apellido_materno || ''}`.trim() : ''

const apellidosDe = (p) => (p ? `${p.apellido_paterno} ${p.apellido_materno || ''}`.trim() : '')

const buildPresentacionItem = (idPersonal, tipoOverride = null) => {
  const p = personalPorId(idPersonal)
  const cargo = cargoPorId(p?.id_cargo)
  return {
    id_personal: p.id_personal,
    nombreCompleto: nombreCompletoDe(p),
    cargo: cargo?.nombre_cargo || 'Funcionario',
    tipo: tipoOverride || cargo?.tipo_personal || 'Docente',
    ci: p.ci,
    rda: p.rda,
    item: p.item,
    carga_horaria: p.carga_horaria ?? 120,
    nivel: p.nivel,
    especialidad: p.especialidad,
  }
}

export const mockUsuariosDemo = [
  (() => {
    const p = personalPorId(1)
    return {
      usuario: 'directora',
      clavesValidas: ['admin123', 'Directora123*', 'directora123'],
      datos: {
        id_usuario: 1,
        id_personal: p.id_personal,
        nombre_usuario: 'directora',
        id_rol: 1,
        rol: new Rol({ id_rol: 1, nombre_rol: Rol.ROLES.DIRECTORA }),
        nombres: p.nombres,
        apellidos: apellidosDe(p),
        ci: p.ci,
        celular: p.celular,
        estado: 'Activo',
      },
    }
  })(),
  (() => {
    const p = personalPorId(29)
    return {
      usuario: 'secretaria',
      clavesValidas: ['admin123', 'Secretaria123*', 'secretaria123'],
      datos: {
        id_usuario: 2,
        id_personal: p.id_personal,
        nombre_usuario: 'secretaria',
        id_rol: 2,
        rol: new Rol({ id_rol: 2, nombre_rol: Rol.ROLES.SECRETARIA }),
        nombres: p.nombres,
        apellidos: apellidosDe(p),
        ci: p.ci,
        celular: p.celular,
        estado: 'Activo',
      },
    }
  })(),
  (() => {
    const p = personalPorId(25)
    return {
      usuario: 'admin',
      clavesValidas: ['admin123', 'Admin123*', 'admin'],
      datos: {
        id_usuario: 3,
        id_personal: p.id_personal,
        nombre_usuario: 'admin',
        id_rol: 3,
        rol: new Rol({ id_rol: 3, nombre_rol: Rol.ROLES.ADMINISTRADOR }),
        nombres: p.nombres,
        apellidos: apellidosDe(p),
        ci: p.ci,
        celular: p.celular,
        estado: 'Activo',
      },
    }
  })(),
  (() => {
    const p = personalPorId(2)
    return {
      usuario: 'docente',
      clavesValidas: ['admin123', 'Docente123*', 'docente123'],
      datos: {
        id_usuario: 4,
        id_personal: p.id_personal,
        nombre_usuario: 'docente',
        id_rol: 4,
        rol: new Rol({ id_rol: 4, nombre_rol: Rol.ROLES.DOCENTE }),
        nombres: p.nombres,
        apellidos: apellidosDe(p),
        ci: p.ci,
        celular: p.celular,
        estado: 'Activo',
      },
    }
  })(),
]

// ============================================================================
// 5. MUESTRAS BIOMÉTRICAS (t_huella_biometrica)
// ============================================================================
export const mockHuellas = [
  { id_huella: 1, id_personal: 1, numero_dedo: 2, calidad_muestra: 100, fecha_registro: '2026-10-18T10:00:00Z' },
  { id_huella: 2, id_personal: 2, numero_dedo: 2, calidad_muestra: 100, fecha_registro: '2026-10-18T10:15:00Z' },
  { id_huella: 3, id_personal: 30, numero_dedo: 2, calidad_muestra: 100, fecha_registro: '2026-10-18T11:00:00Z' },
]

// ============================================================================
// 6. TURNOS Y HORARIOS ESCOLARES (t_turno, t_horario, t_asignacion_horario)
// ============================================================================
export const mockTurnos = [
  {
    id_turno: 1,
    nombre_turno: 'Mañana',
    tolerancia_minutos: 5,
    hora_inicio_defecto: '08:00',
    hora_fin_defecto: '12:30',
  },
  {
    id_turno: 2,
    nombre_turno: 'Tarde',
    tolerancia_minutos: 5,
    hora_inicio_defecto: '13:30',
    hora_fin_defecto: '18:00',
  },
]

export const mockDiasSemana = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes']

export const mockPersonalPresentacion = [
  buildPresentacionItem(1, 'Directivo'),
  buildPresentacionItem(29),
  buildPresentacionItem(25),
  buildPresentacionItem(2),
  buildPresentacionItem(30),
]

export const mockAsignaciones = [
  // Funcionario 1 (Directora - Betty Cortez Choque)
  { id_asignacion: 1, id_personal: 1, dia_semana: 'Lunes', hora_entrada: '08:00', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },
  { id_asignacion: 2, id_personal: 1, dia_semana: 'Martes', hora_entrada: '08:00', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },
  { id_asignacion: 3, id_personal: 1, dia_semana: 'Miércoles', hora_entrada: '08:00', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },
  { id_asignacion: 4, id_personal: 1, dia_semana: 'Jueves', hora_entrada: '08:00', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },
  { id_asignacion: 5, id_personal: 1, dia_semana: 'Viernes', hora_entrada: '08:00', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },

  // Funcionario 29 (Secretario - Florentino Marza Martinez)
  { id_asignacion: 6, id_personal: 29, dia_semana: 'Lunes', hora_entrada: '08:00', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },
  { id_asignacion: 7, id_personal: 29, dia_semana: 'Martes', hora_entrada: '08:00', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },
  { id_asignacion: 8, id_personal: 29, dia_semana: 'Miércoles', hora_entrada: '08:00', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },
  { id_asignacion: 9, id_personal: 29, dia_semana: 'Jueves', hora_entrada: '08:00', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },
  { id_asignacion: 10, id_personal: 29, dia_semana: 'Viernes', hora_entrada: '08:00', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },

  // Funcionario 25 (Administrador / Regente - Iran Anacely Flores Melendres)
  { id_asignacion: 11, id_personal: 25, dia_semana: 'Lunes', hora_entrada: '08:00', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },
  { id_asignacion: 12, id_personal: 25, dia_semana: 'Martes', hora_entrada: '08:00', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },
  { id_asignacion: 13, id_personal: 25, dia_semana: 'Miércoles', hora_entrada: '08:00', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },
  { id_asignacion: 14, id_personal: 25, dia_semana: 'Jueves', hora_entrada: '08:00', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },
  { id_asignacion: 15, id_personal: 25, dia_semana: 'Viernes', hora_entrada: '08:00', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },

  // Funcionario 2 (Docente de Aula - Carmen Antonieta Mamani Lima)
  { id_asignacion: 16, id_personal: 2, dia_semana: 'Lunes', hora_entrada: '08:00', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },
  { id_asignacion: 17, id_personal: 2, dia_semana: 'Martes', hora_entrada: '08:00', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },
  { id_asignacion: 18, id_personal: 2, dia_semana: 'Miércoles', hora_entrada: '08:00', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },
  { id_asignacion: 19, id_personal: 2, dia_semana: 'Jueves', hora_entrada: '08:00', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },
  { id_asignacion: 20, id_personal: 2, dia_semana: 'Viernes', hora_entrada: '10:15', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },

  // Funcionario 30 (Portero - Rolando Aguilar Flores)
  { id_asignacion: 21, id_personal: 30, dia_semana: 'Lunes', hora_entrada: '07:30', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },
  { id_asignacion: 22, id_personal: 30, dia_semana: 'Martes', hora_entrada: '07:30', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },
  { id_asignacion: 23, id_personal: 30, dia_semana: 'Miércoles', hora_entrada: '07:30', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },
  { id_asignacion: 24, id_personal: 30, dia_semana: 'Jueves', hora_entrada: '07:30', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },
  { id_asignacion: 25, id_personal: 30, dia_semana: 'Viernes', hora_entrada: '07:30', hora_salida: '12:30', id_turno: 1, vigencia_gestion: 2026, estado: 'Activo' },
]

// ============================================================================
// 7. MARCACIONES DE ASISTENCIA (t_asistencia)
// ============================================================================
export function generarMockAsistencias(fecha = null) {
  const d = fecha ? new Date(`${fecha}T12:00:00`) : new Date()
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const fechaISO = `${year}-${month}-${day}`

  const pDir = personalPorId(1)
  const pSec = personalPorId(29)
  const pAdm = personalPorId(25)
  const pDoc = personalPorId(2)
  const pPor = personalPorId(30)

  return [
    {
      id_asistencia: 1,
      id_personal: pDir.id_personal,
      id_horario: 1,
      fecha: fechaISO,
      hora_marcada: '07:54:12',
      tipo_marca: 'Entrada',
      minutos_atraso: 0,
      estado_asistencia: 'Puntual',
      observaciones: 'Ingreso puntual oficial (Horario 08:00 - 12:30)',
      nombre_funcionario: nombreCompletoDe(pDir),
      ci: pDir.ci,
      cargo: cargoPorId(pDir.id_cargo)?.nombre_cargo || 'Director(a)',
      especialidad: pDir.especialidad,
      item: pDir.item,
    },
    {
      id_asistencia: 2,
      id_personal: pSec.id_personal,
      id_horario: 6,
      fecha: fechaISO,
      hora_marcada: '07:58:30',
      tipo_marca: 'Entrada',
      minutos_atraso: 0,
      estado_asistencia: 'Puntual',
      observaciones: 'Ingreso puntual oficial (Horario 08:00 - 12:30)',
      nombre_funcionario: nombreCompletoDe(pSec),
      ci: pSec.ci,
      cargo: cargoPorId(pSec.id_cargo)?.nombre_cargo || 'Secretario(a)',
      especialidad: pSec.especialidad,
      item: pSec.item,
    },
    {
      id_asistencia: 3,
      id_personal: pAdm.id_personal,
      id_horario: 11,
      fecha: fechaISO,
      hora_marcada: '08:03:45',
      tipo_marca: 'Entrada',
      minutos_atraso: 3,
      estado_asistencia: 'Tolerancia',
      observaciones: 'Tolerancia de 3 min aplicada (Tolerancia límite: 5 min)',
      nombre_funcionario: nombreCompletoDe(pAdm),
      ci: pAdm.ci,
      cargo: cargoPorId(pAdm.id_cargo)?.nombre_cargo || 'Regente',
      especialidad: pAdm.especialidad,
      item: pAdm.item,
    },
    {
      id_asistencia: 4,
      id_personal: pDoc.id_personal,
      id_horario: 16,
      fecha: fechaISO,
      hora_marcada: '08:23:10',
      tipo_marca: 'Entrada',
      minutos_atraso: 18,
      estado_asistencia: 'Atraso',
      observaciones: 'Atraso de 18 min excediendo tolerancia límite de 5 min',
      nombre_funcionario: nombreCompletoDe(pDoc),
      ci: pDoc.ci,
      cargo: cargoPorId(pDoc.id_cargo)?.nombre_cargo || 'Docente de Aula',
      especialidad: pDoc.especialidad,
      item: pDoc.item,
    },
    {
      id_asistencia: 5,
      id_personal: pPor.id_personal,
      id_horario: 21,
      fecha: fechaISO,
      hora_marcada: '07:22:05',
      tipo_marca: 'Entrada',
      minutos_atraso: 0,
      estado_asistencia: 'Puntual',
      observaciones: 'Ingreso anticipado regular para apertura de aulas',
      nombre_funcionario: nombreCompletoDe(pPor),
      ci: pPor.ci,
      cargo: cargoPorId(pPor.id_cargo)?.nombre_cargo || 'Portero(a)',
      especialidad: pPor.especialidad,
      item: pPor.item,
    },
    {
      id_asistencia: 6,
      id_personal: pPor.id_personal,
      id_horario: 21,
      fecha: fechaISO,
      hora_marcada: '12:35:22',
      tipo_marca: 'Salida',
      minutos_atraso: 0,
      estado_asistencia: 'Puntual',
      observaciones: 'Salida regular registrada al culminar la jornada',
      nombre_funcionario: nombreCompletoDe(pPor),
      ci: pPor.ci,
      cargo: cargoPorId(pPor.id_cargo)?.nombre_cargo || 'Portero(a)',
      especialidad: pPor.especialidad,
      item: pPor.item,
    },
  ]
}

// ============================================================================
// 8. JUSTIFICACIONES Y LICENCIAS (t_justificacion, t_tipo_justificacion)
// ============================================================================
const nombreDirectora = nombreCompletoDe(personalPorId(1))
const nombreSecretario = nombreCompletoDe(personalPorId(29))
const nombreAdmin = nombreCompletoDe(personalPorId(25))
const nombreDocenteDemo = nombreCompletoDe(personalPorId(2))
const nombreDocenteLicencia = nombreCompletoDe(personalPorId(4))

export const mockJustificaciones = [
  {
    id_justificacion: 1,
    id_personal: 4, // Marisol Ocaña Colque
    id_tipo_licencia: 1, // Licencia Médica
    fecha_solicitud: '2026-11-01',
    fecha_inicio: '2026-11-01',
    fecha_fin: '2026-11-05',
    dias_solicitados: 5,
    motivo: 'Tratamiento por laringitis aguda y reposo médico prescrito por medicina general de la CNS Policlínico Oruro.',
    documento_adjunto: 'BajaMedica_CNS_MarisolOcana.pdf',
    tipo_documento: 'Certificado Médico CNS / Formulario AVC-04',
    estado: 'Aprobada',
    dictaminado_por: `${nombreDirectora} (Directora)`,
    fecha_dictamen: '2026-11-01 08:30:00',
    observacion_dictamen: 'Aprobado conforme a certificado médico oficial de la Caja Nacional de Salud.',
  },
  {
    id_justificacion: 2,
    id_personal: 2, // Carmen Antonieta Mamani Lima
    id_tipo_licencia: 5, // Capacitación Institucional
    fecha_solicitud: '2026-11-02',
    fecha_inicio: '2026-11-04',
    fecha_fin: '2026-11-05',
    dias_solicitados: 2,
    motivo: 'Participación en el Taller de Estrategias Lógico-Matemáticas convocado por UNEFCO Oruro.',
    documento_adjunto: 'Convocatoria_Taller_UNEFCO_Oruro.pdf',
    tipo_documento: 'Convocatoria Oficial / Constancia de Asistencia',
    estado: 'Pendiente',
    dictaminado_por: '',
    fecha_dictamen: '',
    observacion_dictamen: '',
  },
  {
    id_justificacion: 3,
    id_personal: 25, // Iran Anacely Flores Melendres
    id_tipo_licencia: 2, // Comisión Oficial
    fecha_solicitud: '2026-10-14',
    fecha_inicio: '2026-10-15',
    fecha_fin: '2026-10-16',
    dias_solicitados: 2,
    motivo: 'Mantenimiento preventivo e instalación de equipos en la Dirección Distrital de Educación de Oruro.',
    documento_adjunto: 'Memorandum_DDE_IranFlores.pdf',
    tipo_documento: 'Memorándum de Comisión / Circular Distrital',
    estado: 'Aprobada',
    dictaminado_por: `${nombreDirectora} (Directora)`,
    fecha_dictamen: '2026-10-14 16:45:00',
    observacion_dictamen: 'Comisión oficial autorizada por requerimiento distrital.',
  },
  {
    id_justificacion: 4,
    id_personal: 30, // Rolando Aguilar Flores (Portero)
    id_tipo_licencia: 4, // Permiso Particular
    fecha_solicitud: '2026-10-20',
    fecha_inicio: '2026-10-22',
    fecha_fin: '2026-10-23',
    dias_solicitados: 2,
    motivo: 'Trámite personal impostergable en oficinas de Derechos Reales.',
    documento_adjunto: 'Nota_Solicitud_Permiso_Aguilar.pdf',
    tipo_documento: 'Nota de Solicitud Formal',
    estado: 'Rechazada',
    dictaminado_por: `${nombreDirectora} (Directora)`,
    fecha_dictamen: '2026-10-21 11:20:00',
    observacion_dictamen: 'No procede por coincidir con la jornada de mantenimiento y limpieza general sin personal de relevo.',
  },
]

// ============================================================================
// 9. EVENTOS DE AUDITORÍA Y SEGURIDAD (t_auditoria)
// ============================================================================
export const mockAuditorias = [
  {
    id_auditoria: 1,
    fecha_hora: '2026-11-02 08:15:20',
    usuario: 'admin',
    nombre_responsable: nombreAdmin,
    rol: 'Administrador',
    modulo: 'Autenticación',
    accion: 'Inicio de Sesión',
    descripcion: 'Autenticación exitosa en el sistema institucional mediante credenciales de administrador.',
    ip_origen: '192.168.1.15 (Terminal Secretaría)',
    nivel_severidad: 'Info',
  },
  {
    id_auditoria: 2,
    fecha_hora: '2026-11-01 08:30:15',
    usuario: 'directora',
    nombre_responsable: nombreDirectora,
    rol: 'Directora',
    modulo: 'Licencias',
    accion: 'Dictamen',
    descripcion: `Aprobación de Solicitud de Licencia Médica #1 para ${nombreDocenteLicencia} (5 días laborables).`,
    ip_origen: '192.168.1.10 (Dirección General)',
    nivel_severidad: 'Info',
  },
  {
    id_auditoria: 3,
    fecha_hora: '2026-11-01 08:30:16',
    usuario: 'Sistema',
    nombre_responsable: 'Motor Automático UWE',
    rol: 'Sistema',
    modulo: 'Personal',
    accion: 'Sincronización',
    descripcion: `Actualización automática de estado laboral a "Licencia" para el funcionario ${nombreDocenteLicencia}.`,
    ip_origen: '127.0.0.1 (Servicio Interno)',
    nivel_severidad: 'Info',
  },
  {
    id_auditoria: 4,
    fecha_hora: '2026-10-31 16:45:10',
    usuario: 'secretaria',
    nombre_responsable: nombreSecretario,
    rol: 'Secretaria',
    modulo: 'Biometría',
    accion: 'Enrolamiento',
    descripcion: `Enrolamiento de huella dactilar (Índice Derecho) en sensor HID DigitalPersona 4500 para ${nombreDocenteDemo}.`,
    ip_origen: '192.168.1.15 (Terminal Secretaría)',
    nivel_severidad: 'Info',
  },
  {
    id_auditoria: 5,
    fecha_hora: '2026-10-30 14:10:35',
    usuario: 'admin',
    nombre_responsable: nombreAdmin,
    rol: 'Administrador',
    modulo: 'Horarios',
    accion: 'Modificación',
    descripcion: 'Parametrización de horario escolar semanal para el personal docente de aula (08:00 - 12:30).',
    ip_origen: '192.168.1.15 (Terminal Secretaría)',
    nivel_severidad: 'Info',
  },
  {
    id_auditoria: 6,
    fecha_hora: '2026-10-28 19:22:45',
    usuario: 'directora',
    nombre_responsable: 'Desconocido / Intento Fallido',
    rol: 'Autenticación',
    modulo: 'Autenticación',
    accion: 'Inicio de Sesión',
    descripcion: 'Intento de inicio de sesión fallido: contraseña incorrecta proporcionada para la cuenta "directora".',
    ip_origen: '192.168.1.42 (WiFi Docentes)',
    nivel_severidad: 'Advertencia',
  },
  {
    id_auditoria: 7,
    fecha_hora: '2026-10-26 11:05:12',
    usuario: 'admin',
    nombre_responsable: nombreAdmin,
    rol: 'Administrador',
    modulo: 'Usuarios',
    accion: 'Modificación',
    descripcion: 'Restablecimiento forzado de contraseña de acceso para el usuario "secretaria" con doble confirmación.',
    ip_origen: '192.168.1.15 (Terminal Secretaría)',
    nivel_severidad: 'Crítico',
  },
  {
    id_auditoria: 8,
    fecha_hora: '2026-10-24 09:12:00',
    usuario: 'admin',
    nombre_responsable: nombreAdmin,
    rol: 'Administrador',
    modulo: 'Usuarios',
    accion: 'Creación',
    descripcion: `Creación de cuenta de acceso institucional 1:1 para el funcionario ${nombreDocenteDemo} (rol Docente).`,
    ip_origen: '192.168.1.15 (Terminal Secretaría)',
    nivel_severidad: 'Info',
  },
]

// ============================================================================
// 10. CALENDARIO ESCOLAR Y MESES (Reportes)
// ============================================================================
export const mockMeses = [
  { id: 1, nombre: 'Enero', diasHabiles: 21 },
  { id: 2, nombre: 'Febrero', diasHabiles: 20 },
  { id: 3, nombre: 'Marzo', diasHabiles: 22 },
  { id: 4, nombre: 'Abril', diasHabiles: 21 },
  { id: 5, nombre: 'Mayo', diasHabiles: 20 },
  { id: 6, nombre: 'Junio', diasHabiles: 21 },
  { id: 7, nombre: 'Julio', diasHabiles: 15 }, // Receso invernal
  { id: 8, nombre: 'Agosto', diasHabiles: 21 },
  { id: 9, nombre: 'Septiembre', diasHabiles: 22 },
  { id: 10, nombre: 'Octubre', diasHabiles: 22 },
  { id: 11, nombre: 'Noviembre', diasHabiles: 21 },
  { id: 12, nombre: 'Diciembre', diasHabiles: 10 }, // Cierre de gestión
]

// ============================================================================
// 11. SINCRONIZACIÓN DE VERSIÓN DE SEMILLA EN LOCALSTORAGE
// ============================================================================
export const MOCK_DATA_VERSION = '2026-11-sanjines-v2'

export function sincronizarVersionMockStorage() {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    if (window.localStorage.getItem('biocheck_mock_version') === MOCK_DATA_VERSION) return
    const llavesObsoletas = [
      'biocheck_personal_data',
      'biocheck_usuarios_data',
      'biocheck_huellas_data',
      'biocheck_turnos_data',
      'biocheck_asignaciones_data',
      'biocheck_asistencia_data',
      'biocheck_justificaciones_data',
      'biocheck_auditoria_data',
      'biocheck_auth_session',
    ]
    for (const key of llavesObsoletas) {
      window.localStorage.removeItem(key)
    }
    window.localStorage.setItem('biocheck_mock_version', MOCK_DATA_VERSION)
  } catch (err) {
    console.warn('No se pudo sincronizar la versión de datos demo en localStorage:', err)
  }
}

// ============================================================================
// EXPORTACIÓN POR DEFECTO CONSOLIDADORA
// ============================================================================
export default {
  roles: mockRoles,
  rolesMap: mockRolesMap,
  cargos: mockCargos,
  personal: mockPersonal,
  usuarios: mockUsuarios,
  usuariosDemo: mockUsuariosDemo,
  huellas: mockHuellas,
  turnos: mockTurnos,
  diasSemana: mockDiasSemana,
  personalPresentacion: mockPersonalPresentacion,
  asignaciones: mockAsignaciones,
  generarAsistencias: generarMockAsistencias,
  justificaciones: mockJustificaciones,
  auditorias: mockAuditorias,
  meses: mockMeses,
  version: MOCK_DATA_VERSION,
}
