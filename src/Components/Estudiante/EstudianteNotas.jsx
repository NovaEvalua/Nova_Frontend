import Navbar from "../Navbar";
import Footer from "../Footer";
import "../../assets/Styles/EstudianteNotas.css";
import { FaChartBar } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "../../context/useAuth";
import { listarEvaluacionesPorEstudiante } from "../../services/evaluaciones";
import { obtenerCalificacionesPorEvaluacion } from "../../services/calificaciones";

function EstudianteNotas() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const calcularNotaFinal = (califs) => {
    if (!Array.isArray(califs) || califs.length === 0) return null;
    const normalizados = califs
      .filter((c) => c.puntajeMaximo)
      .map((c) => Number(c.puntaje) / Number(c.puntajeMaximo));
    if (!normalizados.length) return null;
    const avg = normalizados.reduce((a, b) => a + b, 0) / normalizados.length;
    return Math.round(avg * 10000) / 100; // porcentaje con 2 decimales
  };

  useEffect(() => {
    (async () => {
      if (!user?.id) return;
      try {
        setCargando(true);
        const evals = await listarEvaluacionesPorEstudiante(user.id);
        const notas = await Promise.all(
          evals.map(async (ev) => {
            const evalId = ev._id || ev.id;
            try {
              const califsResp = await obtenerCalificacionesPorEvaluacion(evalId);
              const califs = Array.isArray(califsResp) ? califsResp : [];
              const notaFinal = calcularNotaFinal(califs);
              return {
                nombre: ev.titulo || ev.nombre,
                estado: ev.estado,
                fechaFin: ev.fechaFin,
                notaFinal,
                observacionesDetalladas: califs
                  .filter((c) => c.comentarios)
                  .map((c) => ({
                    evaluadorId: c.calificadoPorId,
                    comentario: c.comentarios,
                  })),
              };
            } catch {
              return {
                nombre: ev.titulo || ev.nombre,
                estado: ev.estado,
                fechaFin: ev.fechaFin,
                notaFinal: null,
                observacionesDetalladas: [],
              };
            }
          }),
        );
        setRows(notas);
      } catch (err) {
        const msg =
          err?.response?.data?.message || "Error cargando notas";
        setError(Array.isArray(msg) ? msg.join(", ") : msg);
      } finally {
        setCargando(false);
      }
    })();
  }, [user?.id]);

  return (
    <>
      <Navbar />
      <main className="notas-main">
        <div className="notas-header">
          <FaChartBar className="notas-icon" />
          <h2>Notas</h2>
          <p>Visualiza tus calificaciones acumuladas por evaluación.</p>
        </div>

        {error && <div className="alerta-error">{error}</div>}
        <div className="notas-table-container">
          {cargando ? (
            <div className="cargando">Cargando notas...</div>
          ) : (
            <table className="notas-table">
              <thead>
                <tr>
                  <th>Evaluación</th>
                  <th>Estado</th>
                  <th>Nota final (grupo)</th>
                  <th>Observaciones de evaluadores</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={3}>No hay notas disponibles.</td>
                  </tr>
                ) : (
                  rows.map((r, idx) => (
                    <tr key={idx}>
                      <td>{r.nombre}</td>
                      <td>
                        {(() => {
                          const estado = (r.estado || "").toString().toUpperCase();
                          if (estado && estado !== "BORRADOR") return estado;
                          if (r.fechaFin && new Date(r.fechaFin) < new Date()) return "FINALIZADA";
                          return "ACTIVA";
                        })()}
                      </td>
                      <td>
                        {(() => {
                          if (!r.notaFinal && r.notaFinal !== 0) return "Pendiente";
                          return `${r.notaFinal}%`;
                        })()}
                      </td>
                      <td>
                        {r.observacionesDetalladas && r.observacionesDetalladas.length > 0
                          ? r.observacionesDetalladas
                              .map((o, idx) => {
                                const etiqueta = o.evaluadorId ? `Eval ${idx + 1}` : `Eval ${idx + 1}`;
                                return `${etiqueta}: ${o.comentario}`;
                              })
                              .join(" | ")
                          : "Sin observaciones"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>

        <div className="volver-container">
          <button
            className="volver-btn"
            onClick={() => navigate("/estudiante")}
          >
            ← Volver
          </button>
        </div>
      </main>
      <Footer />
    </>
  );
}

export default EstudianteNotas;
