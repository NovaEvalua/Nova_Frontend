import api from './api';

export async function obtenerMisAsignacionesEstudiante() {
  const { data } = await api.get('/asignaciones/estudiante/mis-asignaciones');
  return data;
}

export async function obtenerMisAsignacionesEvaluador() {
  const { data } = await api.get('/asignaciones/mis-asignaciones');
  return data;
}

export async function asignarProyecto({ proyectoId, evaluadorId, estudianteId }) {
  const { data } = await api.post('/asignaciones/asignar-proyecto', { proyectoId, evaluadorId, estudianteId });
  return data;
}

export async function asignarProyectoAFicha({ proyectoId, evaluadorId, fichaId }) {
  const { data } = await api.post('/asignaciones/asignar-proyecto-ficha', { proyectoId, evaluadorId, fichaId });
  return data;
}

export async function actualizarAsignacion(id, body) {
  const { data } = await api.put(`/asignaciones/${id}`, body);
  return data;
}

export async function listarAsignacionesPorProyecto(proyectoId) {
  const { data } = await api.get(`/asignaciones/proyecto/${proyectoId}`);
  return data;
}
