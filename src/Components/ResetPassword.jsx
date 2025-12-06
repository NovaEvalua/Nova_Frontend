import "../assets/Styles/RecuperarContrasena.css";
import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import senaLogo from "../assets/img/sena-logo.png";
import { resetPassword } from "../services/auth";

function ResetPassword() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [token, setToken] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    const t = params.get("token");
    if (t) setToken(t);
  }, [params]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      alert("Token de recuperación faltante.");
      return;
    }
    if (!contrasena || contrasena.length < 6) {
      alert("La nueva contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (contrasena !== confirmar) {
      alert("Las contraseñas no coinciden.");
      return;
    }
    try {
      setCargando(true);
      await resetPassword(token, contrasena);
      alert("Contraseña actualizada. Inicia sesión.");
      navigate("/login");
    } catch (err) {
      const msg = err?.response?.data?.message || "No se pudo restablecer la contraseña";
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
          <h1>Restablecer contraseña</h1>
          <p>Ingresa tu nueva contraseña</p>
        </div>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Token"
            className="recover-input"
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
          <input
            type="password"
            placeholder="Nueva contraseña"
            className="recover-input"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
          />
          <input
            type="password"
            placeholder="Confirmar contraseña"
            className="recover-input"
            value={confirmar}
            onChange={(e) => setConfirmar(e.target.value)}
          />

          <button type="submit" className="recover-button" disabled={cargando}>
            {cargando ? "Actualizando..." : "Restablecer contraseña"}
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

export default ResetPassword;
