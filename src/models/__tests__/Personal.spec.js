import { describe, it, expect } from 'vitest'
import { Personal } from '../Personal.js'

describe('Personal.js - Modelo MVVM de Funcionario Escolar', () => {
  it('instancia correctamente un funcionario y computa su nombreCompleto', () => {
    const funcionario = new Personal({
      id_personal: 1,
      nombres: 'María Elena',
      apellido_paterno: 'Vásquez',
      apellido_materno: 'Gómez',
      ci: '3514892',
      id_cargo: 1,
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
  })

  it('determina correctamente si un funcionario es docente', () => {
    const docente = new Personal({
      id_personal: 4,
      nombres: 'Juan Carlos',
      apellido_paterno: 'Pérez',
      apellido_materno: 'Morales',
      id_cargo: 4,
      cargo: {
        id_cargo: 4,
        nombre_cargo: 'Docente de Aula Primaria',
        tipo_personal: 'Docente',
      },
    })

    expect(docente.nombreCompleto).toBe('Juan Carlos Pérez Morales')
    expect(docente.esDocente()).toBe(true)
    expect(docente.esAdministrativo()).toBe(false)
  })
})
