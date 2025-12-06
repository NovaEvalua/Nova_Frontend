import api from './api';

export async function listarEvaluaciones(params = {}) {
  const { data } = await api.get('/evaluaciones', { params });
  return data;
}

export async function listarMisEvaluaciones(params = {}) {
  const { data } = await api.get('/evaluaciones/mis-evaluaciones', { params });
  return data;
}

export async function listarEvaluacionesPorEstudiante(estudianteId, params = {}) {
  const { data } = await api.get(`/evaluaciones/estudiante/${estudianteId}`, { params });
  return data;
}

export async function crearEvaluacion(body) {
  const { data } = await api.post('/evaluaciones', body);
  return data;
}

export async function asignarEstudiantesEvaluacion(id, estudiantesIds) {
  const { data } = await api.patch(`/evaluaciones/${id}/estudiantes`, { estudiantesIds });
  return data;
}

export async function actualizarEvaluacion(id, body) {
  const { data } = await api.patch(`/evaluaciones/${id}`, body);
  return data;
}

export async function cambiarEstadoEvaluacion(id, body) {
  const { data } = await api.patch(`/evaluaciones/${id}/estado`, body);
  return data;
}
