import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useNavigate } from 'react-router-dom'

export default function Dashboard() {
    const [surveys, setSurveys] = useState([])
    const [loading, setLoading] = useState(true)
    const navigate = useNavigate()

    async function fetchSurveys() {
        try {
            const data = await api.listSurveys()
            setSurveys(data || [])
        } catch (e) {
            if (e.message === 'No autenticado') { api.logout(); navigate('/login') }
        }
        setLoading(false)
    }

    useEffect(() => { fetchSurveys() }, [])

    function handleLogout() {
        api.logout()
        navigate('/login')
    }

    return (
        <div className="page">
            <div className="topbar">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '30px', height: '30px', background: 'var(--primary)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <span style={{ color: '#fff', fontSize: '15px' }}>✓</span>
                    </div>
                    <span style={{ fontSize: '15px', fontWeight: '500' }}>Encuestas</span>
                </div>
                <button onClick={handleLogout} style={{ background: 'transparent', border: '0.5px solid var(--border)', borderRadius: '8px', padding: '7px 16px', fontSize: '13px', color: 'var(--text-muted)', cursor: 'pointer' }}>
                    Salir
                </button>
            </div>

            <div className="container container-lg">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
                    <div style={{ fontSize: '18px', fontWeight: '500' }}>Mis encuestas</div>
                    <button onClick={() => navigate('/admin/nueva')} style={{ background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: '9px', padding: '9px 20px', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}>
                        + Nueva encuesta
                    </button>
                </div>

                {loading && <div style={{ textAlign: 'center', padding: '60px 0', fontSize: '14px', color: 'var(--text-muted)' }}>Cargando...</div>}

                {!loading && surveys.length === 0 && (
                    <div style={{ background: '#fff', border: '1.5px dashed var(--border)', borderRadius: '14px', padding: '60px 24px', textAlign: 'center' }}>
                        <div style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '16px' }}>No tenés encuestas todavía</div>
                        <button onClick={() => navigate('/admin/nueva')} style={{ background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: '9px', padding: '9px 20px', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}>
                            Crear primera encuesta
                        </button>
                    </div>
                )}

                <div className="survey-grid">
                    {surveys.map(survey => (
                        <div key={survey.id} style={{ background: '#fff', border: '0.5px solid var(--border)', borderRadius: '12px', padding: '16px 18px', display: 'flex', flexDirection: 'column', minHeight: '160px' }}>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontSize: '14px', fontWeight: '500', marginBottom: '6px' }}>{survey.title}</div>
                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '10px', lineHeight: '1.5', minHeight: '36px' }}>
                                    {survey.description || ''}
                                </div>
                                <span style={{ fontSize: '11px', padding: '3px 9px', borderRadius: '99px', background: survey.is_active ? 'var(--success-bg)' : '#F0EDED', color: survey.is_active ? 'var(--success)' : 'var(--text-muted-2)', display: 'inline-block', marginBottom: '14px' }}>
                                    {survey.is_active ? '● Activa' : '○ Inactiva'}
                                </span>
                            </div>
                            <div className="btn-row">
                                <button onClick={() => navigate(`/admin/encuesta/${survey.id}`)} style={{ background: 'var(--bg)', border: '0.5px solid var(--border)', borderRadius: '8px', padding: '8px', fontSize: '12px', cursor: 'pointer' }}>
                                    Editor
                                </button>
                                <button onClick={() => navigate(`/admin/invitaciones/${survey.id}`)} style={{ background: 'var(--bg)', border: '0.5px solid var(--border)', borderRadius: '8px', padding: '8px', fontSize: '12px', cursor: 'pointer' }}>
                                    Invitaciones
                                </button>
                                <button onClick={() => navigate(`/admin/metricas/${survey.id}`)} style={{ background: 'var(--primary-bg)', border: 'none', borderRadius: '8px', padding: '8px', fontSize: '12px', color: 'var(--primary)', fontWeight: '500', cursor: 'pointer' }}>
                                    Métricas
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="footer">© {new Date().getFullYear()} — Todos los derechos reservados</div>
        </div>
    )
}
