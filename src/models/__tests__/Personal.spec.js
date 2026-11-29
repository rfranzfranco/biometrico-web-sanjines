import { describe, it, expect } from 'vitest'
import { Personal } from '../Personal.js'

describe('Personal.js - Modelo MVVM de Funcionario Escolar', () => {
  it('instancia correctamente un funcionario administrativo con carga_horaria null', () => {
    const funcionario = new Personal({
      id_personal: 1,
      nombres: 'María Elena',
      apellido_paterno: 'Vásquez',
      apellido_materno: 'Gómez',
      ci: '3514892',
      id_cargo: 1,
      carga_horaria: null,
      cargo: {
        id_cargo: 1,
        nombre_cargo: 'Directora Institucional',
        tipo_personal: 'Administrativo',
      },
    })

    expect(funcionario.nombreCompleto).toBe('María Elena Vásquez Gómez')
    expect(funcionario.ci).toBe('3514892')
    expect(funcionario.esAdministrativo()).toBe(true)
    expect(funcionario.esDocente()).toBe(false)
    expect(funcionario.carga_horaria).toBeNull()
    expect(funcionario.textoCargaHoraria).toBe('No aplica')
  })

  it('determina correctamente si un funcionario es docente y preserva carga horaria mensual', () => {
    const docente = new Personal({
      id_personal: 4,
      nombres: 'Juan Carlos',
      apellido_paterno: 'Pérez',
      apellido_materno: 'Morales',
      id_cargo: 4,
      carga_horaria: 88,
      asignatura_grado: 'MAEP 4° "A"',
      cargo: {
        id_cargo: 4,
        nombre_cargo: 'Docente de Aula Primaria',
        tipo_personal: 'Docente',
      },
    })

    expect(docente.nombreCompleto).toBe('Juan Carlos Pérez Morales')
    expect(docente.esDocente()).toBe(true)
    expect(docente.esAdministrativo()).toBe(false)
    expect(docente.carga_horaria).toBe(88)
    expect(docente.textoCargaHoraria).toBe('88 hrs/mes')
    expect(docente.asignatura_grado).toBe('MAEP 4° "A"')
  })

  it('identifica correctamente estados Activo, Licencia y Baja Lógica', () => {
    const activo = new Personal({ estado_laboral: 'Activo' })
    const licencia = new Personal({ estado_laboral: 'Licencia' })
    const baja = new Personal({ estado_laboral: 'Baja Lógica' })

    expect(activo.estaActivo()).toBe(true)
    expect(activo.esBajaLogica()).toBe(false)
    expect(activo.varianteEstado).toBe('success')

    expect(licencia.estaEnLicencia()).toBe(true)
    expect(licencia.varianteEstado).toBe('warning')

    expect(baja.esBajaLogica()).toBe(true)
    expect(baja.estaActivo()).toBe(false)
    expect(baja.varianteEstado).toBe('danger')
  })
})
