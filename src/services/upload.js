import api from './api';

export async function subirArchivo(file, opts = {}) {
  const form = new FormData();
  form.append('file', file);
  const params = new URLSearchParams();
  if (opts.type && opts.id) {
    params.set('type', opts.type);
    params.set('id', opts.id);
  }
  const { data } = await api.post(`/upload/single${params.toString() ? `?${params.toString()}` : ''}`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data; // expected: saved file info
}

export function urlDescarga(filename) {
  // backend sirve /api/upload/file/:filename
  return `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'}/upload/file/${encodeURIComponent(filename)}`;
}

export async function listarArchivos() {
  const { data } = await api.get('/upload/list');
  return data;
}

export async function listarArchivosPorEntidad(tipo, id) {
  const { data } = await api.get(`/upload/by-entity/${encodeURIComponent(tipo)}/${encodeURIComponent(id)}`);
  return data;
}

export async function listarArchivosGrupo(id) {
  const { data } = await api.get(`/upload/by-group/${encodeURIComponent(id)}`);
  return data;
}

export async function eliminarArchivo(id) {
  const { data } = await api.delete(`/upload/${id}`);
  return data;
}

export async function descargarArchivo(filename) {
  return api.get(`/upload/file/${encodeURIComponent(filename)}`, {
    responseType: 'blob',
  });
}
