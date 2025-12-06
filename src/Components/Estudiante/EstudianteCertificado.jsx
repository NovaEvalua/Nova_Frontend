import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../Navbar";
import Footer from "../Footer";
import "../../assets/Styles/EstudianteCertificado.css";
import { FaCertificate } from "react-icons/fa";
import jsPDF from "jspdf";
import { obtenerMisAsignacionesEstudiante } from "../../services/asignaciones";
import { obtenerCalificacionesPorEvaluacion } from "../../services/calificaciones";

function EstudianteCertificado() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        setCargando(true);
        const asignaciones = await obtenerMisAsignacionesEstudiante();
        const proyectosConCertificado = await Promise.all(
          asignaciones.map(async (asig) => {
            const proyecto = asig.proyecto || {};
            const evaluacionId = asig.evaluacionId || asig.evaluacion?._id;
            if (!evaluacionId) return null;
            try {
              const califs = await obtenerCalificacionesPorEvaluacion(evaluacionId);
              if (!Array.isArray(califs) || califs.length === 0) return null;
              const cal = califs[califs.length - 1];
              return {
                nombre: proyecto.nombre || "Proyecto sin nombre",
                estado: proyecto.estado || "PENDIENTE",
                fecha: cal.fechaCreacion || proyecto.fechaEntrega || null,
                nota: `${cal.puntaje}/${cal.puntajeMaximo}`,
                observaciones: cal.comentarios || "Sin observaciones",
              };
            } catch {
              return null;
            }
          }),
        );
        setRows(proyectosConCertificado.filter(Boolean));
      } catch (err) {
        const msg =
          err?.response?.data?.message || "Error cargando certificados";
        setError(Array.isArray(msg) ? msg.join(", ") : msg);
      } finally {
        setCargando(false);
      }
    })();
  }, []);

  const descargarCertificado = (registro) => {
    const doc = new jsPDF("landscape", "mm", "a4");
    doc.setLineWidth(2);
    doc.setDrawColor(10, 128, 70);
    doc.rect(10, 10, 277, 190);
    doc.setFont("times", "bold");
    doc.setFontSize(26);
    doc.text("SISTEMA NOVA", 148.5, 35, null, null, "center");
    doc.setFontSize(22);
    doc.text("CERTIFICADO DE PARTICIPACIÓN", 148.5, 50, null, null, "center");
    doc.setFont("times", "normal");
    doc.setFontSize(14);
    doc.text(
      "Se certifica la participación en el proyecto:",
      148.5,
      70,
      null,
      null,
      "center",
    );
    doc.setFont("times", "bolditalic");
    doc.setFontSize(18);
    doc.text(`"${registro.nombre}"`, 148.5, 85, null, null, "center");
    doc.setFont("times", "normal");
    doc.setFontSize(14);
    doc.text(
      `Estado del proyecto: ${registro.estado}`,
      148.5,
      100,
      null,
      null,
      "center",
    );
    doc.text(
      `Nota: ${registro.nota}`,
      148.5,
      110,
      null,
      null,
      "center",
    );
    const innerWidth = 277;
    const marginX = 20;
    const maxWidth = innerWidth - marginX * 2;
    const centerX = 148.5;
    const baseY = 120;
    const lineH = 6;

    const obsText = `Observaciones: ${registro.observaciones}`;
    const obsLines = doc.splitTextToSize(obsText, maxWidth);
    obsLines.forEach((line, idx) => {
      const w = doc.getTextWidth(line);
      const x = centerX - w / 2;
      const y = baseY + idx * lineH;
      doc.text(line, x, y);
    });
    doc.line(60, 160, 120, 160);
    doc.text("Firma del evaluador", 90, 168, null, null, "center");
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
    doc.save(`Certificado_${registro.nombre}.pdf`);
  };

  return (
    <>
      <Navbar />
      <main className="certificado-main">
        <div className="certificado-header">
          <FaCertificate className="certificado-icon" />
          <h2>Certificados de Proyectos</h2>
          <p>Descarga tu certificado únicamente cuando el proyecto haya sido calificado.</p>
        </div>

        {error && <div className="alerta-error">{error}</div>}
        {cargando ? (
          <div className="cargando">Cargando certificados...</div>
        ) : rows.length === 0 ? (
          <p className="sin-certificados">
            Aún no tienes certificados disponibles. Revisa después de que el evaluador registre tu nota.
          </p>
        ) : (
          <div className="certificados-lista">
            {rows.map((p, idx) => (
              <div className="certificado-card" key={idx}>
                <h3>{p.nombre}</h3>
                <p>
                  <strong>Estado:</strong> {p.estado}
                </p>
                <p>
                  <strong>Nota:</strong> {p.nota}
                </p>
                <p>
                  <strong>Fecha:</strong>{" "}
                  {p.fecha ? new Date(p.fecha).toLocaleDateString() : "-"}
                </p>
                <button
                  className="btn-descargar"
                  onClick={() => descargarCertificado(p)}
                >
                  Descargar certificado
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="volver-container">
          <button className="volver-btn" onClick={() => navigate("/estudiante")}>
            ← Volver
          </button>
        </div>
      </main>
      <Footer />
    </>
  );
}

export default EstudianteCertificado;
