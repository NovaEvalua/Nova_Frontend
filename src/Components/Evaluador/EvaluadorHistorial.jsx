import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../../assets/Styles/EvaluadorHistorial.css";
import { obtenerMisCalificaciones } from "../../services/calificaciones";
import { listarMisEvaluaciones } from "../../services/evaluaciones";
import { obtenerMisAsignacionesEvaluador } from "../../services/asignaciones";

const normalizarId = (valor) => {
  if (!valor) return "";
  if (typeof valor === "string") return valor;
  if (typeof valor === "object") {
    const posible = valor._id || valor.id || valor;
    if (typeof posible === "string") return posible;
    if (typeof posible?.toString === "function") return posible.toString();
  }
  return String(valor);
};

function EvaluadorHistorial() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        setCargando(true);
        const [califs, evaluaciones, asignaciones] = await Promise.all([
          obtenerMisCalificaciones(),
          listarMisEvaluaciones(),
          obtenerMisAsignacionesEvaluador(),
        ]);

        const mapaEvaluaciones = new Map(
          (evaluaciones || []).map((ev) => [
            normalizarId(ev._id || ev.id),
            ev,
          ]),
        );
        const mapaAsignaciones = new Map(
          (asignaciones || [])
            .filter((a) => a.evaluacionId || a.evaluacion?._id)
            .map((a) => [
              normalizarId(a.evaluacionId || a.evaluacion?._id),
              a,
            ]),
        );

        const historial = (califs || []).map((cal) => {
          const evalId = normalizarId(cal.evaluacionId);
          const evalData = mapaEvaluaciones.get(evalId);
          const asign = mapaAsignaciones.get(evalId);
          const nombreProyecto =
            asign?.proyecto?.nombre || evalData?.titulo || "Proyecto";
          const fecha =
            cal.fechaCreacion ||
            evalData?.fechaFin ||
            asign?.createdAt ||
            null;
          return {
            id: normalizarId(cal._id || cal.id),
            proyecto: nombreProyecto,
            fecha,
            nota: `${cal.puntaje}/${cal.puntajeMaximo}`,
            observaciones: cal.comentarios || "-",
          };
        });
        setRows(historial);
      } catch (err) {
        const msg =
          err?.response?.data?.message ||
          "Error cargando el historial de calificaciones";
        setError(Array.isArray(msg) ? msg.join(", ") : msg);
      } finally {
        setCargando(false);
      }
    })();
  }, []);

  return (
    <div className="evaluador-historial-container">
      <h2 className="titulo-historial">Historial de Evaluaciones</h2>
      <p className="descripcion-historial">
        Consulta aquí los proyectos que ya has evaluado.
      </p>

      {error && <div className="alerta-error">{error}</div>}
      {cargando ? (
        <div className="cargando">Cargando historial...</div>
      ) : rows.length === 0 ? (
        <p className="sin-registros">Aún no has registrado calificaciones.</p>
      ) : (
        <table className="tabla-historial">
          <thead>
            <tr>
              <th>Proyecto</th>
              <th>Fecha</th>
              <th>Nota</th>
              <th>Observaciones</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((ev) => (
              <tr key={ev.id}>
                <td>{ev.proyecto}</td>
                <td>
                  {ev.fecha ? new Date(ev.fecha).toLocaleDateString() : "-"}
                </td>
                <td>{ev.nota}</td>
                <td>{ev.observaciones}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="volver-container">
        <button className="volver-btn" onClick={() => navigate("/evaluador")}>
          ← Volver
        </button>
      </div>
    </div>
  );
}

export default EvaluadorHistorial;
