import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../Navbar";
import Footer from "../Footer";
import "../../assets/Styles/EstudianteRanking.css";
import { FaTrophy, FaMedal, FaListOl } from "react-icons/fa";
import { obtenerMisAsignacionesEstudiante } from "../../services/asignaciones";
import { obtenerRankingProyecto } from "../../services/proyectos";
import { useAuth } from "../../context/useAuth";

function EstudianteEvaluaciones() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [proyectos, setProyectos] = useState([]);
  const [proyectoId, setProyectoId] = useState("");
  const [ranking, setRanking] = useState({ top: [], todos: [] });
  const [miGrupo, setMiGrupo] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [cargandoRanking, setCargandoRanking] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      if (!user?.id) {
        setCargando(false);
        return;
      }
      try {
        const asignaciones = await obtenerMisAsignacionesEstudiante();
        const lista = Array.isArray(asignaciones) ? asignaciones : [];
        const mapa = new Map();
        lista.forEach((a) => {
          const p = a.proyecto || {};
          const pid = p._id || p.id;
          if (!pid) return;
          if (!mapa.has(pid)) {
            mapa.set(pid, {
              id: pid,
              nombre: p.nombre || p.titulo || "Proyecto sin nombre",
            });
          }
        });
        const proyectosLista = Array.from(mapa.values());
        setProyectos(proyectosLista);
        if (proyectosLista.length > 0) {
          setProyectoId(proyectosLista[0].id);
        }
      } catch (err) {
        const msg = err?.response?.data?.message || "Error cargando proyectos";
        setError(Array.isArray(msg) ? msg.join(", ") : msg);
      } finally {
        setCargando(false);
      }
    })();
  }, [user?.id]);

  useEffect(() => {
    if (!proyectoId) return;
    (async () => {
      try {
        setCargandoRanking(true);
        const data = await obtenerRankingProyecto(proyectoId);
        const todos = Array.isArray(data?.todos) ? data.todos : [];
        setRanking({
          top: Array.isArray(data?.top) ? data.top : [],
          todos,
        });
        const encontrado =
          todos.find((g) =>
            (g.integrantes || []).some((est) => {
              const id =
                typeof est === "string"
                  ? est
                  : est?._id || est?.id || est;
              return user?.id && String(id) === String(user.id);
            }),
          ) || null;
        setMiGrupo(encontrado);
      } catch (err) {
        const msg =
          err?.response?.data?.message ||
          "Error cargando ranking de grupos";
        setError(Array.isArray(msg) ? msg.join(", ") : msg);
        setRanking({ top: [], todos: [] });
        setMiGrupo(null);
      } finally {
        setCargandoRanking(false);
      }
    })();
  }, [proyectoId, user?.id]);

  const renderIntegrantes = (integrantes = []) =>
    integrantes
      .map((est) => {
        if (typeof est === "string") return est;
        const nombre = [est.nombre, est.apellidos]
          .filter(Boolean)
          .join(" ")
          .trim();
        return nombre || est.correo || est._id || "";
      })
      .filter(Boolean)
      .join(", ");

  const formatoNota = (nota) =>
    nota == null ? "Pendiente" : `${(Number(nota) * 100).toFixed(2)}%`;

  return (
    <>
      <Navbar />
      <main className="ranking-main">
        <header className="ranking-header">
          <div className="ranking-title">
            <FaTrophy className="ranking-icon" />
            <div>
              <h2>Ranking de grupos</h2>
              <p>
                Consulta los mejores grupos y la posición de tu equipo según las
                calificaciones de los evaluadores.
              </p>
            </div>
          </div>
          <div className="ranking-selector">
            <label htmlFor="proyecto">Proyecto</label>
            <select
              id="proyecto"
              value={proyectoId}
              onChange={(e) => setProyectoId(e.target.value)}
              disabled={cargando}
            >
              {proyectos.length === 0 && <option value="">Sin proyectos</option>}
              {proyectos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </div>
        </header>

        {error && <div className="alerta-error">{error}</div>}

        {cargando || cargandoRanking ? (
          <div className="cargando">Cargando ranking...</div>
        ) : (
          <>
            <section className="ranking-top">
              <div className="section-header">
                <FaMedal />
              <h3>Top 3 grupos</h3>
              </div>
              {ranking.top.length === 0 ? (
                <p className="placeholder">
                  No hay calificaciones suficientes para mostrar el ranking.
                </p>
              ) : (
                <div className="cards-grid">
                  {ranking.top.map((g, idx) => (
                    <div className="card" key={g.grupoId || idx}>
                      <span className="badge">#{g.posicion ?? idx + 1}</span>
                      <h4>{g.nombre}</h4>
                      <p>
                        <strong>Nota:</strong> {formatoNota(g.notaFinal)}
                      </p>
                      <p>
                        <strong>Ficha:</strong>{" "}
                        {g.ficha?.numero ? `${g.ficha.numero} - ${g.ficha.nombre || ""}` : "Sin ficha"}
                      </p>
                      <p>
                        <strong>Integrantes:</strong> {renderIntegrantes(g.integrantes)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="ranking-migrupo">
              <div className="section-header">
                <FaListOl />
              <h3>Tu grupo</h3>
              </div>
              {!miGrupo ? (
                <p className="placeholder">
                  Aún no estás asociado a un grupo en este proyecto o no hay
                  calificaciones disponibles.
                </p>
              ) : (
                <div className="card destacado">
                  <div className="card-row">
                    <div>
                      <p className="muted">Posición</p>
                      <h2>{miGrupo.posicion ?? "Pendiente"}</h2>
                    </div>
                    <div>
                      <p className="muted">Nota final</p>
                      <h2>{formatoNota(miGrupo.notaFinal)}</h2>
                    </div>
                  </div>
                  <p>
                    <strong>Grupo:</strong> {miGrupo.nombre}
                  </p>
                  <p>
                    <strong>Ficha:</strong>{" "}
                    {miGrupo.ficha?.numero
                      ? `${miGrupo.ficha.numero} - ${miGrupo.ficha.nombre || ""}`
                      : "Sin ficha"}
                  </p>
                  <p>
                    <strong>Integrantes:</strong> {renderIntegrantes(miGrupo.integrantes)}
                  </p>
                  <div className="observaciones">
                    <strong>Observaciones de evaluadores:</strong>
                    {miGrupo.observaciones && miGrupo.observaciones.length > 0 ? (
                      <ul>
                        {miGrupo.observaciones.map((o, idx) => (
                          <li key={idx}>
                            {o.evaluadorId ? `Eval ${idx + 1}` : `Eval ${idx + 1}`}
                            {": "}
                            {o.comentario}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="muted">Sin comentarios aún.</span>
                    )}
                  </div>
                </div>
              )}
            </section>

            <section className="ranking-tabla">
              <div className="section-header">
                <FaListOl />
                <h3>Ranking completo</h3>
              </div>
              {ranking.todos.length === 0 ? (
                <p className="placeholder">
                  Todavía no hay calificaciones registradas para este proyecto.
                </p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Posición</th>
                      <th>Grupo</th>
                      <th>Nota</th>
                      <th>Ficha</th>
                      <th>Integrantes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ranking.todos.map((g, idx) => (
                      <tr key={g.grupoId || idx}>
                        <td>{g.posicion ?? "Pendiente"}</td>
                        <td>{g.nombre}</td>
                        <td>{formatoNota(g.notaFinal)}</td>
                        <td>
                          {g.ficha?.numero
                            ? `${g.ficha.numero} - ${g.ficha.nombre || ""}`
                            : "Sin ficha"}
                        </td>
                        <td>{renderIntegrantes(g.integrantes)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </>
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

export default EstudianteEvaluaciones;
