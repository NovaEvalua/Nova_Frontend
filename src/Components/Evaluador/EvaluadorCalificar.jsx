import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../../assets/Styles/EvaluadorCalificar.css";
import { crearCalificacion, obtenerCalificacionesPorEvaluacion } from "../../services/calificaciones";
import { crearEvaluacion, asignarEstudiantesEvaluacion, listarMisEvaluaciones } from "../../services/evaluaciones";
import { listarFichas } from "../../services/fichas";
import { obtenerMisAsignacionesEvaluador, actualizarAsignacion } from "../../services/asignaciones";
import { listarArchivosPorEntidad } from "../../services/upload";
import { useAuth } from "../../context/useAuth";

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

function CalificarProyectos() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [asignaciones, setAsignaciones] = useState([]);
  const [fichas, setFichas] = useState([]);
  const [proyectoId, setProyectoId] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [fichaId, setFichaId] = useState("");
  const [evaluacionId, setEvaluacionId] = useState("");
  const [criterio, setCriterio] = useState("");
  const [puntaje, setPuntaje] = useState("");
  const [puntajeMaximo, setPuntajeMaximo] = useState("");
  const [comentarios, setComentarios] = useState("");
  const [detalleSeleccionado, setDetalleSeleccionado] = useState(null);
  const [asignacionSeleccionada, setAsignacionSeleccionada] = useState(null);
  const [yaCalificado, setYaCalificado] = useState(false);
  const [mensajeCalificado, setMensajeCalificado] = useState("");

  const seleccionada = detalleSeleccionado;

  useEffect(() => {
    (async () => {
      try {
        setCargando(true);
        const [asignacionesResp, fichasResp] = await Promise.all([
          obtenerMisAsignacionesEvaluador(),
          listarFichas(),
        ]);
        const asignacionesConDocs = await Promise.all(
          asignacionesResp.map(async (a) => {
            const proyecto = a.proyecto || {};
            const proyectoId = proyecto._id || proyecto.id;
            const archivos = proyectoId
              ? await listarArchivosPorEntidad("proyecto", proyectoId)
              : [];
            return { ...a, archivos: archivos || [] };
          })
        );
        setAsignaciones(asignacionesConDocs);
        setFichas(fichasResp);
      } catch (err) {
        const msg =
          err?.response?.data?.message ||
          "Error cargando datos para calificar";
        setError(Array.isArray(msg) ? msg.join(", ") : msg);
      } finally {
        setCargando(false);
      }
    })();
  }, []);

  useEffect(() => {
    setFichaId("");
    setEvaluacionId("");
    setAsignacionSeleccionada(null);
    setDetalleSeleccionado(null);
    setYaCalificado(false);
    setMensajeCalificado("");
  }, [proyectoId]);

  useEffect(() => {
    if (seleccionada?.puntajeMaximo) {
      setPuntajeMaximo(String(seleccionada.puntajeMaximo));
      setPuntaje(String(seleccionada.puntajeMaximo / 2));
    } else if (asignacionSeleccionada) {
      setPuntajeMaximo("100");
      setPuntaje("50");
    } else {
      setPuntaje("");
      setPuntajeMaximo("");
    }
  }, [seleccionada, asignacionSeleccionada]);

  useEffect(() => {
    setEvaluacionId("");
    setAsignacionSeleccionada(null);
    setDetalleSeleccionado(null);
    setYaCalificado(false);
    setMensajeCalificado("");
  }, [fichaId]);

  

  useEffect(() => {
    let cancelado = false;
    if (!evaluacionId) {
      setYaCalificado(false);
      setMensajeCalificado("");
      return undefined;
    }
    (async () => {
      try {
        const califs = await obtenerCalificacionesPorEvaluacion(evaluacionId);
        const userId = normalizarId(user?.id);
        const existe = califs.some(
          (c) => normalizarId(c.calificadoPorId) === userId,
        );
        if (!cancelado) {
          setYaCalificado(existe);
          setMensajeCalificado(
            existe
              ? "Ya calificaste este proyecto anteriormente."
              : "",
          );
        }
      } catch {
        if (!cancelado) {
          setYaCalificado(false);
          setMensajeCalificado("");
        }
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [evaluacionId, user]);

  

  const proyectosDisponibles = useMemo(() => {
    if (!fichaId || !proyectoId) return [];
    const asigns = asignaciones.filter((a) => {
      const fichaAsignacion = normalizarId(a.proyecto?.fichaId || a.fichaId);
      const proyectoAsignacion = normalizarId(a.proyecto?._id || a.proyecto?.id);
      const origenOk = (a.origen || '').toLowerCase() === 'creacion';
      return fichaAsignacion === fichaId && proyectoAsignacion === proyectoId && origenOk;
    });
    if (asigns.length === 0) return [];
    const evaluacionExistente = asigns.find((x) => x.evaluacionId || x.evaluacion?._id);
    const evalId = evaluacionExistente
      ? normalizarId(evaluacionExistente.evaluacionId || evaluacionExistente.evaluacion?._id)
      : "";
    const asignacionIds = asigns.map((x) => normalizarId(x._id || x.id)).filter(Boolean);
    return [
      {
        asignacionId: asignacionIds[0],
        asignacionIds,
        evaluacionId: evalId,
        proyecto: asigns[0].proyecto,
        detalle: {
          proyecto: asigns[0].proyecto,
          estado: asigns[0].estado,
          fecha: asigns[0].createdAt,
          puntajeMaximo: evaluacionExistente?.evaluacion?.puntajeMaximo,
        },
      },
    ];
  }, [asignaciones, fichaId, proyectoId]);

  const proyectosAsignados = useMemo(() => {
    const mapa = new Map();
    asignaciones.forEach((a) => {
      const id = normalizarId(a.proyecto?._id || a.proyecto?.id);
      if (!id) return;
      if (!mapa.has(id)) {
        mapa.set(id, {
          id,
          nombre: a.proyecto?.nombre || "Proyecto sin nombre",
        });
      }
    });
    return Array.from(mapa.values());
  }, [asignaciones]);

  const fichasDelProyecto = useMemo(() => {
    if (!proyectoId) return [];
    const setIds = new Set(
      asignaciones
        .filter((a) => normalizarId(a.proyecto?._id || a.proyecto?.id) === proyectoId)
        .map((a) => normalizarId(a.proyecto?.fichaId || a.fichaId))
        .filter(Boolean),
    );
    return fichas.filter((f) => setIds.has(normalizarId(f)));
  }, [asignaciones, fichas, proyectoId]);

  const crearEvaluacionParaAsignacion = async (item) => {
    const proyecto = item.proyecto || {};
    const tituloBase = proyecto.nombre || "Evaluacion de proyecto";
    const inicio = new Date(Date.now() + 60 * 1000);
    const fin = new Date(inicio.getTime() + 7 * 24 * 60 * 60 * 1000);

    let nuevoId = "";
    try {
      const nuevaEvaluacion = await crearEvaluacion({
        titulo: tituloBase,
        descripcion:
          proyecto.descripcion ||
          "Evaluacion generada automaticamente para calificar este proyecto.",
        tipo: "proyecto",
        fechaInicio: inicio.toISOString(),
        fechaFin: fin.toISOString(),
        duracionMinutos: 120,
        puntajeMaximo: 100,
        puntajeMinimo: 60,
        instrucciones: proyecto.requisitos ? [proyecto.requisitos] : [],
      });
      nuevoId = normalizarId(nuevaEvaluacion._id || nuevaEvaluacion.id);
    } catch (error) {
      const status = error?.response?.status;
      if (status === 409) {
        const existentes = await listarMisEvaluaciones({ busqueda: tituloBase });
        const coincidencia = existentes.find((ev) =>
          (ev.titulo || "").toLowerCase() === tituloBase.toLowerCase(),
        );
        if (coincidencia) {
          nuevoId = normalizarId(coincidencia._id || coincidencia.id);
        } else {
          throw error;
        }
      } else {
        throw error;
      }
    }
    const asigns = asignaciones.filter((a) => {
      const fichaAsignacion = normalizarId(a.proyecto?.fichaId || a.fichaId);
      const proyectoAsignacion = normalizarId(a.proyecto?._id || a.proyecto?.id);
      const origenOk = (a.origen || '').toLowerCase() === 'creacion';
      return fichaAsignacion === fichaId && proyectoAsignacion === proyectoId && origenOk;
    });
    const estudiantesMongo = Array.from(
      new Set(
        asigns
          .map((a) => normalizarId(a.estudiante?._id || a.estudianteId))
          .filter(Boolean),
      ),
    );
    if (estudiantesMongo.length) {
      await asignarEstudiantesEvaluacion(nuevoId, estudiantesMongo);
    }

    await Promise.all(
      asigns.map((a) =>
        actualizarAsignacion(normalizarId(a._id || a.id), { evaluacionId: nuevoId }).catch(() => null),
      ),
    );

    setAsignaciones((prev) =>
      prev.map((a) => {
        const fid = normalizarId(a.proyecto?.fichaId || a.fichaId);
        const pid = normalizarId(a.proyecto?._id || a.proyecto?.id);
        const origenOk = (a.origen || '').toLowerCase() === 'creacion';
        if (fid === fichaId && pid === proyectoId && origenOk) {
          return { ...a, evaluacionId: nuevoId };
        }
        return a;
      }),
    );

    return nuevoId;
  };

  const guardarCalificacion = async () => {
    if (!fichaId) {
      alert("Selecciona la ficha");
      return;
    }
    if (!asignacionSeleccionada) {
      alert("Selecciona el proyecto/evaluacion");
      return;
    }
    if (yaCalificado) {
      alert("Ya calificaste este proyecto.");
      return;
    }
    let evaluacionObjetivo = evaluacionId;
    if (!evaluacionObjetivo) {
      try {
        evaluacionObjetivo = await crearEvaluacionParaAsignacion(
          asignacionSeleccionada,
        );
        setEvaluacionId(evaluacionObjetivo);
      } catch (error) {
        const msg =
          error?.response?.data?.message ||
          "No se pudo preparar la evaluacion para este proyecto. Intenta nuevamente o contacta al administrador.";
        alert(Array.isArray(msg) ? msg.join(", ") : msg);
        return;
      }
    }
    if (!criterio.trim()) {
      alert("Indica el criterio evaluado");
      return;
    }
    if (!puntaje || !puntajeMaximo) {
      alert("Debes registrar puntaje y puntaje maximo");
      return;
    }
    try {
      await crearCalificacion({
        evaluacionId: evaluacionObjetivo,
        criterio: criterio.trim(),
        puntaje: Number(puntaje),
        puntajeMaximo: Number(puntajeMaximo),
        comentarios: comentarios?.trim() || undefined,
      });
      alert("Calificacion guardada correctamente");
      setFichaId("");
      setEvaluacionId("");
      setAsignacionSeleccionada(null);
      setDetalleSeleccionado(null);
      setCriterio("");
      setPuntaje("");
      setPuntajeMaximo("");
      setComentarios("");
      setYaCalificado(true);
      setMensajeCalificado("Ya calificaste este proyecto.");
    } catch (err) {
      const msg =
        err?.response?.data?.message || "Error guardando la calificacion";
      alert(Array.isArray(msg) ? msg.join(", ") : msg);
    }
  };

  return (
    <div className="calificar-wrapper">
      <div className="calificar-card">
        <div className="calificar-header">
          <button className="calificar-back" onClick={() => navigate(-1)}>
            &#8592; Volver
          </button>
          <div>
            <h1>Calificar proyectos</h1>
            <p>Selecciona una evaluacion, asigna puntaje y deja tu retroalimentacion.</p>
          </div>
        </div>

        {error && <div className="alerta-error">{error}</div>}
        {cargando ? (
          <div className="cargando">Cargando proyectos...</div>
        ) : (
          <>
            <div className="filtros-seleccion">
              <div className="campo">
                <label>Proyecto</label>
                <select
                  value={proyectoId}
                  onChange={(e) => setProyectoId(e.target.value)}
                >
                  <option value="">-- Seleccionar --</option>
                  {proyectosAsignados.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div className="campo">
                <label>Ficha</label>
                <select
                  value={fichaId}
                  onChange={(e) => setFichaId(e.target.value)}
                  disabled={!proyectoId}
                >
                  <option value="">-- Seleccionar --</option>
                  {fichasDelProyecto.map((ficha) => {
                    const value = normalizarId(ficha);
                    return (
                      <option key={value} value={value}>
                        {[ficha.numero, ficha.nombre].filter(Boolean).join(" - ")}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="campo">
                <label>Proyecto/Evaluacion</label>
                <select
                  value={asignacionSeleccionada?.asignacionId || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    const info = proyectosDisponibles.find(
                      (p) => p.asignacionId === val,
                    );
                    setAsignacionSeleccionada(info || null);
                    setDetalleSeleccionado(info?.detalle || null);
                    setEvaluacionId(info?.evaluacionId || "");
                    setYaCalificado(false);
                    setMensajeCalificado("");
                    if (!info?.evaluacionId) {
                      setPuntaje("");
                      setPuntajeMaximo("");
                    }
                  }}
                  disabled={proyectosDisponibles.length === 0}
                >
                  <option value="">-- Seleccionar --</option>
                  {proyectosDisponibles.map((item) => (
                    <option key={item.asignacionId} value={item.asignacionId}>
                      {item.proyecto?.nombre || "Proyecto sin nombre"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {seleccionada && (
              <div className="resumen-evaluacion">
                <h3>{seleccionada.proyecto?.nombre || "Proyecto sin titulo"}</h3>
                <p>
                  <strong>Estado:</strong> {seleccionada.estado || "Pendiente"}
                </p>
                <p>
                  <strong>Fecha:</strong>{" "}
                  {seleccionada.fecha
                    ? new Date(seleccionada.fecha).toLocaleDateString()
                    : "-"}
                </p>
              </div>
            )}

            <div className="campo">
              <label>Criterio</label>
              <input
                type="text"
                placeholder="Selecciona o escribe un criterio definido por el administrador"
                value={criterio}
                onChange={(e) => setCriterio(e.target.value)}
                disabled={!asignacionSeleccionada || yaCalificado}
              />
              <p className="nota-auxiliar" style={{ marginTop: 4 }}>
                Este proyecto no tiene criterios configurados por el administrador.
              </p>
            </div>

            <div className="campo puntajes">
              <div>
                <label>Puntaje maximo</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="Ej: 5"
                  value={puntajeMaximo}
                  onChange={(e) => setPuntajeMaximo(e.target.value)}
                  disabled={!asignacionSeleccionada || yaCalificado}
                />
              </div>
              <div className="slider">
                <label>Puntaje obtenido</label>
                <input
                  type="range"
                  min="0"
                  max={puntajeMaximo || 10}
                  step="0.01"
                  value={puntaje || 0}
                  onChange={(e) => setPuntaje(e.target.value)}
                disabled={!puntajeMaximo || !asignacionSeleccionada || yaCalificado}
                />
                <span>
                  {puntaje || 0} / {puntajeMaximo || "-"}
                </span>
              </div>
            </div>

            <div className="campo">
              <label>Observaciones</label>
              <textarea
                placeholder="Escribe hallazgos, recomendaciones o acuerdos..."
                value={comentarios}
                onChange={(e) => setComentarios(e.target.value)}
                disabled={!asignacionSeleccionada || yaCalificado}
              />
            </div>

            {yaCalificado && (
              <p className="nota-auxiliar" style={{ marginTop: 0 }}>
                {mensajeCalificado ||
                  "Ya calificaste este proyecto. Si necesitas editar la nota, contacta al administrador."}
              </p>
            )}

            <button className="btn-guardar" onClick={guardarCalificacion} disabled={yaCalificado}>
              Guardar calificacion
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default CalificarProyectos;
