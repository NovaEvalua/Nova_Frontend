import api from './api';

export async function reporteGeneral(params = {}) {
  const { data } = await api.get('/reportes/general', { params });
  return data;
}

export async function reporteEvaluaciones(params = {}) {
  const { data } = await api.get('/reportes/evaluaciones', { params });
  return data;
}

