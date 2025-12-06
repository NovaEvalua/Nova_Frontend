import { useEffect, useState, useRef } from "react";
import * as XLSX from "xlsx";
import { useNavigate } from "react-router-dom";
import "../../assets/Styles/AdminUsuarios.css";
import Footer from "../Footer";
import {
  listarUsuarios,
  crearUsuario as apiCrearUsuario,
  eliminarUsuario as apiEliminarUsuario,
  actualizarUsuario as apiActualizarUsuario,
} from "../../services/usuarios";
import { listarFichasActivas, asignarEstudianteAFicha } from "../../services/fichas";
import { IoChevronDown, IoChevronUp } from "react-icons/io5";

function AdminUsuarios() {
  const navigate = useNavigate();

  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [mostrarModal, setMostrarModal] = useState(false);
  const [nuevoUsuario, setNuevoUsuario] = useState({
    nombre: "",
    apellidos: "",
    correo: "",
    rol: "estudiante",
    password: "",
  });
  const [fichas, setFichas] = useState([]);
  const [fichaSeleccionada, setFichaSeleccionada] = useState("");

  const [mostrarEditar, setMostrarEditar] = useState(false);
  const [editarUsuario, setEditarUsuario] = useState({
    id: "",
    nombre: "",
    apellidos: "",
    correo: "",
    rol: "",
    activo: true,
    estado: "ACTIVO",
  });

  const [seleccionados, setSeleccionados] = useState(new Set());
  const [filtroRol, setFiltroRol] = useState("todos");
  const [busqueda, setBusqueda] = useState("");
  const [mostrarAcciones, setMostrarAcciones] = useState(false);
  const accionesRef = useRef(null);
  const [colUsuarios, setColUsuarios] = useState(false);

  const handleInputChange = (e) => {
    setNuevoUsuario({ ...nuevoUsuario, [e.target.name]: e.target.value });
  };

  useEffect(() => {
    (async () => {
      try {
        setCargando(true);
        const data = await listarUsuarios();
        setUsuarios(data);
      } catch (err) {
        const msg = err?.response?.data?.message || "Error cargando usuarios";
        setError(Array.isArray(msg) ? msg.join(", ") : msg);
      } finally {
        setCargando(false);
      }
    })();
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (!accionesRef.current || accionesRef.current.contains(e.target)) return;
      setMostrarAcciones(false);
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, []);

  useEffect(() => {
    // Cargar fichas activas para asignación de estudiantes
    (async () => {
      try {
        const act = await listarFichasActivas();
        setFichas(act);
      } catch {
        // No bloquea la UI de usuarios si falla
        console.warn("No se pudieron cargar fichas activas");
      }
    })();
  }, []);

  const submitCrearUsuario = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (!nuevoUsuario.nombre || !nuevoUsuario.correo || !nuevoUsuario.password) {
        setError("Completa nombre, correo y contrasena");
        return;
      }
      if (nuevoUsuario.rol === 'estudiante' && !fichaSeleccionada) {
        setError('Selecciona la ficha para el estudiante');
        return;
      }

      const creado = await apiCrearUsuario(nuevoUsuario);
      // Si es estudiante, asignarlo a la ficha seleccionada
      if (creado && (creado._id || creado.id) && nuevoUsuario.rol === 'estudiante' && fichaSeleccionada) {
        try {
          await asignarEstudianteAFicha(fichaSeleccionada, (creado._id || creado.id));
        } catch (err) {
          console.error('Error asignando estudiante a ficha', err);
          // Seguimos aunque falle la asignación, para no perder el alta
        }
      }
      setUsuarios((prev) => [creado, ...prev]);
      setMostrarModal(false);
      setNuevoUsuario({ nombre: "", apellidos: "", correo: "", rol: "estudiante", password: "" });
      setFichaSeleccionada("");
    } catch (err) {
      const msg = err?.response?.data?.message || "Error al crear usuario";
      setError(Array.isArray(msg) ? msg.join(", ") : msg);
    }
  };

  const abrirEditar = (u) => {
    setEditarUsuario({
      id: u._id || u.id,
      nombre: u.nombre || "",
      apellidos: u.apellidos || "",
      correo: u.correo || "",
      rol: u.rol || "estudiante",
      activo: !!u.activo,
      estado: u.estado || (u.activo ? "ACTIVO" : "SUSPENDIDO"),
    });
    setMostrarEditar(true);
  };

  const onEditarInput = (e) => {
    const { name, value } = e.target;
    setEditarUsuario((prev) => ({ ...prev, [name]: name === "activo" ? value === "true" : value }));
  };

  const submitEditarUsuario = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const id = editarUsuario.id;
      const payload = {
        nombre: editarUsuario.nombre,
        apellidos: editarUsuario.apellidos,
        correo: editarUsuario.correo,
        rol: editarUsuario.rol,
        activo: editarUsuario.activo,
        estado: editarUsuario.estado,
      };
      const actualizado = await apiActualizarUsuario(id, payload);
      setUsuarios((prev) => prev.map((u) => ((u._id || u.id) === id ? actualizado : u)));
      setMostrarEditar(false);
    } catch (err) {
      const msg = err?.response?.data?.message || "Error al actualizar usuario";
      setError(Array.isArray(msg) ? msg.join(", ") : msg);
    }
  };

  const usuariosFiltrados = usuarios.filter((u) => {
    const rolOk = filtroRol === "todos" ? true : (u.rol === filtroRol);
    const texto = busqueda.trim().toLowerCase();
    const textoOk = !texto
      || (u.nombre || "").toLowerCase().includes(texto)
      || (u.apellidos || "").toLowerCase().includes(texto)
      || (u.correo || "").toLowerCase().includes(texto);
    return rolOk && textoOk;
  });

  const toggleSeleccion = (id) => {
    setSeleccionados((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const seleccionarTodo = () => {
    const ids = usuariosFiltrados.map((u) => u._id || u.id);
    setSeleccionados(new Set(ids));
  };

  const limpiarSeleccion = () => {
    setSeleccionados(new Set());
  };

  const seleccionarSoloRol = (rol) => {
    const ids = usuariosFiltrados.filter((u) => u.rol === rol).map((u) => u._id || u.id);
    setSeleccionados(new Set(ids));
  };


  const exportarSeleccionadosExcel = () => {
    const lista = usuariosFiltrados.filter((u) => seleccionados.has(u._id || u.id));
    if (lista.length === 0) { alert("No hay usuarios seleccionados"); return; }
    const datos = [
      ["Nombre", "Apellidos", "Correo", "Rol", "Estado"],
      ...lista.map((u) => [u.nombre || "", u.apellidos || "", u.correo || "", u.rol || "", (u.estado || (u.activo ? "ACTIVO" : "SUSPENDIDO"))])
    ];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(datos);
    XLSX.utils.book_append_sheet(wb, ws, "Usuarios");
    XLSX.writeFile(wb, "usuarios_seleccionados.xlsx");
  };

  const onEliminarSeleccionados = async () => {
    if (seleccionados.size === 0) { alert("No hay usuarios seleccionados"); return; }
    if (!confirm(`¿Eliminar ${seleccionados.size} usuario(s) seleccionados?`)) return;
    try {
      const ids = Array.from(seleccionados);
      const idsFiltrados = ids.filter((id) => {
        const u = usuarios.find((x) => (x._id || x.id) === id);
        return u?.correo?.toLowerCase() !== 'admin@sena.local';
      });
      await Promise.all(idsFiltrados.map((id) => apiEliminarUsuario(id).catch(() => null)));
      setUsuarios((prev) => prev.filter((u) => !idsFiltrados.includes(u._id || u.id)));
      limpiarSeleccion();
    } catch (err) {
      const msg = err?.response?.data?.message || "Error al eliminar seleccionados";
      alert(Array.isArray(msg) ? msg.join(", ") : msg);
    }
  };

  const onEliminar = async (id) => {
    if (!confirm("¿Eliminar este usuario?")) return;
    try {
      const usuario = usuarios.find((u) => (u._id || u.id) === id);
      if (usuario?.correo?.toLowerCase() === 'admin@sena.local') {
        alert('No se puede eliminar el administrador por defecto');
        return;
      }
      await apiEliminarUsuario(id);
      setUsuarios((prev) => prev.filter((u) => (u._id || u.id) !== id));
    } catch (err) {
      const msg = err?.response?.data?.message || "Error al eliminar usuario";
      alert(Array.isArray(msg) ? msg.join(", ") : msg);
    }
  };

  return (
    <>
    <div className="admin-usuarios-container">
      <div className="volver-container">
        <button className="volver-btn" onClick={() => navigate("/admin")}>
          « Volver
        </button>
      </div>
      <h2 className="titulo">Gestión de Usuarios</h2>
      <p className="descripcion">Aquí puedes crear usuarios del sistema (solo administradores).</p>

      <div className="crear-container">
        <button onClick={() => setMostrarModal(true)} className="btn-crear">+ Crear Usuario</button>
        <div className="acciones-menu" ref={accionesRef}>
          <button className="btn-acciones" onClick={() => setMostrarAcciones((v) => !v)}>Acciones</button>
          {mostrarAcciones && (
            <div className="acciones-lista">
              <button className="menu-item" onClick={() => { seleccionarTodo(); setMostrarAcciones(false); }}>Seleccionar todo</button>
              <button className="menu-item" onClick={() => { seleccionarSoloRol('estudiante'); setMostrarAcciones(false); }}>Solo estudiantes</button>
              <button className="menu-item" onClick={() => { seleccionarSoloRol('evaluador'); setMostrarAcciones(false); }}>Solo evaluadores</button>
              <button className="menu-item" onClick={() => { seleccionarSoloRol('administrador'); setMostrarAcciones(false); }}>Solo administradores</button>
              <button className="menu-item peligro" onClick={() => { onEliminarSeleccionados(); setMostrarAcciones(false); }}>Eliminar seleccionados</button>
              <button className="menu-item" onClick={() => { limpiarSeleccion(); setMostrarAcciones(false); }}>Limpiar selección</button>
              <button className="menu-item" onClick={() => { exportarSeleccionadosExcel(); setMostrarAcciones(false); }}>Exportar seleccionados (Excel)</button>
            </div>
          )}
        </div>
      </div>

      {error && (<div className="alerta-error">{error}</div>)}
      {cargando ? (
        <div className="cargando">Cargando usuarios...</div>
      ) : (
        <>
          <div className="filtros">
            <div className="filtros-roles">
              <button className={`chip ${filtroRol==='todos'?'activo':''}`} onClick={()=>setFiltroRol('todos')}>Todos</button>
              <button className={`chip ${filtroRol==='estudiante'?'activo':''}`} onClick={()=>setFiltroRol('estudiante')}>Estudiantes</button>
              <button className={`chip ${filtroRol==='evaluador'?'activo':''}`} onClick={()=>setFiltroRol('evaluador')}>Evaluadores</button>
              <button className={`chip ${filtroRol==='administrador'?'activo':''}`} onClick={()=>setFiltroRol('administrador')}>Administradores</button>
            </div>
            <input className="input-busqueda" placeholder="Buscar por nombre, correo..." value={busqueda} onChange={(e)=>setBusqueda(e.target.value)} />
          </div>

          <div className="seccion-header">
            <h3 className="subtitulo">Lista de Usuarios</h3>
            <button className="toggle-btn" onClick={() => setColUsuarios((v)=>!v)} aria-label="Toggle lista de usuarios">
              {colUsuarios ? <IoChevronDown /> : <IoChevronUp />}
            </button>
          </div>

          {!colUsuarios && (
            <table className="tabla-usuarios">
              <thead>
                <tr>
                  <th className="col-sel"></th>
                  <th>Nombre</th>
                  <th>Apellidos</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th className="col-acciones"></th>
                </tr>
              </thead>
              <tbody>
                {usuariosFiltrados.map((u) => {
                  const id = u._id || u.id;
                  return (
                    <tr key={id}>
                      <td className="col-sel">
                        <input type="checkbox" checked={seleccionados.has(id)} onChange={() => toggleSeleccion(id)} />
                      </td>
                      <td>{u.nombre}</td>
                      <td>{u.apellidos || '-'}</td>
                      <td>{u.correo}</td>
                      <td>{u.rol}</td>
                      <td>{u.activo ? 'Activo' : 'Inactivo'}</td>
                      <td className="col-acciones">
                        <div className="acciones-cell">
                          <button className="btn-editar" onClick={() => abrirEditar(u)}>Editar</button>
                          <button className="btn-eliminar" onClick={() => onEliminar(id)}>Eliminar</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </>
      )}

      {mostrarModal && (
        <div className="modal">
          <div className="modal-content">
            <h3>Nuevo Usuario</h3>
            <form onSubmit={submitCrearUsuario}>
              <input
                type="text"
                name="nombre"
                placeholder="Nombre"
                value={nuevoUsuario.nombre}
                onChange={handleInputChange}
                required
              />
              <input
                type="text"
                name="apellidos"
                placeholder="Apellidos"
                value={nuevoUsuario.apellidos}
                onChange={handleInputChange}
              />
              <input
                type="email"
                name="correo"
                placeholder="Correo"
                value={nuevoUsuario.correo}
                onChange={handleInputChange}
                required
              />
              <select name="rol" value={nuevoUsuario.rol} onChange={handleInputChange}>
                <option value="administrador">Administrador</option>
                <option value="evaluador">Evaluador</option>
                <option value="estudiante">Estudiante</option>
              </select>

              {nuevoUsuario.rol === 'estudiante' && (
                <div className="campo-select">
                  <label htmlFor="ficha-select">Ficha</label>
                  <select
                    id="ficha-select"
                    value={fichaSeleccionada}
                    onChange={(e) => setFichaSeleccionada(e.target.value)}
                    required
                  >
                    <option value="">— Selecciona la ficha —</option>
                    {fichas.map((f) => (
                      <option key={f._id || f.id} value={f._id || f.id}>
                        {f.numero} - {f.programa}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <input
                type="password"
                name="password"
                placeholder="Contrasena"
                value={nuevoUsuario.password}
                onChange={handleInputChange}
                required
              />
              <div className="modal-acciones">
                <button type="submit" className="btn-crear">Guardar</button>
                <button onClick={() => setMostrarModal(false)} type="button" className="btn-cancelar">Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {mostrarEditar && (
        <div className="modal">
          <div className="modal-content">
            <h3>Editar Usuario</h3>
            <form onSubmit={submitEditarUsuario}>
              <input
                type="text"
                name="nombre"
                placeholder="Nombre"
                value={editarUsuario.nombre}
                onChange={onEditarInput}
                required
              />
              <input
                type="text"
                name="apellidos"
                placeholder="Apellidos"
                value={editarUsuario.apellidos}
                onChange={onEditarInput}
              />
              <input
                type="email"
                name="correo"
                placeholder="Correo"
                value={editarUsuario.correo}
                onChange={onEditarInput}
                required
              />
              <select name="rol" value={editarUsuario.rol} onChange={onEditarInput}>
                <option value="administrador">Administrador</option>
                <option value="evaluador">Evaluador</option>
                <option value="estudiante">Estudiante</option>
              </select>
              <select name="estado" value={editarUsuario.estado} onChange={onEditarInput}>
                <option value="ACTIVO">ACTIVO</option>
                <option value="SUSPENDIDO">SUSPENDIDO</option>
                <option value="RETIRADO">RETIRADO</option>
              </select>
              <div className="modal-acciones">
                <button type="submit" className="btn-crear">Guardar cambios</button>
                <button onClick={() => setMostrarEditar(false)} type="button" className="btn-cancelar">Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      
    </div>
    <Footer />
    </>
  );
}

export default AdminUsuarios;
