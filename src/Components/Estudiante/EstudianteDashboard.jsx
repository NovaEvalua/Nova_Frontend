import Navbar from "../Navbar";
import Footer from "../Footer";
import "../../assets/Styles/Estudiante.css";
import { FaBook, FaCheckCircle, FaChartLine, FaCertificate } from "react-icons/fa";
import { useNavigate } from "react-router-dom";

function EstudianteDashboard() {
  const navigate = useNavigate();

  return (
    <>
      <Navbar />
      <main className="estudiante-main">
        <h2>Bienvenido, Estudiante</h2>
        <p>Estas son tus opciones disponibles:</p>

        <div className="estudiante-cards">
          <div className="estudiante-card">
            <FaBook className="estudiante-icon" />
            <h3>Mis Proyectos</h3>
            <p>Consulta y gestiona tus proyectos académicos.</p>
            <button onClick={() => navigate("/estudiante/proyectos")}>Ingresar</button>
          </div>

          <div className="estudiante-card">
            <FaCheckCircle className="estudiante-icon" />
            <h3>Ranking de grupos</h3>
            <p>Consulta el top 3 y la posición de tu grupo según las calificaciones.</p>
            <button onClick={() => navigate("/estudiante/evaluaciones")}>Ver ranking</button>
          </div>

          <div className="estudiante-card">
            <FaChartLine className="estudiante-icon" />
            <h3>Notas</h3>
            <p>Consulta tus calificaciones acumuladas.</p>
            <button onClick={() => navigate("/estudiante/notas")}>Ingresar</button>
          </div>

          <div className="estudiante-card">
            <FaCertificate className="estudiante-icon" />
            <h3>Certificados</h3>
            <p>Descarga el certificado una vez tu proyecto esté calificado.</p>
            <button onClick={() => navigate("/estudiante/certificado")}>Ver certificados</button>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

export default EstudianteDashboard;
