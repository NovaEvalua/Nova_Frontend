import "../assets/Styles/Login.css";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import senaLogo from "../assets/img/sena-logo.png";
import { useAuth } from "../context/useAuth";
import { login as loginApi } from "../services/auth";

function Login() {
  const navigate = useNavigate();
  const [role, setRole] = useState("estudiante");
  const [usuario, setUsuario] = useState("");
  const [contrasena, setContrasena] = useState("");
  const { login: setAuth } = useAuth();

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!usuario || !contrasena) {
      alert("Por favor completa todos los campos.");
      return;
    }

    try {
      const resp = await loginApi({ usuario, contrasena, rol: role });
      setAuth(resp);
      const destino = resp?.user?.rol === "administrador" ? "/admin" : `/${resp?.user?.rol || role}`;
      navigate(destino);
    } catch (err) {
      const msg = err?.response?.data?.message || "Error de inicio de sesión";
      alert(Array.isArray(msg) ? msg.join(", ") : msg);
    }
  };

  const handleForgotPassword = () => {
    navigate("/recuperar-contrasena");
  };

  return (
    <div className="login-page">
      <div className="login-box">
        <img src={senaLogo} alt="Logo SENA" className="logo-sena" />

        <div className="login-header">
          <h1>Bienvenido a Nova</h1>
          <p>Plataforma de gestión de proyectos</p>
        </div>

        <form className="login-form" onSubmit={handleLogin}>
          <input
            type="text"
            placeholder="Usuario"
            className="input-field"
            value={usuario}
            onChange={(e) => setUsuario(e.target.value)}
          />
          <input
            type="password"
            placeholder="Contraseña"
            className="input-field"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
          />
          <select
            className="select-role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="estudiante">Estudiante</option>
            <option value="evaluador">Evaluador</option>
            <option value="administrador">Administrador</option>
          </select>

          <button type="submit" className="login-button">
            Iniciar sesión
          </button>

          {/* Enlace de recuperación de contraseña */}
          <p className="forgot-password" onClick={handleForgotPassword}>
            ¿Olvidaste tu contraseña?
          </p>
        </form>

        <div className="login-footer">
          <p>© 2025 Plataforma Nova - SENA</p>
        </div>
      </div>
    </div>
  );
}

export default Login;

