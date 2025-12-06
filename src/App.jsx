import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

// Páginas principales
import Home from "./Components/Home";
import Login from "./Components/Login";
import RecuperarContrasena from "./Components/RecuperarContrasena";
import ResetPassword from "./Components/ResetPassword";

// Dashboards
import EvaluadorDashboard from "./Components/Evaluador/EvaluadorDashboard";
import EstudianteDashboard from "./Components/Estudiante/EstudianteDashboard";
import AdminDashboard from "./Components/Administrador/AdminDashboard";

// Evaluador
import EvaluadorProyectos from "./Components/Evaluador/EvaluadorProyectos";
import EvaluadorCalificar from "./Components/Evaluador/EvaluadorCalificar";
import EvaluadorHistorial from "./Components/Evaluador/EvaluadorHistorial";
import EvaluadorCertificado from "./Components/Evaluador/EvaluadorCertificado";

// Estudiante
import EstudianteProyectos from "./Components/Estudiante/EstudianteProyectos";
import EstudianteEvaluaciones from "./Components/Estudiante/EstudianteEvaluaciones";
import EstudianteNotas from "./Components/Estudiante/EstudianteNotas";
import EstudianteCertificado from "./Components/Estudiante/EstudianteCertificado";

// Admin
import AdminUsuarios from "./Components/Administrador/AdminUsuarios";
import AdminReportes from "./Components/Administrador/AdminReportes";
import AdminRoles from "./Components/Administrador/AdminRoles";
import AdminProyectos from "./Components/Administrador/AdminProyectos";
import AdminFichas from "./Components/Administrador/AdminFichas";
import CargaMasivaUsuarios from "./Components/Administrador/CargaMasivaUsuarios";

import "./App.css";
import ProtectedRoute from "./Components/ProtectedRoute";

function App() {
  return (
    <Router>
      <div className="app-container">
        <Routes>
          {/* Inicio y Login */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/recuperar-contrasena" element={<RecuperarContrasena />} />
          <Route path="/restablecer-contrasena" element={<ResetPassword />} />

          {/* Dashboards (protegidos) */}
          <Route path="/evaluador" element={<ProtectedRoute roles={["evaluador","administrador"]}><EvaluadorDashboard /></ProtectedRoute>} />
          <Route path="/estudiante" element={<ProtectedRoute roles={["estudiante","administrador"]}><EstudianteDashboard /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute roles={["administrador"]}><AdminDashboard /></ProtectedRoute>} />

          {/* Rutas Evaluador (protegidas) */}
          <Route path="/evaluador/proyectos" element={<ProtectedRoute roles={["evaluador","administrador"]}><EvaluadorProyectos /></ProtectedRoute>} />
          <Route path="/evaluador/calificar" element={<ProtectedRoute roles={["evaluador","administrador"]}><EvaluadorCalificar /></ProtectedRoute>} />
          <Route path="/evaluador/historial" element={<ProtectedRoute roles={["evaluador","administrador"]}><EvaluadorHistorial /></ProtectedRoute>} />
          <Route path="/evaluador/certificado" element={<ProtectedRoute roles={["evaluador","administrador"]}><EvaluadorCertificado /></ProtectedRoute>} />

          {/* Rutas Estudiante (protegidas) */}
          <Route path="/estudiante/proyectos" element={<ProtectedRoute roles={["estudiante","administrador"]}><EstudianteProyectos /></ProtectedRoute>} />
          <Route path="/estudiante/evaluaciones" element={<ProtectedRoute roles={["estudiante","administrador"]}><EstudianteEvaluaciones /></ProtectedRoute>} />
          <Route path="/estudiante/notas" element={<ProtectedRoute roles={["estudiante","administrador"]}><EstudianteNotas /></ProtectedRoute>} />
          <Route path="/estudiante/certificado" element={<ProtectedRoute roles={["estudiante","administrador"]}><EstudianteCertificado /></ProtectedRoute>} />

          {/* Rutas Admin (protegidas) */}
          <Route path="/admin/proyectos" element={<ProtectedRoute roles={["administrador"]}><AdminProyectos /></ProtectedRoute>} />
          <Route path="/admin/usuarios" element={<ProtectedRoute roles={["administrador"]}><AdminUsuarios /></ProtectedRoute>} />
          <Route path="/admin/reportes" element={<ProtectedRoute roles={["administrador"]}><AdminReportes /></ProtectedRoute>} />
          <Route path="/admin/roles" element={<ProtectedRoute roles={["administrador"]}><AdminRoles /></ProtectedRoute>} />
          <Route path="/admin/fichas" element={<ProtectedRoute roles={["administrador"]}><AdminFichas /></ProtectedRoute>} />
          <Route path="/admin/carga-masiva" element={<ProtectedRoute roles={["administrador"]}><CargaMasivaUsuarios /></ProtectedRoute>} />
          
        </Routes>
      </div>
    </Router>
  );
}

export default App;
