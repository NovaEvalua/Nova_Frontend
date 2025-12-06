import api from "./api";

export async function login({ usuario, contrasena, rol }) {
  const { data } = await api.post("/auth/login", { usuario, contrasena: contrasena, rol });
  return data; // { access_token, user }
}

export async function forgotPassword(correo) {
  const { data } = await api.post("/auth/forgot-password", { correo });
  return data;
}

export async function resetPassword(token, contrasenaNueva) {
  const { data } = await api.post("/auth/reset-password", { token, contrasenaNueva });
  return data;
}
