import { describe, it, expect } from 'vitest'
import { TipoLicencia } from '../../models/TipoLicencia.js'
import {
  mockRoles,
  mockRolesMap,
  mockCargos,
  mockPersonal,
  mockUsuarios,
  mockUsuariosDemo,
  mockHuellas,
  mockPersonalPresentacion,
  mockAsignaciones,
  generarMockAsistencias,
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
    const tieneDirectora = mockCargos.some((c) => c.nombre_cargo.includes('Director'))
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

  it('mantiene integridad referencial y CI/celular reales en todos los módulos demo', () => {
    const personalIds = new Set(mockPersonal.map((p) => p.id_personal))
    const cargoIds = new Set(mockCargos.map((c) => c.id_cargo))
    const tipoLicenciaIds = new Set(Object.values(TipoLicencia.TIPOS).map((t) => t.id))

    expect(mockPersonal).toHaveLength(35)
    for (const p of mockPersonal) {
      expect(cargoIds.has(p.id_cargo)).toBe(true)
    }

    for (const u of mockUsuarios) {
      expect(personalIds.has(u.id_personal)).toBe(true)
    }

    for (const demo of mockUsuariosDemo) {
      const funcionario = mockPersonal.find((p) => p.id_personal === demo.datos.id_personal)
      expect(funcionario).toBeDefined()
      expect(demo.datos.ci).toBe(funcionario.ci)
      expect(demo.datos.celular).toBe(funcionario.celular)
    }

    for (const h of mockHuellas) {
      expect(personalIds.has(h.id_personal)).toBe(true)
    }

    for (const pres of mockPersonalPresentacion) {
      expect(personalIds.has(pres.id_personal)).toBe(true)
    }

    for (const asig of mockAsignaciones) {
      expect(personalIds.has(asig.id_personal)).toBe(true)
    }

    for (const asist of generarMockAsistencias('2026-11-14')) {
      expect(personalIds.has(asist.id_personal)).toBe(true)
    }

    for (const j of mockJustificaciones) {
      expect(personalIds.has(j.id_personal)).toBe(true)
      expect(tipoLicenciaIds.has(j.id_tipo_licencia)).toBe(true)
    }
  })
})
