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

  it('debe leer los 15 funcionarios de la tabla t_personal', async () => {
    const [rows] = await pool.query('SELECT COUNT(*) AS total FROM t_personal')
    expect(rows[0].total).toBe(15)
  })

  it('debe validar la existencia de los 4 roles RBAC', async () => {
    const [rows] = await pool.query('SELECT nombre_rol FROM t_rol ORDER BY id_rol ASC')
    const nombres = rows.map((r) => r.nombre_rol)
    expect(nombres).toContain('Directora')
    expect(nombres).toContain('Secretaria')
    expect(nombres).toContain('Administrador')
    expect(nombres).toContain('Docente')
  })
})
