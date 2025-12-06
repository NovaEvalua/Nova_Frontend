import api from './api';

export async function listarCertificados(params = {}) {
  const { data } = await api.get('/certificados', { params });
  return data;
}

export async function listarMisCertificados() {
  const { data } = await api.get('/certificados/mis-certificados');
  return data;
}

export async function certificadosPorEstudiante(estudianteId) {
  const { data } = await api.get(`/certificados/estudiante/${estudianteId}`);
  return data;
}

export async function certificadosPorEvaluacion(evaluacionId) {
  const { data } = await api.get(`/certificados/evaluacion/${evaluacionId}`);
  return data;
}

export async function verificarCertificado(numeroCertificado) {
  const { data } = await api.post('/certificados/verificar', { numeroCertificado });
  return data;
}

