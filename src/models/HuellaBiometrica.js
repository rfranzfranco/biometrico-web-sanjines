/**
 * Entidad HuellaBiometrica según t_huella_biometrica y SDK DigitalPersona.
 */
export class HuellaBiometrica {
  constructor({
    id_huella = 0,
    id_personal = 0,
    numero_dedo = 2,
    calidad_muestra = 100,
    fecha_registro = new Date().toISOString(),
  } = {}) {
    this.id_huella = Number(id_huella)
    this.id_personal = Number(id_personal)
    this.numero_dedo = Number(numero_dedo)
    this.calidad_muestra = Number(calidad_muestra)
    this.fecha_registro = String(fecha_registro)
  }

  static NOMBRES_DEDOS = [
    'Pulgar Derecho',
    'Índice Derecho',
    'Medio Derecho',
    'Anular Derecho',
    'Meñique Derecho',
    'Pulgar Izquierdo',
    'Índice Izquierdo',
    'Medio Izquierdo',
    'Anular Izquierdo',
    'Meñique Izquierdo',
  ]

  get nombreDedo() {
    const idx = this.numero_dedo - 1
    return HuellaBiometrica.NOMBRES_DEDOS[idx] || `Dedo #${this.numero_dedo}`
  }
}
