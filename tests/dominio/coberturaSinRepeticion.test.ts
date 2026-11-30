import { describe, it, expect } from 'vitest';
import { generarTandaPreguntas } from '../../src/dominio/servicios/generadorTanda.ts';
import {
  actualizarProgresoConRespuesta,
  crearProgresoInicial,
} from '../../src/dominio/servicios/gestorProgreso.ts';
import {
  Cuatrimestre,
  Pregunta,
  TipoPregunta,
  UnidadTematica,
} from '../../src/dominio/modelos/tiposPregunta.ts';
import { ConfiguracionSesion } from '../../src/dominio/modelos/tiposSesion.ts';

function crearBancoSintetico(cantidad: number): Pregunta[] {
  return Array.from({ length: cantidad }, (_, i) => ({
    id: `p-${i + 1}`,
    cuatrimestre: Cuatrimestre.PRIMERO,
    unidad: UnidadTematica.U1,
    tipo: TipoPregunta.VERDADERO_FALSO,
    enunciado: `Pregunta sintética ${i + 1}`,
    opciones: [
      { id: 'v', texto: 'Verdadero' },
      { id: 'f', texto: 'Falso' },
    ],
    respuestasCorrectas: ['v'],
    justificacion: 'Justificación',
  }));
}

describe('Dominio: Cobertura completa del banco sin repetición entre evaluaciones', () => {
  const config10: ConfiguracionSesion = {
    cuatrimestre: 'AMBOS',
    unidadesFiltro: [],
    tipoFiltro: 'TODOS',
    tamanoTanda: 10,
    modo: 'INMEDIATO',
  };

  it('debe cubrir 20 preguntas en 2 tandas de 10 sin repetir ninguna pregunta', () => {
    const banco = crearBancoSintetico(20);
    const vistas: string[] = [];

    const tanda1 = generarTandaPreguntas(banco, config10, [], [], vistas);
    expect(tanda1).toHaveLength(10);
    vistas.push(...tanda1.map((p) => p.id));

    const tanda2 = generarTandaPreguntas(banco, config10, [], [], vistas);
    expect(tanda2).toHaveLength(10);

    const ids1 = new Set(tanda1.map((p) => p.id));
    const ids2 = new Set(tanda2.map((p) => p.id));
    const interseccion = [...ids1].filter((id) => ids2.has(id));
    const union = new Set([...ids1, ...ids2]);

    expect(interseccion).toHaveLength(0);
    expect(union.size).toBe(20);
  });

  it('debe incluir obligatoriamente las últimas 5 preguntas no vistas al completar un banco de 25', () => {
    const banco = crearBancoSintetico(25);
    const vistas = new Set<string>();

    for (let i = 0; i < 3; i++) {
      const tanda = generarTandaPreguntas(banco, config10, [], [], [...vistas]);
      expect(tanda).toHaveLength(10);
      // Nunca debe haber duplicados dentro de una misma tanda
      expect(new Set(tanda.map((p) => p.id)).size).toBe(10);
      tanda.forEach((p) => vistas.add(p.id));
    }

    expect(vistas.size).toBe(25);
  });

  it('debe registrar cada pregunta respondida en idsPreguntasVistas sin duplicados', () => {
    const [p1] = crearBancoSintetico(1);
    let progreso = crearProgresoInicial();

    progreso = actualizarProgresoConRespuesta(progreso, p1, {
      idPregunta: p1.id,
      opcionesSeleccionadas: ['v'],
      puntajeObtenido: 1,
      estado: 'CORRECTA',
      fechaRespuesta: new Date().toISOString(),
    });
    progreso = actualizarProgresoConRespuesta(progreso, p1, {
      idPregunta: p1.id,
      opcionesSeleccionadas: ['f'],
      puntajeObtenido: 0,
      estado: 'INCORRECTA',
      fechaRespuesta: new Date().toISOString(),
    });

    expect(progreso.idsPreguntasVistas).toEqual(['p-1']);
  });
});
