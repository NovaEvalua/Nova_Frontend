import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../Navbar";
import Footer from "../Footer";
import "../../assets/Styles/EstudianteProyectos.css";
import { FaBook, FaUpload, FaInfoCircle, FaTrashAlt } from "react-icons/fa";
import { useAuth } from "../../context/useAuth";
import { obtenerMisAsignacionesEstudiante } from "../../services/asignaciones";
import {
  subirArchivo,
  listarArchivosPorEntidad,
  eliminarArchivo,
  descargarArchivo,
} from "../../services/upload";
import { obtenerCalificacionesPorEvaluacion } from "../../services/calificaciones";

function EstudianteProyectos() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const { user } = useAuth();

  const [proyectos, setProyectos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [detalle, setDetalle] = useState(null);
  const [seleccionado, setSeleccionado] = useState(null);
  const [calificacionesDetalle, setCalificacionesDetalle] = useState({});

  // Helpers
  const renderRequisitos = (texto) =>
    !texto || texto.trim().length === 0 ? "Sin parametros definidos" : texto;

  const formatoEstado = (p) => {
    const est = (p.estado || "").toString().toUpperCase();
    if (est && est !== "BORRADOR") return est;
    if (p.fechaEntrega && new Date(p.fechaEntrega) < new Date()) return "FINALIZADO";
    return "ACTIVO";
  };

  const calcularCalificacion = (proyecto) => {
    if (!proyecto.evaluacionId) return null;
    const califs = Array.isArray(calificacionesDetalle[proyecto.evaluacionId])
      ? calificacionesDetalle[proyecto.evaluacionId]
      : [];
    const evaluadores = Array.isArray(proyecto.evaluadores) ? proyecto.evaluadores : [];
    const evaluadoresIds = evaluadores.map((e) => String(e.id)).filter(Boolean);
    const hechas = califs.filter((c) =>
      c.calificadoPorId ? evaluadoresIds.includes(String(c.calificadoPorId)) : true,
    );
    const pendientes = evaluadoresIds.filter(
      (id) => !hechas.some((c) => String(c.calificadoPorId) === String(id)),
    );

    if (!evaluadoresIds.length || pendientes.length > 0) {
      return {
        estado: "pendiente",
        evaluadores,
        pendientes,
        notaFinal: null,
        observacionesDetalladas: [],
      };
    }

    const normalizados = hechas
      .filter((c) => c.puntajeMaximo)
      .map((c) => Number(c.puntaje) / Number(c.puntajeMaximo));
    const promedio =
      normalizados.length > 0
        ? normalizados.reduce((a, b) => a + b, 0) / normalizados.length
        : null;
    const observacionesDetalladas = hechas
      .filter((c) => c.comentarios)
      .map((c) => ({
        evaluadorId: c.calificadoPorId,
        comentario: c.comentarios,
      }));

    return {
      estado: "completo",
      evaluadores,
      pendientes: [],
      notaFinal: promedio !== null ? Math.round(promedio * 100) / 100 : null, // 0-1
      observacionesDetalladas,
    };
  };

  // Data loading
  useEffect(() => {
    (async () => {
      if (!user?.id) {
        setCargando(false);
        return;
      }
      try {
        setCargando(true);
    const asignacionesResp = await obtenerMisAsignacionesEstudiante();
        const asignaciones = Array.isArray(asignacionesResp) ? asignacionesResp : [];

        // Deduplicar por proyecto
        const proyectosMap = new Map();
        for (const asig of asignaciones) {
          const proyecto = asig.proyecto || {};
          const proyectoId = proyecto._id || proyecto.id;
          if (!proyectoId) continue;

          const evaluadorId = asig.evaluadorId || asig.evaluador?._id;
          const evaluadorNombre = [asig.evaluador?.nombre, asig.evaluador?.apellidos]
            .filter(Boolean)
            .join(" ")
            .trim();

          if (!proyectosMap.has(proyectoId)) {
            proyectosMap.set(proyectoId, {
              ...proyecto,
              asignacionId: asig._id || asig.id,
              evaluacionId: asig.evaluacionId || asig.evaluacion?._id,
              evaluadores: evaluadorId
                ? [{ id: evaluadorId, nombre: evaluadorNombre }]
                : [],
            });
          } else if (evaluadorId) {
            const previo = proyectosMap.get(proyectoId);
            const existe = previo.evaluadores.find((e) => String(e.id) === String(evaluadorId));
            if (!existe) {
              previo.evaluadores.push({ id: evaluadorId, nombre: evaluadorNombre });
            }
            proyectosMap.set(proyectoId, previo);
          }
        }

        const proyectosLista = Array.from(proyectosMap.values());

        // Enriquecer con archivos por asignacion
        const enriquecidos = await Promise.all(
          proyectosLista.map(async (p) => {
            let archivos = [];
            try {
              archivos = p.asignacionId
                ? await listarArchivosPorEntidad("asignacion", p.asignacionId)
                : [];
            } catch {
              archivos = [];
            }
            return { ...p, archivos };
          }),
        );

        setProyectos(enriquecidos);

        // Calificaciones por evaluacion
        const evalIds = Array.from(
          new Set(enriquecidos.map((p) => p.evaluacionId).filter(Boolean)),
        );
        const mapa = {};
        await Promise.all(
          evalIds.map(async (id) => {
            try {
              const califsResp = await obtenerCalificacionesPorEvaluacion(id);
              mapa[id] = Array.isArray(califsResp) ? califsResp : [];
            } catch {
              mapa[id] = [];
            }
          }),
        );
        setCalificacionesDetalle(mapa);
      } catch (err) {
        const msg = err?.response?.data?.message || "Error cargando tus proyectos";
        setError(Array.isArray(msg) ? msg.join(", ") : msg);
      } finally {
        setCargando(false);
      }
    })();
  }, [user?.id]);

  // Actions
  const subirDocumento = (proyecto) => {
    if (proyecto.fechaEntrega) {
      const limite = new Date(proyecto.fechaEntrega);
      if (new Date() > limite) {
        alert("La fecha máxima de entrega ya venció. No puedes subir más documentos.");
        return;
      }
    }
    setSeleccionado(proyecto);
    fileInputRef.current?.click();
  };

  const handleArchivo = async (event) => {
    const archivo = event.target.files?.[0];
    if (!archivo || !seleccionado) return;
    try {
      const resp = await subirArchivo(archivo, {
        type: "asignacion",
        id: seleccionado.asignacionId,
      });
      const filename = resp?.filename || resp?.fileName || resp?.name || archivo.name;
      setProyectos((prev) =>
        prev.map((p) =>
          (p._id || p.id) === (seleccionado._id || seleccionado.id)
            ? { ...p, archivos: [{ filename, originalName: archivo.name }, ...(p.archivos || [])] }
            : p,
        ),
      );
      alert("Documento subido correctamente");
    } catch (err) {
      const msg = err?.response?.data?.message || "Error subiendo el documento";
      alert(Array.isArray(msg) ? msg.join(", ") : msg);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const borrarArchivos = async (proyecto) => {
    const archivos = proyecto.archivos || [];
    if (!archivos.length) return;
    const confirmacion = window.confirm("¿Seguro que deseas eliminar los archivos subidos?");
    if (!confirmacion) return;
    try {
      for (const file of archivos) {
        if (file.id) {
          try {
            await eliminarArchivo(file.id);
          } catch {
            // continuar aunque falle uno
          }
        }
      }
      setProyectos((prev) =>
        prev.map((p) =>
          (p._id || p.id) === (proyecto._id || proyecto.id) ? { ...p, archivos: [] } : p,
        ),
      );
      alert("Archivos eliminados");
    } catch (err) {
      const msg = err?.response?.data?.message || "No se pudieron eliminar los archivos";
      alert(Array.isArray(msg) ? msg.join(", ") : msg);
    }
  };

  const verArchivo = async (archivo) => {
    try {
      const resp = await descargarArchivo(archivo.filename);
      const blob = new Blob([resp.data], {
        type: resp.headers["content-type"] || "application/octet-stream",
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.target = "_blank";
      a.download = archivo.originalName || archivo.filename || "archivo";
      a.click();
      setTimeout(() => window.URL.revokeObjectURL(url), 1500);
    } catch (err) {
      const msg = err?.response?.data?.message || "No se pudo abrir el archivo";
      alert(Array.isArray(msg) ? msg.join(", ") : msg);
    }
  };

  return (
    <>
      <Navbar />

      <input
        type="file"
        accept=".pdf,.doc,.docx,.pptx"
        style={{ display: "none" }}
        ref={fileInputRef}
        onChange={handleArchivo}
      />

      <main className="proyectos-main">
        <div className="proyectos-header">
          <FaBook className="proyectos-icon" />
          <h2>Mis Proyectos</h2>
          <p>Consulta el estado de tus proyectos y los criterios que debes seguir.</p>
        </div>

        {error && <div className="alerta-error">{error}</div>}

        {cargando ? (
          <div className="cargando">Cargando proyectos...</div>
        ) : (
          <div className="proyectos-lista">
            {proyectos.length === 0 ? (
              <p className="sin-proyectos">No tienes proyectos asignados.</p>
            ) : (
              proyectos.map((p) => {
                const cal = calcularCalificacion(p);
                return (
                  <div className="proyecto-card" key={p._id || p.id}>
                    <h3>{p.nombre}</h3>
                    <p>
                      <strong>Estado:</strong> {formatoEstado(p)}
                    </p>
                    <p>
                      <strong>Creado:</strong>{" "}
                      {p.fechaCreacion ? new Date(p.fechaCreacion).toLocaleDateString() : "-"}
                    </p>
                    <p>
                      <strong>Fecha entrega:</strong>{" "}
                      {p.fechaEntrega ? new Date(p.fechaEntrega).toLocaleDateString() : "-"}
                    </p>
                    <p>
                      <strong>Descripcion:</strong> {p.descripcion || "Sin datos"}
                    </p>
                    <p>
                      <strong>Parametros/Requisitos:</strong> {renderRequisitos(p.requisitos)}
                    </p>
                    <p>
                      <strong>Instructores/Evaluadores:</strong>{" "}
                    {p.evaluadores && p.evaluadores.length > 0
                      ? p.evaluadores
                          .map((e) => (e.nombre || "").trim())
                          .filter(Boolean)
                          .join(", ")
                      : "Sin asignar"}
                  </p>

                    

                    {cal ? (
                      cal.estado === "pendiente" ? (
                        <>
                          <p>
                            <strong>Nota:</strong> Pendiente hasta que todos los evaluadores califiquen.
                          </p>
                          {cal.evaluadores && cal.evaluadores.length > 0 && (
                            <p>
                              <strong>Evaluadores faltantes:</strong>{" "}
                              {cal.pendientes && cal.pendientes.length > 0
                                ? cal.pendientes
                                    .map((id) => {
                                      const nom =
                                        p.evaluadores?.find((e) => String(e.id) === String(id))?.nombre ||
                                        "";
                                      return nom || "";
                                    })
                                    .filter(Boolean)
                                    .join(", ")
                                : "Aún no se registran calificaciones."}
                            </p>
                          )}
                        </>
                      ) : (
                        <>
                          <p>
                            <strong>Nota final (promedio de evaluadores):</strong>{" "}
                            {cal.notaFinal !== null ? `${(cal.notaFinal * 100).toFixed(2)}%` : "Pendiente"}
                          </p>
                          {cal.observacionesDetalladas && cal.observacionesDetalladas.length > 0 && (
                            <div className="observaciones-detalle">
                              <strong>Observaciones por evaluador:</strong>
                              <ul>
                                {cal.observacionesDetalladas.map((o, idx) => {
                                  const nombreEval =
                                    p.evaluadores?.find((e) => String(e.id) === String(o.evaluadorId))?.nombre ||
                                    `Evaluador ${idx + 1}`;
                                  return (
                                    <li key={`${o.evaluadorId || idx}-${idx}`}>
                                      <strong>{nombreEval}:</strong> {o.comentario}
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          )}
                        </>
                      )
                    ) : null}



                    <div className="acciones">
                      <button className="btn-detalle" onClick={() => setDetalle(p)}>
                        <FaInfoCircle /> Detalle
                      </button>
                      <button
                        className="btn-subir"
                        onClick={() => subirDocumento(p)}
                      >
                        <FaUpload /> Subir Documento
                      </button>
                      <button className="btn-eliminar" onClick={() => borrarArchivos(p)}>
                        <FaTrashAlt /> Eliminar Archivo
                      </button>
                      <div className="documentos-grupo">
                        <strong>Documentos del aprendiz:</strong>
                        {(p.archivos || []).length === 0 ? (
                          <span className="nota-auxiliar">Sin documentos aún</span>
                        ) : (
                          (p.archivos || []).map((archivo) => (
                            <button
                              key={archivo.id || archivo.filename}
                              className="btn-ver"
                              onClick={() => verArchivo(archivo)}
                            >
                              Ver documento
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {detalle && (
          <div className="modal">
            <div className="modal-content">
              <h3>Detalle del Proyecto</h3>
              <p>
                <strong>Nombre:</strong> {detalle.nombre}
              </p>
              <p>
                <strong>Descripcion:</strong> {detalle.descripcion}
              </p>
              <p>
                <strong>Estado:</strong> {formatoEstado(detalle)}
              </p>
              <p>
                <strong>Parametros/Requisitos:</strong> {renderRequisitos(detalle.requisitos)}
              </p>
              <button className="btn-cancelar" onClick={() => setDetalle(null)}>
                Cerrar
              </button>
            </div>
          </div>
        )}

        <div className="volver-container">
          <button className="volver-btn" onClick={() => navigate("/estudiante")}>
            &#8592; Volver
          </button>
        </div>
      </main>

      <Footer />
    </>
  );
}

export default EstudianteProyectos;
