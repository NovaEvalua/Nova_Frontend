import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../../assets/Styles/AdminReportes.css";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { reporteEvaluaciones } from "../../services/reportes";
import Footer from "../Footer";

function AdminReportes() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [filtros, setFiltros] = useState({ estado: "", desde: "", hasta: "" });

  const cargar = async () => {
    try {
      setCargando(true);
      const params = {};
      if (filtros.estado) params.estado = filtros.estado;
      if (filtros.desde) params.fechaInicio = filtros.desde;
      if (filtros.hasta) params.fechaFin = filtros.hasta;
      const data = await reporteEvaluaciones(params);
      const lista = Array.isArray(data?.evaluacionesPorEstado)
        ? data.evaluacionesPorEstado
        : Array.isArray(data)
          ? data
          : [];
      const mapped = lista.map((r, idx) => ({
        id: r.id || r._id || idx + 1,
        usuario: r.usuario || r.evaluador || r.estudiante || "N/A",
        proyecto: r.proyecto || r.titulo || r.nombre || "N/A",
        estado: r.estado || r._id || "N/A",
        fecha: r.fecha || r.fechaCreacion || r.createdAt || null,
        cantidad: r.cantidad,
      }));
      setRows(mapped);
    } catch (err) {
      const msg = err?.response?.data?.message || "Error cargando reportes";
      setError(Array.isArray(msg) ? msg.join(", ") : msg);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  const exportarPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("Reporte de Evaluaciones", 105, 20, null, null, "center");

    autoTable(doc, {
      startY: 30,
      head: [["ID", "Usuario", "Proyecto", "Estado", "Fecha", "Cantidad"]],
      body: rows.map((r) => [
        r.id,
        r.usuario,
        r.proyecto,
        r.estado,
        r.fecha ? new Date(r.fecha).toLocaleString() : "-",
        r.cantidad ?? "-",
      ]),
    });

    doc.save("Reporte_Evaluaciones.pdf");
  };

  const exportarCSV = () => {
    const encabezados = ["ID", "Usuario", "Proyecto", "Estado", "Fecha", "Cantidad"];
    const filas = rows.map((r) => [
      r.id,
      r.usuario,
      r.proyecto,
      r.estado,
      r.fecha ? new Date(r.fecha).toISOString() : "",
      r.cantidad ?? "",
    ]);

    let csv = encabezados.join(",") + "\n";
    filas.forEach((fila) => {
      csv += fila.join(",") + "\n";
    });

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "Reporte_Evaluaciones.csv";
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <>
    <div className="admin-reportes-container">
      <h2 className="admin-title">Reportes</h2>
      <p className="descripcion-reportes">Consulta los reportes generados de actividades y evaluaciones.</p>

      <div className="filtros" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto auto', gap: '0.5rem', alignItems: 'end', marginBottom: '1rem' }}>
        <div>
          <label>Estado</label>
          <select value={filtros.estado} onChange={(e)=> setFiltros((f)=> ({...f, estado: e.target.value}))}>
            <option value="">Todos</option>
            <option value="BORRADOR">BORRADOR</option>
            <option value="PUBLICADA">PUBLICADA</option>
            <option value="EN_PROGRESO">EN_PROGRESO</option>
            <option value="FINALIZADA">FINALIZADA</option>
            <option value="CANCELADA">CANCELADA</option>
          </select>
        </div>
        <div>
          <label>Desde</label>
          <input type="date" value={filtros.desde} onChange={(e)=> setFiltros((f)=> ({...f, desde: e.target.value}))} />
        </div>
        <div>
          <label>Hasta</label>
          <input type="date" value={filtros.hasta} onChange={(e)=> setFiltros((f)=> ({...f, hasta: e.target.value}))} />
        </div>
        <button className="btn-exportar" onClick={cargar}>Aplicar filtros</button>
        <button className="btn-exportar" onClick={()=> { setFiltros({ estado: "", desde: "", hasta: "" }); cargar(); }}>Limpiar</button>
      </div>

      <div className="acciones-reportes">
        <button onClick={exportarPDF} className="btn-exportar">Exportar a PDF</button>
        <button onClick={exportarCSV} className="btn-exportar">Exportar a Excel</button>
      </div>

      {error && <div className="alerta-error">{error}</div>}
      {cargando ? (
        <div className="cargando">Cargando reportes...</div>
      ) : (
        <table className="tabla-reportes">
          <thead>
            <tr>
              <th>ID</th>
              <th>Usuario</th>
              <th>Proyecto</th>
              <th>Estado</th>
              <th>Fecha</th>
              <th>Cantidad</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.id}</td>
                <td>{r.usuario}</td>
                <td>{r.proyecto}</td>
                <td>{r.estado}</td>
                <td>{r.fecha ? new Date(r.fecha).toLocaleString() : "-"}</td>
                <td>{r.cantidad ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="volver-container">
        <button className="volver-btn" onClick={() => navigate("/admin")}>
          « Volver
        </button>
      </div>
    </div>
    <Footer />
    </>
  );
}

export default AdminReportes;
