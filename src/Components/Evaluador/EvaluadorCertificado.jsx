import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import jsPDF from "jspdf";
import "../../assets/Styles/EvaluadorCertificado.css";
import { obtenerMisAsignacionesEvaluador } from "../../services/asignaciones";
import { obtenerMisCalificaciones } from "../../services/calificaciones";
import { listarFichas } from "../../services/fichas";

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

function EvaluadorCertificado() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        setCargando(true);
        const [asignaciones, calificaciones, fichas] = await Promise.all([
          obtenerMisAsignacionesEvaluador(),
          obtenerMisCalificaciones(),
          listarFichas(),
        ]);

        const mapaCalificaciones = new Map(
          (calificaciones || []).map((c) => [
            normalizarId(c.evaluacionId),
            c,
          ]),
        );
        const mapaFichas = new Map(
          (fichas || []).map((f) => [normalizarId(f), f]),
        );

        const porFicha = new Map();
        (asignaciones || []).forEach((asig) => {
          const fichaKey = normalizarId(asig.proyecto?.fichaId || asig.fichaId);
          if (!fichaKey) return;
          if (!porFicha.has(fichaKey)) {
            porFicha.set(fichaKey, []);
          }
          porFicha.get(fichaKey).push(asig);
        });

        const completados = [];
        porFicha.forEach((listaAsignaciones, fichaKey) => {
          const todasCalificadas =
            listaAsignaciones.length > 0 &&
            listaAsignaciones.every((a) =>
              mapaCalificaciones.has(
                normalizarId(a.evaluacionId || a.evaluacion?._id),
              ),
            );
          if (!todasCalificadas) return;

          const ficha = mapaFichas.get(fichaKey);
          const proyectos = Array.from(
            new Set(
              listaAsignaciones.map(
                (a) => a.proyecto?.nombre || "Proyecto sin nombre",
              ),
            ),
          );
          let fecha = null;
          listaAsignaciones.forEach((a) => {
            const cal = mapaCalificaciones.get(
              normalizarId(a.evaluacionId || a.evaluacion?._id),
            );
            if (cal?.fechaCreacion) {
              const f = new Date(cal.fechaCreacion);
              if (!fecha || f > fecha) fecha = f;
            }
          });

          completados.push({
            fichaId: fichaKey,
            fichaNombre: ficha?.nombre || "Ficha",
            fichaNumero: ficha?.numero || fichaKey,
            proyectos,
            fecha,
            totalEstudiantes: listaAsignaciones.length,
          });
        });

        setRows(completados);
      } catch (err) {
        const msg =
          err?.response?.data?.message ||
          "Error cargando la información de certificados";
        setError(Array.isArray(msg) ? msg.join(", ") : msg);
      } finally {
        setCargando(false);
      }
    })();
  }, []);

  const generarCertificado = (registro) => {
    const doc = new jsPDF("landscape", "mm", "a4");

    doc.setLineWidth(2);
    doc.setDrawColor(10, 128, 70);
    doc.rect(10, 10, 277, 190);

    doc.setFont("times", "bold");
    doc.setFontSize(26);
    doc.text("SISTEMA NOVA", 148.5, 35, null, null, "center");

    doc.setFontSize(22);
    doc.text("CERTIFICADO GENERAL DE EVALUACIÓN", 148.5, 50, null, null, "center");

    doc.setFont("times", "normal");
    doc.setFontSize(14);
    doc.text(
      "Se deja constancia de que el evaluador completó la evaluación del proyecto general de la siguiente ficha:",
      148.5,
      70,
      null,
      null,
      "center",
    );

    doc.setFont("times", "bolditalic");
    doc.setFontSize(18);
    doc.text(
      `"${registro.fichaNumero} - ${registro.fichaNombre}"`,
      148.5,
      85,
      null,
      null,
      "center",
    );

    doc.setFont("times", "normal");
    doc.setFontSize(14);
    doc.text(
      `Proyectos evaluados: ${registro.proyectos.join(", ")}`,
      148.5,
      100,
      null,
      null,
      "center",
    );
    doc.text(
      `Total de estudiantes evaluados: ${registro.totalEstudiantes}`,
      148.5,
      110,
      null,
      null,
      "center",
    );
    doc.text(
      `Fecha de finalización: ${
        registro.fecha ? registro.fecha.toLocaleDateString() : "-"
      }`,
      148.5,
      120,
      null,
      null,
      "center",
    );

    doc.line(60, 160, 120, 160);
    doc.text("Firma del Coordinador", 90, 168, null, null, "center");

    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(
      "Certificado generado automáticamente por el Sistema Nova",
      148.5,
      185,
      null,
      null,
      "center",
    );

    doc.save(
      `Certificado_Ficha_${registro.fichaNumero.replace(/\s+/g, "_")}.pdf`,
    );
  };

  return (
    <div className="evaluador-certificado-container">
      <h2 className="titulo-certificado">Certificado de Participación</h2>
      <p className="descripcion-certificado">
        Descarga el certificado cuando hayas calificado todos los estudiantes de
        una ficha.
      </p>

      {error && <div className="alerta-error">{error}</div>}
      {cargando ? (
        <div className="cargando">Verificando progreso...</div>
      ) : rows.length === 0 ? (
        <p className="sin-certificados">
          Aún no hay fichas calificadas por completo.
        </p>
      ) : (
        <div className="certificados-lista">
          {rows.map((registro) => (
            <div className="certificado-card" key={registro.fichaId}>
              <h3>Ficha {registro.fichaNumero}</h3>
              <p>
                <strong>Nombre:</strong> {registro.fichaNombre}
              </p>
              <p>
                <strong>Proyectos:</strong> {registro.proyectos.join(", ")}
              </p>
              <p>
                <strong>Estudiantes evaluados:</strong>{" "}
                {registro.totalEstudiantes}
              </p>
              <p>
                <strong>Fecha finalización:</strong>{" "}
                {registro.fecha
                  ? registro.fecha.toLocaleDateString()
                  : "-"}
              </p>
              <button
                className="btn-descargar"
                onClick={() => generarCertificado(registro)}
              >
                Descargar certificado
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="volver-container">
        <button className="volver-btn" onClick={() => navigate("/evaluador")}>
          ← Volver
        </button>
      </div>
    </div>
  );
}

export default EvaluadorCertificado;
