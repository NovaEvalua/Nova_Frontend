import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../../assets/Styles/AdminFichas.css";
import { useAuth } from "../../context/useAuth";
import { listarFichas, crearFicha, actualizarFicha, eliminarFicha as apiEliminarFicha } from "../../services/fichas";
import Footer from "../Footer";

function AdminFichas() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [fichas, setFichas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [filtros, setFiltros] = useState({ busqueda: "", nivel: "", modalidad: "", activa: "" });
  const [page, setPage] = useState(1);
  const perPage = 8;
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [nuevaFicha, setNuevaFicha] = useState({
    numero: "",
    nombre: "",
    programa: "",
    nivel: "tecnico",
    modalidad: "presencial",
    duracionMeses: 1,
    fechaInicio: "",
    fechaFin: "",
    capacidadMaxima: 30,
    activa: true,
  });

  const cargarFichas = async () => {
    try {
      setCargando(true);
      const params = {};
      if (filtros.busqueda) params.busqueda = filtros.busqueda;
      if (filtros.nivel) params.nivel = filtros.nivel;
      if (filtros.modalidad) params.modalidad = filtros.modalidad;
      if (filtros.activa) params.activa = filtros.activa === 'true';
      const data = await listarFichas(params);
      setFichas(data);
      setPage(1);
    } catch (err) {
      const msg = err?.response?.data?.message || "Error cargando fichas";
      setError(Array.isArray(msg) ? msg.join(", ") : msg);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarFichas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setNuevaFicha((prev) => ({ ...prev, [name]: name === 'duracionMeses' ? Number(value) : value }));
  };

  const visibleFichas = useMemo(() => {
    const start = (page - 1) * perPage;
    return fichas.slice(start, start + perPage);
  }, [fichas, page]);
  const totalPages = Math.max(1, Math.ceil(fichas.length / perPage));

  const onCrearFicha = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (!user?.id) {
        setError("No se encontró el usuario coordinador");
        return;
      }
      // No enviar 'activa' en el POST; se puede actualizar luego
      const { activa: _ACTIVA, ...rest } = nuevaFicha;
      const payload = {
        ...rest,
        coordinadorId: user.id,
      };
      const creada = await crearFicha(payload);
      setFichas((prev) => [creada, ...prev]);
      setMostrarFormulario(false);
      setNuevaFicha({ numero: "", nombre: "", programa: "", nivel: "tecnico", modalidad: "presencial", duracionMeses: 1, fechaInicio: "", fechaFin: "", capacidadMaxima: 30, activa: true });
    } catch (err) {
      const msg = err?.response?.data?.message || "Error al crear ficha";
      setError(Array.isArray(msg) ? msg.join(", ") : msg);
    }
  };

  const onCambiarEstado = async (ficha, nuevaOpcion) => {
    try {
      const activa = nuevaOpcion === 'Activa';
      const id = ficha._id || ficha.id;
      const actualizada = await actualizarFicha(id, { activa });
      setFichas((prev) => prev.map((f) => ((f._id||f.id) === id ? actualizada : f)));
    } catch {
      alert("Error actualizando estado de la ficha");
    }
  };

  const onEliminar = async (ficha) => {
    if (!confirm("¿Eliminar esta ficha?")) return;
    try {
      const id = ficha._id || ficha.id;
      await apiEliminarFicha(id);
      setFichas((prev) => prev.filter((f) => (f._id||f.id) !== id));
    } catch {
      alert("Error al eliminar la ficha");
    }
  };

  return (
    <>
    <div className="admin-fichas-container">
      <div className="volver-container">
        <button className="volver-btn" onClick={() => navigate("/admin")}>« Volver</button>
      </div>
      <h2 className="admin-title">Gestión de Fichas</h2>
      <p className="descripcion-fichas">Crea, actualiza y gestiona el estado de las fichas.</p>

      <div className="crear-container">
        <button className="btn-crear" onClick={() => setMostrarFormulario((v) => !v)}>
          {mostrarFormulario ? "Cerrar" : "+ Nueva Ficha"}
        </button>
      </div>

      {/* Filtros */}
      <div className="filtros" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr auto auto', gap: '0.5rem', alignItems: 'end', marginBottom: '1rem' }}>
        <div>
          <label>Búsqueda</label>
          <input type="text" placeholder="Número, nombre o programa" value={filtros.busqueda} onChange={(e)=> setFiltros((f)=> ({...f, busqueda: e.target.value}))} />
        </div>
        <div>
          <label>Nivel</label>
          <select value={filtros.nivel} onChange={(e)=> setFiltros((f)=> ({...f, nivel: e.target.value}))}>
            <option value="">Todos</option>
            <option value="tecnico">Técnico</option>
            <option value="tecnologo">Tecnólogo</option>
            <option value="especializacion">Especialización</option>
          </select>
        </div>
        <div>
          <label>Modalidad</label>
          <select value={filtros.modalidad} onChange={(e)=> setFiltros((f)=> ({...f, modalidad: e.target.value}))}>
            <option value="">Todas</option>
            <option value="presencial">Presencial</option>
            <option value="virtual">Virtual</option>
            <option value="mixta">Mixta</option>
          </select>
        </div>
        <div>
          <label>Estado</label>
          <select value={filtros.activa} onChange={(e)=> setFiltros((f)=> ({...f, activa: e.target.value}))}>
            <option value="">Todas</option>
            <option value="true">Activa</option>
            <option value="false">Inactiva</option>
          </select>
        </div>
        <button className="btn-crear" onClick={cargarFichas}>Aplicar filtros</button>
        <button className="btn-cancelar" type="button" onClick={()=> { setFiltros({ busqueda: "", nivel: "", modalidad: "", activa: "" }); cargarFichas(); }}>Limpiar</button>
      </div>

      {error && <div className="alerta-error">{error}</div>}

      {mostrarFormulario && (
        <div className="formulario-ficha">
          <form onSubmit={onCrearFicha}>
            <input type="text" name="numero" placeholder="Número (único)" value={nuevaFicha.numero} onChange={handleChange} required />
            <input type="text" name="nombre" placeholder="Nombre de la ficha" value={nuevaFicha.nombre} onChange={handleChange} required />
            <input type="text" name="programa" placeholder="Programa" value={nuevaFicha.programa} onChange={handleChange} required />

            <select name="nivel" value={nuevaFicha.nivel} onChange={handleChange}>
              <option value="tecnico">Técnico</option>
              <option value="tecnologo">Tecnólogo</option>
              <option value="especializacion">Especialización</option>
            </select>

            <select name="modalidad" value={nuevaFicha.modalidad} onChange={handleChange}>
              <option value="presencial">Presencial</option>
              <option value="virtual">Virtual</option>
              <option value="mixta">Mixta</option>
            </select>

            <input type="number" min="1" max="60" name="duracionMeses" placeholder="Duración (meses)" value={nuevaFicha.duracionMeses} onChange={handleChange} required />

            <label>Fecha inicio</label>
            <input type="date" name="fechaInicio" value={nuevaFicha.fechaInicio} onChange={handleChange} required />
            <label>Fecha fin</label>
            <input type="date" name="fechaFin" value={nuevaFicha.fechaFin} onChange={handleChange} required />

            <select name="activa" value={nuevaFicha.activa ? 'Activa' : 'Inactiva'} onChange={(e)=> setNuevaFicha((prev)=> ({...prev, activa: e.target.value === 'Activa'}))}>
              <option>Activa</option>
              <option>Inactiva</option>
            </select>

            <div className="modal-acciones">
              <button type="submit" className="btn-crear">Guardar</button>
              <button type="button" className="btn-cancelar" onClick={() => setMostrarFormulario(false)}>Cancelar</button>
            </div>
          </form>
        </div>
      )}

      {cargando ? (
        <div className="cargando">Cargando fichas...</div>
      ) : (
        <>
        <div className="lista-fichas">
          {visibleFichas.map((f) => (
            <div className="ficha-card" key={f._id || f.id}>
              <h4>Ficha {f.numero}</h4>
              <p><strong>Nombre:</strong> {f.nombre}</p>
              <p><strong>Programa:</strong> {f.programa}</p>
              <p><strong>Nivel:</strong> {f.nivel}</p>
              <p><strong>Modalidad:</strong> {f.modalidad}</p>
              <div className="estado-container">
                <label>Estado: </label>
                <select value={f.activa ? 'Activa' : 'Inactiva'} onChange={(e) => onCambiarEstado(f, e.target.value)}>
                  <option>Activa</option>
                  <option>Inactiva</option>
                </select>
              </div>
              <div style={{ marginTop: "0.8rem" }}>
                <button className="btn-eliminar" onClick={() => onEliminar(f)}>Eliminar</button>
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', marginTop: '1rem' }}>
          <button className="btn-cancelar" disabled={page<=1} onClick={()=> setPage((p)=> Math.max(1, p-1))}>Anterior</button>
          <span>Página {page} de {totalPages}</span>
          <button className="btn-crear" disabled={page>=totalPages} onClick={()=> setPage((p)=> Math.min(totalPages, p+1))}>Siguiente</button>
        </div>
        </>
      )}

      
    </div>
    <Footer />
    </>
  );
}

export default AdminFichas;
