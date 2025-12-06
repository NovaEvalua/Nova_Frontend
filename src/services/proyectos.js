import api from './api';

export async function listarProyectos(params = {}) {
  const { data } = await api.get('/proyectos', { params });
  return data;
}

export async function crearProyecto(body) {
  const { data } = await api.post('/proyectos', body);
  return data;
}

export async function actualizarProyecto(id, body) {
  const { data } = await api.put(`/proyectos/${id}`, body);
  return data;
}

export async function cambiarEstadoProyecto(id, body) {
  const { data } = await api.put(`/proyectos/${id}/estado`, body);
  return data;
}

export async function asignarEvaluadorProyecto(id, evaluadorId) {
  const { data } = await api.put(`/proyectos/${id}/asignar-evaluador`, { evaluadorId });
  return data;
}

export async function asignarInstructorProyecto(id, instructorId) {
  const { data } = await api.post(`/proyectos/${id}/instructores`, { instructorId });
  return data;
}

export async function desasignarInstructorProyecto(id, instructorId) {
  const { data } = await api.delete(`/proyectos/${id}/instructores/${instructorId}`);
  return data;
}

export async function obtenerMisProyectos(params = {}) {
  const { data } = await api.get('/proyectos/mis-proyectos', { params });
  return data;
}

export async function obtenerProyectosAsignados(params = {}) {
  const { data } = await api.get('/proyectos/asignados', { params });
  return data;
}

export async function obtenerRankingProyecto(id, params = {}) {
  const { data } = await api.get(`/proyectos/${id}/ranking`, { params });
  return data;
}
