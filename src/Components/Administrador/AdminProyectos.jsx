import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Footer from "../Footer";
import "../../assets/Styles/AdminProyectos.css";
import { listarProyectos, crearProyecto, asignarEvaluadorProyecto, cambiarEstadoProyecto, actualizarProyecto, asignarInstructorProyecto } from "../../services/proyectos";
import { listarFichasActivas, obtenerFicha } from "../../services/fichas";
import { listarUsuarios } from "../../services/usuarios";
import { asignarProyecto as crearAsignacionEstudiante } from "../../services/asignaciones";
import api from "../../services/api";
import { IoSearch } from "react-icons/io5";

function AdminProyectos() {
  const navigate = useNavigate();

  const [proyectos, setProyectos] = useState([]);
  const [evaluadores, setEvaluadores] = useState([]);
  const [estudiantes, setEstudiantes] = useState([]);
  const [fichas, setFichas] = useState([]);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [guardandoEditar, setGuardandoEditar] = useState(false);
  
  const [nombreFichaPorId, setNombreFichaPorId] = useState({});
  const [, setEstudiantesDeFicha] = useState([]);
  const [mostrarEditar, setMostrarEditar] = useState(false);
  const [editarProyecto, setEditarProyecto] = useState({ id: "", nombre: "", descripcion: "", fechaEntrega: "", formato: "PDF", requisitos: "", fichaIds: [], instructores: [], estudiantesIds: [], evaluadoresAsignadosIds: [], estado: "" });
  const [editarOriginalInstructorNames, setEditarOriginalInstructorNames] = useState([]);
  const [editarOriginalInstructorIds, setEditarOriginalInstructorIds] = useState([]);
  const [editarOriginalEstado, setEditarOriginalEstado] = useState("");
  const [buscarAprendizCrear, setBuscarAprendizCrear] = useState("");
  const [buscarAprendizEditar, setBuscarAprendizEditar] = useState("");
  const [buscarEvaluadorCrear, setBuscarEvaluadorCrear] = useState("");
  const [buscarEvaluadorEditar, setBuscarEvaluadorEditar] = useState("");
  const [dropdownAprendizCrearOpen, setDropdownAprendizCrearOpen] = useState(false);
  const [dropdownAprendizEditarOpen, setDropdownAprendizEditarOpen] = useState(false);
  const [dropdownInstrCrearOpen, setDropdownInstrCrearOpen] = useState(false);
  const [dropdownInstrEditarOpen, setDropdownInstrEditarOpen] = useState(false);

  const [nuevoProyecto, setNuevoProyecto] = useState({
    nombre: "",
    descripcion: "",
    instructores: [],
    fechaEntrega: "",
    formato: "PDF",
    requisitos: "",
    fichaIds: [],
    estudiantesIds: [],
    evaluadoresAsignadosIds: [],
    evaluadorAsignadoId: "",
  });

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

  // Normaliza una fecha de entrada a ISO al final del día
  const toISOEndOfDay = (valor) => {
    if (!valor) return undefined;
    // YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
      return `${valor}T23:59:00.000Z`;
    }
    // DD/MM/YYYY
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(valor)) {
      const [d, m, y] = valor.split('/');
      const dt = new Date(Number(y), Number(m) - 1, Number(d), 23, 59, 0);
      if (!isNaN(dt.getTime())) return dt.toISOString();
    }
    // Intento genérico
    const dt = new Date(valor);
    if (!isNaN(dt.getTime())) return dt.toISOString();
    return undefined;
  };

  const toDateInput = (iso) => {
    if (!iso) return "";
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return "";
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    } catch {
      return "";
    }
  };

  const labelEstudiantes = (ids = []) => {
    const map = new Map(estudiantes.map((u) => [String(u._id || u.id), [u.nombre, u.apellidos].filter(Boolean).join(" ")]))
    const nombres = (ids || []).map((id) => map.get(String(id))).filter(Boolean)
    if (!nombres.length) return "— Sin aprendices —"
    return nombres.join(", ")
  };

  const toggleInstructorCrear = (nombre) => {
    setNuevoProyecto((prev) => {
      const exists = (prev.instructores || []).includes(nombre);
      const list = exists ? prev.instructores.filter((n) => n !== nombre) : [...(prev.instructores || []), nombre];
      const ev = evaluadores.find((e) => [e.nombre, e.apellidos].filter(Boolean).join(" ") === nombre);
      const id = ev ? String(ev._id || ev.id) : "";
      const baseIds = Array.isArray(prev.evaluadoresAsignadosIds) ? prev.evaluadoresAsignadosIds : [];
      const ids = id ? (baseIds.includes(id) ? baseIds.filter((x) => x !== id) : [...baseIds, id]) : baseIds;
      return { ...prev, instructores: list, evaluadoresAsignadosIds: ids };
    });
  };

  const toggleInstructorEditar = (nombre) => {
    setEditarProyecto((prev) => {
      const exists = (prev.instructores || []).includes(nombre);
      const list = exists ? prev.instructores.filter((n) => n !== nombre) : [...(prev.instructores || []), nombre];
      const ev = evaluadores.find((e) => [e.nombre, e.apellidos].filter(Boolean).join(" ") === nombre);
      const id = ev ? String(ev._id || ev.id) : "";
      const baseIds = Array.isArray(prev.evaluadoresAsignadosIds) ? prev.evaluadoresAsignadosIds : [];
      const ids = id ? (baseIds.includes(id) ? baseIds.filter((x) => x !== id) : [...baseIds, id]) : baseIds;
      return { ...prev, instructores: list, evaluadoresAsignadosIds: ids };
    });
  };

  const toggleAprendizCrear = (id) => {
    setNuevoProyecto((prev) => {
      const base = Array.isArray(prev.estudiantesIds) ? prev.estudiantesIds : []
      const exists = base.includes(id)
      const list = exists ? base.filter((x) => x !== id) : [...base, id]
      return { ...prev, estudiantesIds: list }
    })
  }

  const toggleAprendizEditar = (id) => {
    setEditarProyecto((prev) => {
      const base = Array.isArray(prev.estudiantesIds) ? prev.estudiantesIds : []
      const exists = base.includes(id)
      const list = exists ? base.filter((x) => x !== id) : [...base, id]
      return { ...prev, estudiantesIds: list }
    })
  }

  useEffect(() => {
    (async () => {
      try {
        setCargando(true);
        const [proys, users, fichasActivas] = await Promise.all([
          listarProyectos(),
          listarUsuarios(),
          listarFichasActivas(),
        ]);
        setProyectos(proys);
        setEvaluadores(users.filter((u) => u.rol === "evaluador"));
        setEstudiantes(users.filter((u) => u.rol === "estudiante"));
        setFichas(fichasActivas);
        const mapaFichas = {};
        fichasActivas.forEach((f) => {
          const key = normalizarId(f);
          if (key) {
            const etiqueta = [f.numero, f.nombre].filter(Boolean).join(" - ") || "Ficha sin nombre";
            mapaFichas[key] = etiqueta;
          }
        });
        setNombreFichaPorId(mapaFichas);
        // no necesitamos estudiantes; asignación será por ficha
      } catch (err) {
        const msg = err?.response?.data?.message || "Error cargando proyectos o usuarios";
        setError(Array.isArray(msg) ? msg.join(", ") : msg);
      } finally {
        setCargando(false);
      }
    })();
  }, []);

  const handleChange = (e) => {
    setNuevoProyecto({ ...nuevoProyecto, [e.target.name]: e.target.value });
  };

  const onChangeFicha = async (e) => {
    const fichaId = e.target.value;
    // multiseleccion en creación: usar fichaIds
    if (e.target.multiple) {
      const seleccionadas = Array.from(e.target.selectedOptions, (opt) => opt.value);
      setNuevoProyecto({ ...nuevoProyecto, fichaIds: seleccionadas, estudiantesIds: [] });
      if (!seleccionadas.length) {
        setEstudiantesDeFicha([]);
        return;
      }
      try {
        // cargar estudiantes de la primera ficha seleccionada
        const ficha = await obtenerFicha(seleccionadas[0]);
        const ids = (ficha?.estudiantes || []).map((est) => est._id || est.id);
        const filtrados = estudiantes.filter((u) => ids.includes(u._id || u.id));
        setEstudiantesDeFicha(filtrados);
      } catch {
        setEstudiantesDeFicha([]);
      }
    } else {
      setNuevoProyecto({ ...nuevoProyecto, fichaIds: fichaId ? [fichaId] : [], estudiantesIds: [] });
      if (!fichaId) {
        setEstudiantesDeFicha([]);
        return;
      }
      try {
        const ficha = await obtenerFicha(fichaId);
        const ids = (ficha?.estudiantes || []).map((e) => e._id || e.id);
        const filtrados = estudiantes.filter((u) => ids.includes(u._id || u.id));
        setEstudiantesDeFicha(filtrados);
      } catch {
        setEstudiantesDeFicha([]);
      }
    }
  };

  

  const onCrearProyecto = async (e) => {
    e.preventDefault();
    setError("");
    try {
      // Validaciones de cliente para mensajes claros
      if (!nuevoProyecto.nombre || nuevoProyecto.nombre.trim().length < 3) {
        setError("El nombre debe tener al menos 3 caracteres");
        return;
      }
      if (!nuevoProyecto.descripcion || nuevoProyecto.descripcion.trim().length < 10) {
        setError("La descripción debe tener al menos 10 caracteres");
        return;
      }
      if (nuevoProyecto.requisitos && nuevoProyecto.requisitos.trim().length < 10) {
        setError("Los requisitos deben tener al menos 10 caracteres (o déjalo vacío)");
        return;
      }

      const fechaISO = toISOEndOfDay(nuevoProyecto.fechaEntrega);
      if (nuevoProyecto.fechaEntrega && !fechaISO) {
        setError("Fecha inválida. Usa YYYY-MM-DD o DD/MM/YYYY");
        return;
      }

      const payload = {
        nombre: nuevoProyecto.nombre,
        descripcion: nuevoProyecto.descripcion,
        instructores: nuevoProyecto.instructores,
        fechaEntrega: fechaISO,
        formato: nuevoProyecto.formato,
        requisitos: nuevoProyecto.requisitos || undefined,
        fichasIds: nuevoProyecto.fichaIds && nuevoProyecto.fichaIds.length > 0 ? nuevoProyecto.fichaIds : undefined,
        evaluadoresAsignadosIds: (nuevoProyecto.evaluadoresAsignadosIds && nuevoProyecto.evaluadoresAsignadosIds.length > 0) ? nuevoProyecto.evaluadoresAsignadosIds : undefined,
        evaluadorAsignadoId: nuevoProyecto.evaluadorAsignadoId || undefined,
      };
      const creado = await crearProyecto(payload);
      setProyectos((prev) => [creado, ...prev]);
      if (Array.isArray(nuevoProyecto.estudiantesIds) && nuevoProyecto.estudiantesIds.length && nuevoProyecto.evaluadorAsignadoId) {
        try {
          const proyectoId = creado._id || creado.id;
          for (const estId of nuevoProyecto.estudiantesIds) {
            try { await crearAsignacionEstudiante({ proyectoId, evaluadorId: nuevoProyecto.evaluadorAsignadoId, estudianteId: estId }); } catch (e) { console.warn(e); }
          }
        } catch (e) { console.warn(e); }
      }
      setMostrarFormulario(false);
      setNuevoProyecto({ nombre: "", descripcion: "", instructores: [], fechaEntrega: "", formato: "PDF", requisitos: "", fichaIds: [], estudiantesIds: [], evaluadoresAsignadosIds: [], evaluadorAsignadoId: "" });
      setEstudiantesDeFicha([]);
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || "Error al crear proyecto";
      setError(Array.isArray(msg) ? msg.join(", ") : msg);
    }
  };

  const onAsignarEvaluador = async (proyId, evaluadorId) => {
    try {
      await asignarEvaluadorProyecto(proyId, evaluadorId);
      const proys = await listarProyectos();
      setProyectos(proys);
    } catch (err) {
      alert(err?.response?.data?.message || "Error al asignar evaluador");
    }
  };

  

  const onEliminarProyecto = async (proyId) => {
    const ok = window.confirm("¿Seguro que deseas eliminar este proyecto? Esta acción no se puede deshacer.");
    if (!ok) return;
    try {
      await api.delete(`/proyectos/${proyId}`);
      const proys = await listarProyectos();
      setProyectos(proys);
      alert("Proyecto eliminado");
    } catch (err) {
      const msg = err?.response?.data?.message || "Error al eliminar el proyecto";
      alert(Array.isArray(msg) ? msg.join(", ") : msg);
    }
  };

  const abrirEditar = (proy) => {
    const fichasSel = (proy.fichasIds && proy.fichasIds.length > 0) ? proy.fichasIds.map((fid) => normalizarId(fid)) : (proy.fichaId ? [normalizarId(proy.fichaId)] : []);
    const nombresInstr = Array.isArray(proy.instructoresNombres) ? proy.instructoresNombres : [];
    const fechaInput = toDateInput(proy.fechaEntrega);
    const evalsSel = Array.isArray(proy.evaluadoresAsignadosIds) ? proy.evaluadoresAsignadosIds.map((x) => normalizarId(x)) : [];
    setEditarProyecto({
      id: proy._id || proy.id,
      nombre: proy.nombre || "",
      descripcion: proy.descripcion || "",
      fechaEntrega: fechaInput || "",
      formato: proy.formato || "PDF",
      requisitos: proy.requisitos || "",
      fichaIds: fichasSel,
      instructores: nombresInstr,
      estudiantesIds: [],
      evaluadoresAsignadosIds: evalsSel,
      estado: proy.estado || "BORRADOR",
    });
    setEditarOriginalInstructorNames(nombresInstr);
    setEditarOriginalInstructorIds(Array.isArray(proy.instructoresIds) ? proy.instructoresIds.map((x) => normalizarId(x)) : []);
    setEditarOriginalEstado(proy.estado || "BORRADOR");
    setMostrarEditar(true);
  };

  const onEditarInput = (e) => {
    const { name, value } = e.target;
    setEditarProyecto((prev) => ({ ...prev, [name]: value }));
  };

  const onEditarFichaChange = (e) => {
    const seleccionadas = Array.from(e.target.selectedOptions, (opt) => opt.value);
    setEditarProyecto((prev) => ({ ...prev, fichaIds: seleccionadas }));
  };

  

  const submitEditarProyecto = async (e) => {
    e.preventDefault();
    setError("");
    setGuardandoEditar(true);
    const id = editarProyecto.id;
    const nombre = (editarProyecto.nombre || "").trim();
    const descripcion = (editarProyecto.descripcion || "").trim();
    const requisitos = (editarProyecto.requisitos || "").trim();
    if (!nombre || nombre.length < 3) {
      setError("El nombre debe tener al menos 3 caracteres");
      setGuardandoEditar(false);
      return;
    }
    if (!descripcion || descripcion.length < 10) {
      setError("La descripción debe tener al menos 10 caracteres");
      setGuardandoEditar(false);
      return;
    }
    if (requisitos && requisitos.length < 10) {
      setError("Los requisitos deben tener al menos 10 caracteres (o déjalo vacío)");
      setGuardandoEditar(false);
      return;
    }

    // Primero cambiamos el estado si fue modificado
    if (editarProyecto.estado && editarProyecto.estado !== editarOriginalEstado) {
      try {
        await cambiarEstadoProyecto(id, { estado: editarProyecto.estado });
      } catch (err) {
        const msg = err?.response?.data?.message || "Error cambiando estado del proyecto";
        setError(Array.isArray(msg) ? msg.join(", ") : msg);
        setGuardandoEditar(false);
        return;
      }
    }

    // Solo permitimos actualizar campos si el estado final es BORRADOR
    const estadoFinal = editarProyecto.estado || editarOriginalEstado;
    if (estadoFinal === "BORRADOR") {
      try {
        const payload = {
          titulo: nombre,
          descripcion,
          requisitos: requisitos || undefined,
          fichasIds: (editarProyecto.fichaIds && editarProyecto.fichaIds.length > 0) ? editarProyecto.fichaIds : undefined,
          evaluadoresAsignadosIds: (editarProyecto.evaluadoresAsignadosIds && editarProyecto.evaluadoresAsignadosIds.length > 0) ? editarProyecto.evaluadoresAsignadosIds : undefined,
        };
        await actualizarProyecto(id, payload);
      } catch (err) {
        const msg = err?.response?.data?.message || "Error al editar proyecto";
        setError(Array.isArray(msg) ? msg.join(", ") : msg);
        setGuardandoEditar(false);
        return;
      }
    }

    try {
      const nuevos = Array.isArray(editarProyecto.instructores) ? editarProyecto.instructores : [];
      const anteriores = Array.isArray(editarOriginalInstructorNames) ? editarOriginalInstructorNames : [];
      const agregados = nuevos.filter((n) => !anteriores.includes(n));
      const removidos = anteriores.filter((n) => !nuevos.includes(n));
      for (const nombreFull of agregados) {
        const ev = evaluadores.find((e) => [e.nombre, e.apellidos].filter(Boolean).join(" ") === nombreFull);
        if (ev) {
          try { await asignarInstructorProyecto(id, ev._id || ev.id); } catch (e) { console.warn("Error asignando instructor", e); }
        }
      }
      for (const nombreFull of removidos) {
        const idx = anteriores.indexOf(nombreFull);
        const insId = editarOriginalInstructorIds[idx];
        if (insId) {
          try { await api.delete(`/proyectos/${id}/instructores/${insId}`); } catch (e) { console.warn("Error desasignando instructor", e); }
        } else {
          const ev = evaluadores.find((e) => [e.nombre, e.apellidos].filter(Boolean).join(" ") === nombreFull);
          if (ev) { try { await api.delete(`/proyectos/${id}/instructores/${ev._id || ev.id}`); } catch (e) { console.warn("Error desasignando instructor", e); } }
        }
      }
    } catch (e) {
      console.warn("Error sincronizando instructores", e);
    }

    setMostrarEditar(false);
    setGuardandoEditar(false);

    try {
      const proys = await listarProyectos();
      setProyectos(proys);
      const actualizado = proys.find((p) => (p._id || p.id) === id);
      const evaluadorId = actualizado?.evaluadorAsignadoId || "";
      if (Array.isArray(editarProyecto.estudiantesIds) && editarProyecto.estudiantesIds.length && evaluadorId) {
        for (const estId of editarProyecto.estudiantesIds) {
          try { await crearAsignacionEstudiante({ proyectoId: id, evaluadorId, estudianteId: estId }); } catch (e) { console.warn(e); }
        }
      }
    } catch (e) {
      console.warn("Error refrescando proyectos", e);
    }
  };

  return (
    <>
      
      <main className="admin-proyectos-container">
        <h2 className="admin-title">Gestión de Proyectos</h2>
        <p className="descripcion-proyectos">
          Registra un proyecto y asigna evaluadores.
        </p>

        <div className="crear-container">
          <button
            className="btn-crear"
            onClick={() => setMostrarFormulario(!mostrarFormulario)}
          >
            {mostrarFormulario ? "Cerrar" : "+ Nuevo Proyecto"}
          </button>
        </div>

        {mostrarFormulario && (
          <div className="formulario-proyecto">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Nuevo Proyecto</h3>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => {
                  setMostrarFormulario(false);
                  setNuevoProyecto({ nombre: "", descripcion: "", instructores: [], fechaEntrega: "", formato: "PDF", requisitos: "", fichaIds: [], estudiantesIds: [], evaluadoresAsignadosIds: [], evaluadorAsignadoId: "" });
                }}
                style={{ background: 'transparent', border: 0, fontSize: 20, cursor: 'pointer' }}
              >
                ×
              </button>
            </div>
            <form onSubmit={onCrearProyecto}>
              <input
                type="text"
                name="nombre"
                placeholder="Nombre del proyecto"
                value={nuevoProyecto.nombre}
                onChange={handleChange}
                required
              />

              <textarea
                name="descripcion"
                placeholder="Descripción"
                value={nuevoProyecto.descripcion}
                onChange={handleChange}
                required
              />

              <label>Asignar evaluadores (nombres):</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.5rem' }}>
                <IoSearch style={{ color: '#0a8046' }} />
                <input
                  type="text"
                  placeholder="Buscar evaluador por nombre o correo"
                  value={buscarEvaluadorCrear}
                  onChange={(e) => setBuscarEvaluadorCrear(e.target.value)}
                  style={{ flex: 1 }}
                />
              </div>
              <div className="select-dropdown">
                <button
                  type="button"
                  className="dropdown-toggle"
                  onClick={() => setDropdownInstrCrearOpen((o) => !o)}
                >
                  {nuevoProyecto.instructores && nuevoProyecto.instructores.length > 0
                    ? nuevoProyecto.instructores.join(", ")
                    : "Seleccionar evaluadores"}
                </button>
                {dropdownInstrCrearOpen && (
                  <div className="dropdown-menu">
                    {evaluadores
                      .filter((evalua) => {
                        const q = (buscarEvaluadorCrear || "").toLowerCase();
                        const nom = [evalua.nombre, evalua.apellidos].filter(Boolean).join(" ").toLowerCase();
                        const cor = (evalua.correo || "").toLowerCase();
                        return !q || nom.includes(q) || cor.includes(q);
                      })
                      .map((evalua) => {
                        const nombreFull = [evalua.nombre, evalua.apellidos].filter(Boolean).join(" ");
                        const checked = (nuevoProyecto.instructores || []).includes(nombreFull);
                        return (
                          <button
                            type="button"
                            key={evalua._id || evalua.id}
                            className={`dropdown-item${checked ? " selected" : ""}`}
                            onClick={() => toggleInstructorCrear(nombreFull)}
                          >
                            {nombreFull}
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>

              <label>Evaluador responsable:</label>
              <select
                name="evaluadorAsignadoId"
                value={nuevoProyecto.evaluadorAsignadoId}
                onChange={handleChange}
              >
                <option value="">— Seleccionar —</option>
                {evaluadores.map((ev) => (
                  <option key={ev._id || ev.id} value={ev._id || ev.id}>
                    {[ev.nombre, ev.apellidos].filter(Boolean).join(" ")}
                  </option>
                ))}
              </select>

              <label>Fecha máxima de entrega:</label>
              <input
                type="date"
                name="fechaEntrega"
                value={nuevoProyecto.fechaEntrega}
                onChange={handleChange}
              />

              <label>Formato permitido:</label>
              <select
                name="formato"
                value={nuevoProyecto.formato}
                onChange={handleChange}
                required
              >
                <option value="PDF">PDF</option>
                <option value="DOCX">DOCX</option>
                <option value="PPTX">PPTX</option>
              </select>

              <label>Parametros a tener en cuenta (requisitos):</label>
              <textarea
                name="requisitos"
                placeholder="Criterios, rubricas, lineamientos de evaluación..."
                value={nuevoProyecto.requisitos}
                onChange={handleChange}
              />

              <label>Aprendices (selección múltiple):</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.5rem' }}>
                <IoSearch style={{ color: '#0a8046' }} />
                <input
                  type="text"
                  placeholder="Buscar aprendiz por nombre o correo"
                  value={buscarAprendizCrear}
                  onChange={(e) => setBuscarAprendizCrear(e.target.value)}
                  style={{ flex: 1 }}
                />
              </div>
              <div className="select-dropdown">
                <button
                  type="button"
                  className="dropdown-toggle"
                  onClick={() => setDropdownAprendizCrearOpen((o) => !o)}
                >
                  {labelEstudiantes(nuevoProyecto.estudiantesIds)}
                </button>
                {dropdownAprendizCrearOpen && (
                  <div className="dropdown-menu">
                    <button
                      type="button"
                      className="dropdown-item"
                      onClick={() => {
                        setNuevoProyecto({ ...nuevoProyecto, estudiantesIds: [] });
                        setDropdownAprendizCrearOpen(false);
                      }}
                    >
                      — Sin aprendices —
                    </button>
                    {estudiantes
                      .filter((u) => {
                        const q = (buscarAprendizCrear || "").toLowerCase();
                        const nom = [u.nombre, u.apellidos].filter(Boolean).join(" ").toLowerCase();
                        const cor = (u.correo || "").toLowerCase();
                        return !q || nom.includes(q) || cor.includes(q);
                      })
                      .map((u) => {
                        const isSelected = (nuevoProyecto.estudiantesIds || []).includes(u._id || u.id);
                        return (
                          <button
                            type="button"
                            key={u._id || u.id}
                            className={`dropdown-item${isSelected ? " selected" : ""}`}
                            onClick={() => toggleAprendizCrear(u._id || u.id)}
                          >
                            {[u.nombre, u.apellidos].filter(Boolean).join(" ")}
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>

              <label>Fichas a evaluar (seleccion multiple):</label>
              <select
                name="fichaIds"
                multiple
                value={nuevoProyecto.fichaIds || []}
                onChange={onChangeFicha}
                size={Math.min(6, fichas.length || 6)}
              >
                {fichas.map((f) => (
                  <option key={f._id || f.id} value={f._id || f.id}>
                    {f.numero} - {f.nombre}
                  </option>
                ))}
              </select>

              <div className="modal-acciones">
                <button type="submit" className="btn-crear">
                  Guardar
                </button>
                <button
                  type="button"
                  className="btn-cancelar"
                  onClick={() => setMostrarFormulario(false)}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}

        {error && <div className="alerta-error">{error}</div>}
        {cargando ? (
          <p className="sin-proyectos">Cargando proyectos...</p>
        ) : (
          <div className="lista-proyectos">
            {proyectos.length === 0 ? (
              <p className="sin-proyectos">No hay proyectos creados aún.</p>
            ) : (
              proyectos.map((proy) => (
                <div className="proyecto-card" key={proy._id || proy.id}>
                  <h3>{proy.nombre}</h3>
                  <p>
                    <strong>Ficha:</strong>{" "}
                    {(() => {
                      const lista = proy.fichasIds || (proy.fichaId ? [proy.fichaId] : []);
                      if (!lista || lista.length === 0) return "Sin ficha";
                      return lista
                        .map((fid) => nombreFichaPorId[normalizarId(fid)] || normalizarId(fid))
                        .join(", ");
                    })()}
                  </p>
                  <p><strong>Estado:</strong> {proy.estado}</p>
                  <div style={{ marginTop: '0.4rem' }}>
                    <label>Asignar evaluador: </label>
                    <select defaultValue={proy.evaluadorAsignadoId || ''} onChange={(e)=> onAsignarEvaluador(proy._id || proy.id, e.target.value)}>
                      <option value="">— Seleccionar —</option>
                      {evaluadores.map((ev) => (
                        <option key={ev._id || ev.id} value={ev._id || ev.id}>
                          {ev.nombre} {ev.apellidos ? ev.apellidos : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: '0.6rem' }}>
                    <button
                      className="btn-crear"
                      onClick={() => abrirEditar(proy)}
                    >
                      Editar
                    </button>
                    <button
                      className="btn-eliminar"
                      onClick={() => onEliminarProyecto(proy._id || proy.id)}
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        <div className="volver-container">
          <button className="volver-btn" onClick={() => navigate("/admin")}>« Volver</button>
        </div>
      </main>

      {mostrarEditar && (
        <div className="modal">
          <div className="modal-content formulario-proyecto">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Editar Proyecto</h3>
              <button
                type="button"
                aria-label="Cerrar edición"
                onClick={() => {
                  setMostrarEditar(false);
                }}
                style={{ background: 'transparent', border: 0, fontSize: 20, cursor: 'pointer' }}
              >
                ×
              </button>
            </div>
            <form onSubmit={submitEditarProyecto}>
              <input
                type="text"
                name="nombre"
                placeholder="Nombre del proyecto"
                value={editarProyecto.nombre}
                onChange={onEditarInput}
                required
              />
              <textarea
                name="descripcion"
                placeholder="Descripción"
                value={editarProyecto.descripcion}
                onChange={onEditarInput}
                required
              />
              <label>Aprendices (selección múltiple)</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.5rem' }}>
                <IoSearch style={{ color: '#0a8046' }} />
                <input
                  type="text"
                  placeholder="Buscar aprendiz por nombre o correo"
                  value={buscarAprendizEditar}
                  onChange={(e) => setBuscarAprendizEditar(e.target.value)}
                  style={{ flex: 1 }}
                />
              </div>
              <div className="select-dropdown">
                <button
                  type="button"
                  className="dropdown-toggle"
                  onClick={() => setDropdownAprendizEditarOpen((o) => !o)}
                >
                  {labelEstudiantes(editarProyecto.estudiantesIds)}
                </button>
                {dropdownAprendizEditarOpen && (
                  <div className="dropdown-menu">
                    <button
                      type="button"
                      className="dropdown-item"
                      onClick={() => {
                        setEditarProyecto((prev) => ({ ...prev, estudiantesIds: [] }));
                        setDropdownAprendizEditarOpen(false);
                      }}
                    >
                      — Sin aprendices —
                    </button>
                    {estudiantes
                      .filter((u) => {
                        const q = (buscarAprendizEditar || "").toLowerCase();
                        const nom = [u.nombre, u.apellidos].filter(Boolean).join(" ").toLowerCase();
                        const cor = (u.correo || "").toLowerCase();
                        return !q || nom.includes(q) || cor.includes(q);
                      })
                      .map((u) => {
                        const isSelected = (editarProyecto.estudiantesIds || []).includes(u._id || u.id);
                        return (
                          <button
                            type="button"
                            key={u._id || u.id}
                            className={`dropdown-item${isSelected ? " selected" : ""}`}
                            onClick={() => toggleAprendizEditar(u._id || u.id)}
                          >
                            {[u.nombre, u.apellidos].filter(Boolean).join(" ")}
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>
              <label>Asignar evaluadores (nombres):</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.5rem' }}>
                <IoSearch style={{ color: '#0a8046' }} />
                <input
                  type="text"
                  placeholder="Buscar evaluador por nombre o correo"
                  value={buscarEvaluadorEditar}
                  onChange={(e) => setBuscarEvaluadorEditar(e.target.value)}
                  style={{ flex: 1 }}
                />
              </div>
              <div className="select-dropdown">
                <button
                  type="button"
                  className="dropdown-toggle"
                  onClick={() => setDropdownInstrEditarOpen((o) => !o)}
                >
                  {editarProyecto.instructores && editarProyecto.instructores.length > 0
                    ? editarProyecto.instructores.join(", ")
                    : "Seleccionar evaluadores"}
                </button>
                {dropdownInstrEditarOpen && (
                  <div className="dropdown-menu">
                    {evaluadores
                      .filter((evalua) => {
                        const q = (buscarEvaluadorEditar || "").toLowerCase();
                        const nom = [evalua.nombre, evalua.apellidos].filter(Boolean).join(" ").toLowerCase();
                        const cor = (evalua.correo || "").toLowerCase();
                        return !q || nom.includes(q) || cor.includes(q);
                      })
                      .map((evalua) => {
                        const nombreFull = [evalua.nombre, evalua.apellidos].filter(Boolean).join(" ");
                        const checked = (editarProyecto.instructores || []).includes(nombreFull);
                        return (
                          <button
                            type="button"
                            key={evalua._id || evalua.id}
                            className={`dropdown-item${checked ? " selected" : ""}`}
                            onClick={() => toggleInstructorEditar(nombreFull)}
                          >
                            {nombreFull}
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>
              <label>Fecha máxima de entrega:</label>
              <input
                type="date"
                name="fechaEntrega"
                value={editarProyecto.fechaEntrega}
                onChange={onEditarInput}
              />
              <label>Formato permitido:</label>
              <select
                name="formato"
                value={editarProyecto.formato}
                onChange={onEditarInput}
                required
              >
                <option value="PDF">PDF</option>
                <option value="DOCX">DOCX</option>
                <option value="PPTX">PPTX</option>
              </select>
              <label>Parametros a tener en cuenta (requisitos):</label>
              <textarea
                name="requisitos"
                placeholder="Criterios, rubricas, lineamientos de evaluación..."
                value={editarProyecto.requisitos}
                onChange={onEditarInput}
              />
              <label>Fichas a evaluar (seleccion multiple):</label>
              <select
                name="fichaIds"
                multiple
                value={editarProyecto.fichaIds || []}
                onChange={onEditarFichaChange}
                size={Math.min(6, fichas.length || 6)}
              >
                {fichas.map((f) => (
                  <option key={f._id || f.id} value={f._id || f.id}>
                    {f.numero} - {f.nombre}
                  </option>
                ))}
              </select>
              <label>Estado</label>
              <select
                name="estado"
                value={editarProyecto.estado || "BORRADOR"}
                onChange={onEditarInput}
              >
                <option value="BORRADOR">BORRADOR</option>
                <option value="ACTIVO">ACTIVO</option>
                <option value="COMPLETADO">COMPLETADO</option>
                <option value="INACTIVO">INACTIVO</option>
              </select>
              <div className="modal-acciones">
                <button type="submit" className="btn-crear" disabled={guardandoEditar}>{guardandoEditar ? "Guardando..." : "Guardar"}</button>
                <button type="button" className="btn-cancelar" onClick={() => setMostrarEditar(false)}>Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </>
  );
}

export default AdminProyectos;
