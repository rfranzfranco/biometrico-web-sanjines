import { describe, it, expect } from 'vitest'
import { testConnection, pool } from '../db.js'

describe('Conexión a Base de Datos bd_biocheck_web_sanjines', () => {
  it('debe conectarse exitosamente a MySQL Workbench', async () => {
    const health = await testConnection()
    expect(health.ok).toBe(true)
    expect(health.database).toBe('bd_biocheck_web_sanjines')
  })

  it('debe verificar la existencia de las 12 tablas en el esquema', async () => {
    const [rows] = await pool.query('SHOW TABLES')
    expect(rows.length).toBe(12)
  })

  it('debe leer los 35 funcionarios oficiales de la tabla t_personal', async () => {
    const [rows] = await pool.query('SELECT COUNT(*) AS total FROM t_personal')
    expect(rows[0].total).toBe(35)
  })

  it('debe validar el catálogo oficial de 9 cargos escolares en t_cargo', async () => {
    const [cargos] = await pool.query('SELECT id_cargo, nombre_cargo FROM t_cargo ORDER BY id_cargo ASC')
    expect(cargos.length).toBe(9)
    expect(cargos.find((c) => c.id_cargo === 2)?.nombre_cargo).toBe('Docente de Aula')
    expect(cargos.find((c) => c.id_cargo === 3)?.nombre_cargo).toBe('Técnica Tecnológica')
    expect(cargos.find((c) => c.id_cargo === 7)?.nombre_cargo).toBe('Secretario(a)')
    expect(cargos.find((c) => c.id_cargo === 9)?.nombre_cargo).toBe('Portero(a)')
  })

  it('debe validar los 5 tipos de justificación oficiales en t_tipo_justificacion', async () => {
    const [tipos] = await pool.query('SELECT id_tipo_justificacion, nombre_tipo FROM t_tipo_justificacion ORDER BY id_tipo_justificacion ASC')
    expect(tipos.length).toBe(5)
    expect(tipos[0].nombre_tipo).toBe('Licencia Médica')
    expect(tipos[1].nombre_tipo).toBe('Comisión Oficial')
    expect(tipos[2].nombre_tipo).toBe('Duelo Familiar')
    expect(tipos[3].nombre_tipo).toBe('Permiso Particular')
    expect(tipos[4].nombre_tipo).toBe('Capacitación Institucional')
  })

  it('debe comprobar que los caracteres especiales UTF-8 no tengan signos ?? ni mojibake', async () => {
    const [personal] = await pool.query('SELECT nombres, apellido_paterno, apellido_materno, asignatura_grado FROM t_personal')
    const jsonStr = JSON.stringify(personal)
    expect(jsonStr).not.toContain('??')
    expect(jsonStr).not.toContain('\uFFFD')
    expect(personal.some((p) => p.apellido_paterno === 'Montaño')).toBe(true)
    expect(personal.some((p) => p.apellido_paterno === 'Pérez')).toBe(true)
  })

  it('debe validar la existencia de los 4 roles RBAC', async () => {
    const [rows] = await pool.query('SELECT nombre_rol FROM t_rol ORDER BY id_rol ASC')
    const nombres = rows.map((r) => r.nombre_rol)
    expect(nombres).toContain('Directora')
    expect(nombres.some((n) => n.startsWith('Secretari'))).toBe(true)
    expect(nombres).toContain('Administrador')
    expect(nombres).toContain('Docente')
  })
})
