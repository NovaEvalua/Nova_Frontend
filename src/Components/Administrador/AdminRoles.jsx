import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../../assets/Styles/AdminRoles.css";
import { listarUsuarios, actualizarUsuario } from "../../services/usuarios";
import {
  listarFichas,
  asignarEstudianteAFicha,
  desasignarEstudianteDeFicha,
} from "../../services/fichas";
import { IoChevronDown, IoChevronUp } from "react-icons/io5";
import Footer from "../Footer";

function AdminRoles() {
  const navigate = useNavigate();
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [fichaPorEstudiante, setFichaPorEstudiante] = useState({});
  const [fichas, setFichas] = useState([]);
  const [moviendoFicha, setMoviendoFicha] = useState({});
  const [filtroRol, setFiltroRol] = useState("todos");
  const [filtroEstado, setFiltroEstado] = useState("todos");
  const [filtroFicha, setFiltroFicha] = useState("");
  const [colEstudiantes, setColEstudiantes] = useState(false);
  const [colEvaluadores, setColEvaluadores] = useState(false);
  const [colAdmins, setColAdmins] = useState(false);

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

  const formatearFicha = (ficha) => {
    if (!ficha) return "Ficha sin nombre";
    return (
      [ficha.numero, ficha.nombre].filter(Boolean).join(" - ") ||
      ficha.numero ||
      ficha.nombre ||
      "Ficha sin nombre"
    );
  };

  const construirMapaFichas = (lista) => {
    const mapa = {};
    (lista || []).forEach((ficha) => {
      const fichaId = normalizarId(ficha);
      const etiqueta = formatearFicha(ficha);
      (ficha.estudiantes || ficha.estudiantesIds || []).forEach((est) => {
        const estudianteId = normalizarId(est);
        if (estudianteId) {
          mapa[estudianteId] = { fichaId, etiqueta };
        }
      });
    });
    return mapa;
  };

  useEffect(() => {
    (async () => {
      try {
        setCargando(true);
        const [data, fichasListado] = await Promise.all([
          listarUsuarios(),
          listarFichas(),
        ]);
        setUsuarios(data);
        setFichas(fichasListado);
        setFichaPorEstudiante(construirMapaFichas(fichasListado));
      } catch (err) {
        const msg = err?.response?.data?.message || "Error cargando usuarios";
        setError(Array.isArray(msg) ? msg.join(", ") : msg);
      } finally {
        setCargando(false);
      }
    })();
  }, []);

  const cambiarEstado = async (u, nuevoEstado) => {
    try {
      await actualizarUsuario(u._id || u.id, {
        estado: nuevoEstado,
        activo: nuevoEstado === "ACTIVO",
      });
      setUsuarios((prev) =>
        prev.map((x) =>
          (x._id || x.id) === (u._id || u.id)
            ? { ...x, estado: nuevoEstado, activo: nuevoEstado === "ACTIVO" }
            : x,
        ),
      );
    } catch (err) {
      alert(err?.response?.data?.message || "No se pudo cambiar el estado");
    }
  };

  const refrescarFichas = async () => {
    const fichasListado = await listarFichas();
    setFichas(fichasListado);
    setFichaPorEstudiante(construirMapaFichas(fichasListado));
  };

  const cambiarFichaEstudiante = async (usuario, nuevaFichaId) => {
    const estudianteId = normalizarId(usuario);
    const actualId = fichaPorEstudiante[estudianteId]?.fichaId || "";
    if (nuevaFichaId === actualId) return;

    setMoviendoFicha((prev) => ({ ...prev, [estudianteId]: true }));
    try {
      if (actualId) {
        await desasignarEstudianteDeFicha(actualId, estudianteId);
      }
      if (nuevaFichaId) {
        await asignarEstudianteAFicha(nuevaFichaId, estudianteId);
      }
      await refrescarFichas();
    } catch (err) {
      const msg =
        err?.response?.data?.message || "No se pudo reasignar la ficha";
      alert(Array.isArray(msg) ? msg.join(", ") : msg);
      // Revertir mapa volviendo a cargar los datos actuales
      await refrescarFichas();
    } finally {
      setMoviendoFicha((prev) => ({ ...prev, [estudianteId]: false }));
    }
  };

  const estudiantes = usuarios.filter((u) => u.rol === "estudiante");
  const evaluadores = usuarios.filter((u) => u.rol === "evaluador");
  const admins = usuarios.filter((u) => u.rol === "administrador");

  const estadoOk = (u) => {
    const e = u.estado || (u.activo ? "ACTIVO" : "SUSPENDIDO");
    return filtroEstado === "todos" || e === filtroEstado;
  };
  const fichaOkEstudiante = (u) => {
    if (!filtroFicha) return true;
    const estudianteId = u._id || u.id;
    return fichaPorEstudiante[estudianteId]?.fichaId === filtroFicha;
  };
  const estudiantesFiltrados = estudiantes.filter(estadoOk).filter(fichaOkEstudiante);
  const evaluadoresFiltrados = evaluadores.filter(estadoOk);
  const adminsFiltrados = admins.filter(estadoOk);
  const mostrarEstudiantes = filtroRol === "todos" || filtroRol === "estudiante";
  const mostrarEvaluadores = filtroRol === "todos" || filtroRol === "evaluador";
  const mostrarAdmins = filtroRol === "todos" || filtroRol === "administrador";

  return (
    <>
    <div className="admin-roles-container">
      <div className="volver-container">
        <button className="volver-btn" onClick={() => navigate("/admin")}>
          « Volver
        </button>
      </div>
      <h2 className="admin-title">Control de Roles</h2>
      <p className="descripcion-roles">Asigna permisos, fichas y roles por perfil.</p>

      {error && <div className="alerta-error">{error}</div>}
      {cargando ? (
        <div className="cargando">Cargando usuarios...</div>
      ) : (
        <>
          <div className="filtros">
            <div className="filtros-roles">
              <button className={`chip ${filtroRol === "todos" ? "activo" : ""}`} onClick={() => setFiltroRol("todos")}>Todos</button>
              <button className={`chip ${filtroRol === "estudiante" ? "activo" : ""}`} onClick={() => setFiltroRol("estudiante")}>Estudiantes</button>
              <button className={`chip ${filtroRol === "evaluador" ? "activo" : ""}`} onClick={() => setFiltroRol("evaluador")}>Evaluadores</button>
              <button className={`chip ${filtroRol === "administrador" ? "activo" : ""}`} onClick={() => setFiltroRol("administrador")}>Administradores</button>
            </div>
            <div className="filtros-selects">
              <select className="select-filtro" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
                <option value="todos">Todos los estados</option>
                <option value="ACTIVO">ACTIVO</option>
                <option value="SUSPENDIDO">SUSPENDIDO</option>
                <option value="RETIRADO">RETIRADO</option>
              </select>
              <select className="select-filtro" value={filtroFicha} onChange={(e) => setFiltroFicha(e.target.value)}>
                <option value="">Todas las fichas</option>
                {fichas.map((ficha) => (
                  <option key={ficha._id || ficha.id} value={ficha._id || ficha.id}>{formatearFicha(ficha)}</option>
                ))}
              </select>
            </div>
          </div>
          {mostrarEstudiantes && (
            <div className="roles-seccion">
              <div className="seccion-header">
                <h3 className="subtitulo-roles">Estudiantes</h3>
                <button className="toggle-btn" onClick={() => setColEstudiantes((v) => !v)} aria-label="Toggle estudiantes">
                  {colEstudiantes ? <IoChevronDown /> : <IoChevronUp />}
                </button>
              </div>
              {!colEstudiantes && (
                estudiantesFiltrados.length === 0 ? (
                  <p>No hay estudiantes registrados.</p>
                ) : (
                  <table className="tabla-roles">
                    <thead>
                      <tr>
                        <th>Usuario</th>
                        <th>Correo</th>
                        <th>Ficha</th>
                        <th>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {estudiantesFiltrados.map((u) => {
                        const estudianteId = u._id || u.id;
                        const fichaInfo = fichaPorEstudiante[estudianteId];
                        return (
                          <tr key={estudianteId}>
                            <td>{[u.nombre, u.apellidos].filter(Boolean).join(" ")}</td>
                            <td>{u.correo}</td>
                            <td>
                              <div className="ficha-actual">{fichaInfo?.etiqueta || "Sin ficha"}</div>
                              <select
                                value={fichaInfo?.fichaId || ""}
                                onChange={(e) => cambiarFichaEstudiante(u, e.target.value)}
                                disabled={moviendoFicha[estudianteId]}
                              >
                                <option value="">Sin ficha</option>
                                {fichas.map((ficha) => {
                                  const value = ficha._id || ficha.id;
                                  return (
                                    <option key={value} value={value}>{formatearFicha(ficha)}</option>
                                  );
                                })}
                              </select>
                            </td>
                            <td>
                              <select
                                value={u.estado || (u.activo ? "ACTIVO" : "SUSPENDIDO")}
                                onChange={(e) => cambiarEstado(u, e.target.value)}
                              >
                                <option value="ACTIVO">ACTIVO</option>
                                <option value="SUSPENDIDO">SUSPENDIDO</option>
                                <option value="RETIRADO">RETIRADO</option>
                              </select>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )
              )}
            </div>
          )}

          {mostrarEvaluadores && (
            <div className="roles-seccion">
              <div className="seccion-header">
                <h3 className="subtitulo-roles">Evaluadores</h3>
                <button className="toggle-btn" onClick={() => setColEvaluadores((v) => !v)} aria-label="Toggle evaluadores">
                  {colEvaluadores ? <IoChevronDown /> : <IoChevronUp />}
                </button>
              </div>
              {!colEvaluadores && (
                evaluadoresFiltrados.length === 0 ? (
                  <p>No hay evaluadores registrados.</p>
                ) : (
                  <table className="tabla-roles">
                    <thead>
                      <tr>
                        <th>Usuario</th>
                        <th>Correo</th>
                        <th>Rol</th>
                        <th>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {evaluadoresFiltrados.map((u) => (
                        <tr key={u._id || u.id}>
                          <td>{[u.nombre, u.apellidos].filter(Boolean).join(" ")}</td>
                          <td>{u.correo}</td>
                          <td>{u.rol}</td>
                          <td>
                            <select
                              value={u.estado || (u.activo ? "ACTIVO" : "SUSPENDIDO")}
                              onChange={(e) => cambiarEstado(u, e.target.value)}
                            >
                              <option value="ACTIVO">ACTIVO</option>
                              <option value="SUSPENDIDO">SUSPENDIDO</option>
                              <option value="RETIRADO">RETIRADO</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}
            </div>
          )}

          {mostrarAdmins && (
            <div className="roles-seccion">
              <div className="seccion-header">
                <h3 className="subtitulo-roles">Administradores</h3>
                <button className="toggle-btn" onClick={() => setColAdmins((v) => !v)} aria-label="Toggle administradores">
                  {colAdmins ? <IoChevronDown /> : <IoChevronUp />}
                </button>
              </div>
              {!colAdmins && (
                adminsFiltrados.length === 0 ? (
                  <p>No hay administradores registrados.</p>
                ) : (
                  <table className="tabla-roles">
                    <thead>
                      <tr>
                        <th>Usuario</th>
                        <th>Correo</th>
                        <th>Rol</th>
                        <th>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {adminsFiltrados.map((u) => (
                        <tr key={u._id || u.id}>
                          <td>{[u.nombre, u.apellidos].filter(Boolean).join(" ")}</td>
                          <td>{u.correo}</td>
                          <td>{u.rol}</td>
                          <td>
                            <select
                              value={u.estado || (u.activo ? "ACTIVO" : "SUSPENDIDO")}
                              onChange={(e) => cambiarEstado(u, e.target.value)}
                            >
                              <option value="ACTIVO">ACTIVO</option>
                              <option value="SUSPENDIDO">SUSPENDIDO</option>
                              <option value="RETIRADO">RETIRADO</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}
            </div>
          )}
        </>
      )}

      
    </div>
    <Footer />
    </>
  );
}

export default AdminRoles;
