import { useState } from "react";
import * as XLSX from "xlsx";
import { useNavigate } from "react-router-dom";
import Footer from "../Footer";
import "../../assets/Styles/CargaMasivaUsuarios.css";
import { cargaMasivaUsuarios } from "../../services/usuarios";

function CargaMasivaUsuarios() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState("");
  const [cargando, setCargando] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState("");
  const [resultado, setResultado] = useState(null);

  const validarExtension = (nombre) => {
    const ext = (nombre || "").toLowerCase();
    return ext.endsWith(".csv") || ext.endsWith(".xlsx") || ext.endsWith(".xls");
  };

  const onFileChange = (e) => {
    const f = e.target.files?.[0] || null;
    setFile(f);
    setFileName(f ? f.name : "");
    setErrorGeneral("");
    setResultado(null);
  };

  const descargarPlantillaExcel = () => {
    const cabeceras = [
      "rol",
      "correo",
      "nombre",
      "apellidos",
      "nombre completo",
      "ficha",
      "documento",
    ];
    const ejemplo = [
      ["estudiante", "juan.aprendiz@sena.edu", "Juan", "Pérez", "", "12345", "123456789"],
      ["evaluador", "maria.instructor@sena.edu", "María", "López", "", "", "987654321"],
      ["administrador", "admin@sena.local", "Admin", "Nova", "", "", ""],
    ];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([cabeceras, ...ejemplo]);
    XLSX.utils.book_append_sheet(wb, ws, "Plantilla");
    XLSX.writeFile(wb, "plantilla_carga_usuarios.xlsx");
  };

  const onProcesar = async () => {
    setErrorGeneral("");
    setResultado(null);
    if (!file) {
      setErrorGeneral("Debes seleccionar un archivo CSV/XLSX/XLS.");
      return;
    }
    if (!validarExtension(file.name)) {
      setErrorGeneral("Extensión inválida. Usa .csv, .xlsx o .xls.");
      return;
    }
    try {
      setCargando(true);
      const resp = await cargaMasivaUsuarios(file);
      setResultado(resp);
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || "Error procesando el archivo";
      setErrorGeneral(Array.isArray(msg) ? msg.join(", ") : msg);
    } finally {
      setCargando(false);
    }
  };

  const limpiar = () => {
    setFile(null);
    setFileName("");
    setResultado(null);
    setErrorGeneral("");
  };

  return (
    <>
      
      <main className="carga-masiva-container">
        <h2 className="admin-title">Carga masiva de usuarios</h2>
        <p className="descripcion-carga">
          Sube un archivo CSV o Excel con las columnas requeridas para crear usuarios (aprendices, evaluadores, administradores).
        </p>

        <div className="acciones-superiores">
          <button className="btn-plantilla" onClick={descargarPlantillaExcel} disabled={cargando}>
            Descargar plantilla Excel
          </button>
          <span className="tooltip">
            Recuerda: si la ficha de un aprendiz no existe, ese registro se reportará como error.
          </span>
        </div>

        {errorGeneral && <div className="alerta-error">{errorGeneral}</div>}

        <div className="formulario-carga">
          <label className="file-label">
            Selecciona archivo (.csv, .xlsx, .xls)
            <input type="file" accept=".csv,.xlsx,.xls" onChange={onFileChange} disabled={cargando} />
          </label>
          <div className="archivo-seleccionado">{fileName || "Ningún archivo seleccionado"}</div>

          <div className="acciones">
            <button className="btn-procesar" onClick={onProcesar} disabled={cargando}>
              Cargar y procesar
            </button>
            <button className="btn-limpiar" onClick={limpiar} disabled={cargando}>
              Limpiar
            </button>
          </div>
        </div>

        {cargando && <div className="cargando">Procesando archivo, por favor espera…</div>}

        {resultado && (
          <div className="resultado">
            <div className="resumen-cards">
              <div className="resumen-card">
                <h3>Total</h3>
                <p>{resultado.totalRegistros ?? 0}</p>
              </div>
              <div className="resumen-card ok">
                <h3>Creados</h3>
                <p>{resultado.creadosOk ?? 0}</p>
              </div>
              <div className="resumen-card error">
                <h3>Errores</h3>
                <p>{resultado.conErrores ?? 0}</p>
              </div>
            </div>

            <div className="tabla-errores">
              <h4>Detalle de errores</h4>
              {(resultado.detalleErrores || []).length === 0 ? (
                <p className="placeholder">Sin errores</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Fila</th>
                      <th>Motivo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(resultado.detalleErrores || []).map((e, idx) => (
                      <tr key={idx}>
                        <td>{e.fila}</td>
                        <td>{e.motivo}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        <div className="volver-container">
          <button className="volver-btn" onClick={() => navigate("/admin")}>« Volver</button>
        </div>
      </main>
      <Footer />
    </>
  );
}

export default CargaMasivaUsuarios;

