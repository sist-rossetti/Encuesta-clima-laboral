import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { api } from './lib/api'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import SurveyEditor from './pages/SurveyEditor'
import Metrics from './pages/Metrics'
import SurveyForm from './pages/SurveyForm'
import Invitations from './pages/Invitations'

function RequireAuth({ children }) {
  if (!api.isLoggedIn()) return <Navigate to="/login" replace />
  return children
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
        <Route path="/admin/nueva" element={<RequireAuth><SurveyEditor /></RequireAuth>} />
        <Route path="/admin/encuesta/:id" element={<RequireAuth><SurveyEditor /></RequireAuth>} />
        <Route path="/admin/metricas/:id" element={<RequireAuth><Metrics /></RequireAuth>} />
        <Route path="/admin/invitaciones/:id" element={<RequireAuth><Invitations /></RequireAuth>} />
        <Route path="/encuesta/:id" element={<SurveyForm />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
