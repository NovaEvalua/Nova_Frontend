import api from './api';

export async function crearCalificacion(body) {
  const { data } = await api.post('/calificaciones', body);
  return data;
}

export async function crearCalificacionMasiva(body) {
  const { data } = await api.post('/calificaciones/masiva', body);
  return data;
}

export async function obtenerCalificacionesPorEvaluacion(evaluacionId) {
  const { data } = await api.get(`/calificaciones/evaluacion/${evaluacionId}`);
  return data;
}

export async function obtenerMisCalificaciones() {
  const { data } = await api.get('/calificaciones/mis-calificaciones');
  return data;
}

export async function obtenerPromedioEvaluacion(evaluacionId) {
  const { data } = await api.get(`/calificaciones/evaluacion/${evaluacionId}/promedio`);
  return data; // { evaluacionId, promedio, mensaje }
}
