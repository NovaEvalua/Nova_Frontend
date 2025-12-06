import api from './api';

export async function listarUsuarios() {
  const { data } = await api.get('/usuarios');
  return data;
}

export async function crearUsuario({ nombre, apellidos, correo, password, rol }) {
  // Usamos contraseña para evitar problemas de encoding
  const payload = {
    nombre,
    apellidos,
    correo,
    contrasena: password,
    rol,
  };
  const { data } = await api.post('/usuarios', payload);
  return data;
}

export async function eliminarUsuario(id) {
  const { data } = await api.delete(`/usuarios/${id}`);
  return data;
}

export async function actualizarUsuario(id, body) {
  const { data } = await api.put(`/usuarios/${id}`, body);
  return data;
}

export async function cargaMasivaUsuarios(file) {
  const form = new FormData();
  form.append('file', file);
  const { data } = await api.post('/usuarios/carga-masiva', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}
