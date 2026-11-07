import { describe, it, expect } from 'vitest'
import {
  mockRoles,
  mockRolesMap,
  mockCargos,
  mockPersonal,
  mockUsuarios,
  mockTurnos,
  mockJustificaciones,
  mockAuditorias,
} from '../mockData.js'

describe('mockData.js - Banco de Datos Simulados Institucionales', () => {
  it('provee los 4 roles normativos del PRD (Directora, Secretaria, Admin, Docente)', () => {
    expect(mockRoles).toHaveLength(4)
    const nombresRoles = mockRoles.map((r) => r.nombre_rol)
    expect(nombresRoles).toContain('Directora')
    expect(nombresRoles).toContain('Secretaria')
    expect(nombresRoles).toContain('Administrador')
    expect(nombresRoles).toContain('Docente')

    expect(mockRolesMap[1].nombre_rol).toBe('Directora')
    expect(mockRolesMap[2].nombre_rol).toBe('Secretaria')
    expect(mockRolesMap[3].nombre_rol).toBe('Administrador')
    expect(mockRolesMap[4].nombre_rol).toBe('Docente')
  })

  it('provee el catálogo oficial de cargos escolares', () => {
    expect(mockCargos.length).toBeGreaterThanOrEqual(8)
    const tieneDirectora = mockCargos.some((c) => c.nombre_cargo.includes('Directora'))
    const tieneDocente = mockCargos.some((c) => c.tipo_personal === 'Docente')
    expect(tieneDirectora).toBe(true)
    expect(tieneDocente).toBe(true)
  })

  it('provee la nómina de funcionarios con datos íntegros y válidos', () => {
    expect(mockPersonal.length).toBeGreaterThanOrEqual(5)
    for (const p of mockPersonal) {
      expect(p.id_personal).toBeDefined()
      expect(p.ci).toBeTruthy()
      expect(p.nombres).toBeTruthy()
      expect(p.apellido_paterno).toBeTruthy()
    }
  })

  it('provee cuentas de usuario institucionales con relación 1:1', () => {
    expect(mockUsuarios.length).toBeGreaterThanOrEqual(4)
    const idsPersonales = mockUsuarios.map((u) => u.id_personal)
    const idsUnicos = new Set(idsPersonales)
    expect(idsPersonales.length).toBe(idsUnicos.size)
  })

  it('configura turnos con la tolerancia normativa de 5 minutos', () => {
    const turnoManana = mockTurnos.find((t) => t.id_turno === 1)
    expect(turnoManana).toBeDefined()
    expect(turnoManana.tolerancia_minutos).toBe(5)
  })

  it('provee registros de justificaciones y auditorías de seguridad', () => {
    expect(mockJustificaciones.length).toBeGreaterThanOrEqual(4)
    expect(mockAuditorias.length).toBeGreaterThanOrEqual(5)
  })
})
