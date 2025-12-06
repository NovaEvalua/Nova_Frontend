import api from './api';

export async function listarFichasActivas() {
  const { data } = await api.get('/fichas/activas');
  return data;
}

export async function asignarEstudianteAFicha(fichaId, estudianteId) {
  const { data } = await api.post(`/fichas/${fichaId}/estudiantes`, { estudianteId });
  return data;
}

export async function desasignarEstudianteDeFicha(fichaId, estudianteId) {
  const { data } = await api.delete(`/fichas/${fichaId}/estudiantes/${estudianteId}`);
  return data;
}

export async function listarFichas(params = {}) {
  const { data } = await api.get('/fichas', { params });
  return data;
}

export async function obtenerFicha(id) {
  const { data } = await api.get(`/fichas/${id}`);
  return data;
}

export async function crearFicha(body) {
  const { data } = await api.post('/fichas', body);
  return data;
}

export async function actualizarFicha(id, body) {
  const { data } = await api.patch(`/fichas/${id}`, body);
  return data;
}

export async function eliminarFicha(id) {
  const { data } = await api.delete(`/fichas/${id}`);
  return data;
}
