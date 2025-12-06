import "../assets/Styles/RecuperarContrasena.css";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import senaLogo from "../assets/img/sena-logo.png";
import { forgotPassword } from "../services/auth";

function RecuperarContrasena() {
  const navigate = useNavigate();
  const [correo, setCorreo] = useState("");
  const [cargando, setCargando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!correo) {
      alert("Por favor ingresa tu correo electrónico.");
      return;
    }

    try {
      setCargando(true);
      const resp = await forgotPassword(correo);
      const link = resp?.resetLink ? `\nEnlace de prueba: ${resp.resetLink}` : "";
      alert(`Si el correo existe, enviaremos un enlace de recuperación.${link}`);
      navigate("/login");
    } catch (err) {
      const msg = err?.response?.data?.message || "No se pudo enviar el enlace";
      alert(Array.isArray(msg) ? msg.join(", ") : msg);
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="recover-page">
      <div className="recover-box">
        <img src={senaLogo} alt="Logo SENA" className="logo-sena" />

        <div className="recover-header">
          <h1>Recuperar contraseña</h1>
          <p>Ingresa tu correo electrónico para restablecer tu contraseña</p>
        </div>

        <form onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Correo electrónico"
            className="recover-input"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
          />

          <button type="submit" className="recover-button">
            {cargando ? "Enviando..." : "Enviar enlace"}
          </button>

          <p className="back-to-login" onClick={() => navigate("/login")}>
            ← Volver al inicio de sesión
          </p>
        </form>

        <div className="recover-footer">
          <p>© 2025 Plataforma Nova - SENA</p>
        </div>
      </div>
    </div>
  );
}

export default RecuperarContrasena;
