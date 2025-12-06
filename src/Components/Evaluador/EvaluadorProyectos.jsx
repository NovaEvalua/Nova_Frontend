import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../../assets/Styles/EvaluadorProyectos.css";
import { obtenerMisAsignacionesEvaluador, listarAsignacionesPorProyecto } from "../../services/asignaciones";
import { listarArchivosPorEntidad, descargarArchivo } from "../../services/upload";
import { listarFichas } from "../../services/fichas";
import { useAuth } from "../../context/useAuth";

function EvaluadorProyectos() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [asignaciones, setAsignaciones] = useState([]);
  const [fichas, setFichas] = useState([]);
  
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [asignacionesPorProyecto, setAsignacionesPorProyecto] = useState({});

  const [fichaId, setFichaId] = useState("");
  const [proyectoSeleccionado, setProyectoSeleccionado] = useState(null);

  useEffect(() => {
    let cancelado = false;
    (async () => {
      try {
        setCargando(true);
        const [asig, fichasResp] = await Promise.all([
          obtenerMisAsignacionesEvaluador(),
          listarFichas(),
        ]);
        if (cancelado) return;
        setAsignaciones((asig || []).map((a) => ({ ...a, proyecto: a.proyecto || {} })));
        setFichas(fichasResp || []);
        
      } catch (err) {
        const msg = err?.response?.data?.message || "Error cargando proyectos asignados";
        if (!cancelado) setError(Array.isArray(msg) ? msg.join(", ") : msg);
      } finally {
        if (!cancelado) setCargando(false);
      }
    })();
    return () => {
      cancelado = true;
    };
  }, []);

  const fichasDisponibles = useMemo(() => {
    const ids = new Set();
    asignaciones.forEach((a) => {
      const id = a.proyecto?.fichaId || a.fichaId;
      if (id) ids.add(String(id));
    });
    return fichas.filter((f) => ids.has(String(f._id || f.id)));
  }, [asignaciones, fichas]);

  const proyectosDeFicha = useMemo(() => {
    if (!fichaId) return [];
    const vista = asignaciones.filter((a) => {
      const fichasAsig = a.proyecto?.fichasIds && a.proyecto.fichasIds.length > 0
        ? a.proyecto.fichasIds
        : a.proyecto?.fichaId
          ? [a.proyecto.fichaId]
          : [];
      return fichasAsig.map(String).includes(fichaId);
    });
    const proyectosUnicos = new Map();
    vista.forEach((a) => {
      const id = a.proyecto?._id || a.proyecto?.id;
      if (!id) return;
      if (!proyectosUnicos.has(id)) {
        proyectosUnicos.set(id, {
          ...a.proyecto,
          fichaId: a.proyecto?.fichaId || a.fichaId,
          fichasIds: a.proyecto?.fichasIds || (a.proyecto?.fichaId ? [a.proyecto.fichaId] : []),
          asignaciones: [],
        });
      }
      proyectosUnicos.get(id).asignaciones.push(a);
    });
    return Array.from(proyectosUnicos.values());
  }, [asignaciones, fichaId]);

  useEffect(() => {
    if (!fichaId && fichasDisponibles.length === 1) {
      const f = fichasDisponibles[0];
      setFichaId(String(f._id || f.id));
    }
  }, [fichasDisponibles, fichaId]);

  useEffect(() => {
    setProyectoSeleccionado(null);
  }, [fichaId]);

  const renderRequisitos = (texto) =>
    !texto || texto.trim().length === 0 ? "Sin parametros definidos" : texto;

  useEffect(() => {
    const pid = proyectoSeleccionado?._id || proyectoSeleccionado?.id;
    if (!pid) return;
    if (Array.isArray(asignacionesPorProyecto[pid])) return;
    let cancelado = false;
    (async () => {
      try {
        const lista = await listarAsignacionesPorProyecto(pid);
        const propias = (lista || []).filter((a) => {
          const evId = a.evaluador?._id || a.evaluador?.id || a.evaluadorId;
          const myId = user?._id || user?.id;
          return evId && myId && String(evId) === String(myId);
        });
        const listaConArchivos = await Promise.all(
          propias.map(async (a) => {
            const asignacionId = a._id || a.id;
            const proyectoId = a.proyecto?._id || a.proyecto?.id || pid;
            let archivos = [];
            try {
              const resp = await listarArchivosPorEntidad("asignacion", asignacionId);
              archivos = Array.isArray(resp) ? resp : [];
            } catch {
              archivos = [];
            }
            if (!archivos.length) {
              try {
                const resp2 = await listarArchivosPorEntidad("proyecto", proyectoId);
                archivos = Array.isArray(resp2) ? resp2 : [];
              } catch {
                // mantener archivos vacíos
              }
            }
            return { ...a, archivos };
          }),
        );
        if (cancelado) return;
        setAsignacionesPorProyecto((prev) => ({ ...prev, [pid]: listaConArchivos }));
      } catch {
        if (!cancelado) setAsignacionesPorProyecto((prev) => ({ ...prev, [pid]: [] }));
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [proyectoSeleccionado, asignacionesPorProyecto, user]);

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
    <div className="evaluador-proyectos-container">
      <h2 className="titulo-proyectos">Proyectos Asignados</h2>
      <p className="descripcion-proyectos">
        Selecciona una ficha para revisar los proyectos, grupos y documentos entregados.
      </p>

      {error && <div className="alerta-error">{error}</div>}

      {cargando ? (
        <div className="cargando">Cargando proyectos...</div>
      ) : (
        <div className="contenedor-filtros-lista">
          <div className="selector-ficha">
            <label>Ficha</label>
            <select value={fichaId} onChange={(e) => setFichaId(e.target.value)}>
              <option value="">-- Seleccionar --</option>
              {fichasDisponibles.map((ficha) => (
                <option key={ficha._id || ficha.id} value={ficha._id || ficha.id}>
                  {[ficha.numero, ficha.nombre].filter(Boolean).join(" - ")}
                </option>
              ))}
            </select>
          </div>

          {fichaId && (
            <div className="lista-proyectos">
              {proyectosDeFicha.length === 0 ? (
                <p className="sin-proyectos ficha-vacia">
                  No hay proyectos asignados para esta ficha.
                </p>
              ) : (
                proyectosDeFicha.map((proyecto) => (
                  <div
                    key={proyecto._id || proyecto.id}
                    className={`proyecto-card ${
                      proyectoSeleccionado &&
                      (proyectoSeleccionado._id || proyectoSeleccionado.id) ===
                        (proyecto._id || proyecto.id)
                        ? "seleccionado"
                        : ""
                    }`}
                    onClick={() => setProyectoSeleccionado(proyecto)}
                  >
                    <h3>{proyecto.nombre}</h3>
                    <p>
                      <strong>Estado:</strong> {proyecto.estado || "Sin estado"}
                    </p>
                    <p>
                      <strong>Fecha entrega:</strong>{" "}
                      {proyecto.fechaEntrega
                        ? new Date(proyecto.fechaEntrega).toLocaleDateString()
                        : "-"}
                    </p>
                    
                    <p>
                      <strong>Descripcion:</strong>{" "}
                      {proyecto.descripcion || "Sin informacion"}
                    </p>
                    <p>
                      <strong>Parametros/Requisitos:</strong>{" "}
                      {renderRequisitos(proyecto.requisitos)}
                    </p>
                    <span className="hint">
                      Haz clic para ver los aprendices y documentos
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {proyectoSeleccionado && (
            <div className="panel-detalle">
              <h4>
                Aprendices y documentos en {proyectoSeleccionado.nombre || "Proyecto"}
              </h4>

              {(() => {
                const pid = proyectoSeleccionado._id || proyectoSeleccionado.id;
                const lista = asignacionesPorProyecto[pid];
                if (lista === undefined) {
                  return <p className="sin-proyectos">Cargando asignaciones...</p>;
                }
                if (!lista.length) {
                  return (
                    <p className="sin-proyectos">
                      Aún no hay asignaciones para este proyecto.
                    </p>
                  );
                }
                return (
                  <div className="lista-grupos">
                    {lista.map((a) => (
                      <div key={a._id || a.id} className="tarjeta-estudiante">
                        <p><strong>Aprendiz:</strong> {[
                          a.estudiante?.nombre,
                          a.estudiante?.apellidos,
                        ].filter(Boolean).join(" ") || a.estudiante?.correo || "Aprendiz"}</p>
                        
                        <div className="documentos-estudiante">
                          {a.archivos && a.archivos.length > 0 ? (
                            a.archivos.map((archivo) => (
                              <button
                                key={archivo.id || archivo.filename}
                                className="btn-ver"
                                onClick={() => verArchivo(archivo)}
                              >
                                Ver documento
                              </button>
                            ))
                          ) : (
                            <span className="nota-auxiliar">Sin documentos aún</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

      <div className="volver-container">
        <button className="btn-volver" onClick={() => navigate("/evaluador")}>
          &#8592; Volver
        </button>
      </div>
    </div>
  );
}

export default EvaluadorProyectos;
