import api from "./api";

export async function crearGrupo(payload) {
  const { data } = await api.post("/grupos", payload);
  return data;
}

export async function listarGruposPorProyecto(proyectoId) {
  const { data } = await api.get(`/grupos/proyecto/${proyectoId}`);
  return data;
}

export async function actualizarGrupo(id, payload) {
  const { data } = await api.patch(`/grupos/${id}`, payload);
  return data;
}
