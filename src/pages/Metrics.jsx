import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useNavigate, useParams } from 'react-router-dom'

export default function Metrics() {
    const { id } = useParams()
    const navigate = useNavigate()

    const [data, setData] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => { fetchAll() }, [id])

    async function fetchAll() {
        const m = await api.getMetrics(id)
        setData(m)
        setLoading(false)
    }

    function getAnswersForField(fieldId) {
        return (data.responses || []).flatMap(r => r.answers.filter(a => a.field_id === fieldId))
    }

    function getOptionCounts(fieldId, options) {
        const fieldAnswers = getAnswersForField(fieldId)
        return options.map(opt => ({
            label: opt,
            count: fieldAnswers.filter(a => a.value === opt).length,
            pct: fieldAnswers.length > 0 ? Math.round((fieldAnswers.filter(a => a.value === opt).length / fieldAnswers.length) * 100) : 0
        }))
    }

    if (loading || !data) return (
        <div className="page" style={{ alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ fontSize: '14px', color: 'var(--text-muted)' }}>Cargando métricas...</div>
        </div>
    )

    const { survey, fields, responses, invitations } = data
    const respondedCount = invitations.filter(i => i.responded).length
    const responseRate = invitations.length > 0 ? Math.round((respondedCount / invitations.length) * 100) : null

    return (
        <div className="page">
            <div className="topbar">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                    <button onClick={() => navigate('/dashboard')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '20px', color: 'var(--text-muted)', flexShrink: 0 }}>←</button>
                    <span style={{ fontSize: '15px', fontWeight: '500', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Métricas — {survey?.title}</span>
                </div>
                <span style={{ fontSize: '11px', padding: '4px 10px', borderRadius: '99px', background: survey?.is_active ? 'var(--success-bg)' : '#F0EDED', color: survey?.is_active ? 'var(--success)' : 'var(--text-muted-2)', flexShrink: 0 }}>
                    {survey?.is_active ? '● Activa' : '○ Inactiva'}
                </span>
            </div>

            <div className="container container-lg">
                <div className="stats-grid" style={{ marginBottom: '24px' }}>
                    <div style={{ background: 'var(--primary)', borderRadius: '12px', padding: '18px 20px' }}>
                        <div style={{ fontSize: '28px', fontWeight: '500', color: '#fff', lineHeight: 1 }}>{responses.length}</div>
                        <div style={{ fontSize: '12px', color: '#E8C4CB', marginTop: '6px' }}>Respuestas totales</div>
                    </div>
                    <div style={{ background: '#fff', border: '0.5px solid var(--border)', borderRadius: '12px', padding: '18px 20px' }}>
                        <div style={{ fontSize: '28px', fontWeight: '500', lineHeight: 1 }}>
                            {responseRate !== null ? `${responseRate}%` : '—'}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>
                            {responseRate !== null ? `Tasa de respuesta (${respondedCount}/${invitations.length} invitados)` : 'Sin invitaciones cargadas'}
                        </div>
                    </div>
                    <div style={{ background: '#fff', border: '0.5px solid var(--border)', borderRadius: '12px', padding: '18px 20px' }}>
                        <div style={{ fontSize: '28px', fontWeight: '500', lineHeight: 1 }}>{fields.length}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>Campos en la encuesta</div>
                    </div>
                </div>

                {fields.length === 0 && (
                    <div style={{ background: '#fff', border: '0.5px solid var(--border)', borderRadius: '12px', padding: '48px', textAlign: 'center' }}>
                        <div style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '12px' }}>Esta encuesta no tiene campos todavía.</div>
                        <button onClick={() => navigate(`/admin/encuesta/${id}`)} style={{ background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: '8px', padding: '9px 20px', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}>
                            Ir al editor
                        </button>
                    </div>
                )}

                {fields.map(field => {
                    const fieldAnswers = getAnswersForField(field.id)
                    return (
                        <div key={field.id} style={{ background: '#fff', border: '0.5px solid var(--border)', borderRadius: '12px', padding: '20px', marginBottom: '16px' }}>
                            <div style={{ fontSize: '14px', fontWeight: '500', marginBottom: '4px' }}>{field.label}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '16px' }}>{fieldAnswers.length} respuestas · {field.type}</div>

                            {field.type === 'text' && (
                                <div>
                                    {fieldAnswers.length === 0 && <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Sin respuestas todavía.</div>}
                                    {fieldAnswers.map((a, i) => (
                                        <div key={i} style={{ background: 'var(--bg)', borderRadius: '8px', padding: '10px 14px', marginBottom: '8px', fontSize: '13px', lineHeight: '1.5' }}>
                                            {a.value}
                                        </div>
                                    ))}
                                </div>
                            )}

                            {(field.type === 'multiple_choice' || field.type === 'select') && field.options && (
                                <div>
                                    {getOptionCounts(field.id, field.options).map((opt, i) => (
                                        <div key={i} style={{ marginBottom: '12px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '5px' }}>
                                                <span>{opt.label}</span>
                                                <span style={{ fontWeight: '500' }}>{opt.count} <span style={{ color: 'var(--text-muted)', fontWeight: '400' }}>({opt.pct}%)</span></span>
                                            </div>
                                            <div style={{ background: '#F0EDED', borderRadius: '99px', height: '8px' }}>
                                                <div style={{ background: i === 0 ? 'var(--primary)' : i === 1 ? 'var(--accent-2)' : i === 2 ? '#E8C4CB' : 'var(--primary-bg)', borderRadius: '99px', height: '8px', width: `${opt.pct}%`, transition: 'width 0.4s ease' }} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )
                })}

                {invitations.length > 0 && (
                    <div style={{ background: '#fff', border: '0.5px solid var(--border)', borderRadius: '12px', padding: '20px', marginBottom: '16px' }}>
                        <div style={{ fontSize: '14px', fontWeight: '500', marginBottom: '16px' }}>Quién completó la encuesta</div>
                        <div className="table-header" style={{ fontSize: '11px', fontWeight: '500', color: 'var(--text-muted)', paddingBottom: '10px', borderBottom: '0.5px solid var(--border-light)', marginBottom: '8px' }}>
                            <span style={{ flex: 2 }}>Email</span>
                            <span style={{ flex: 1 }}>Estado</span>
                            <span style={{ flex: 1 }}>Fecha</span>
                        </div>
                        {invitations.map(inv => (
                            <div key={inv.id} className="table-row">
                                <span style={{ flex: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{inv.email}</span>
                                <span style={{ flex: 1 }}>
                                    <span className="table-cell-label">Estado: </span>
                                    <span style={{ fontSize: '11px', padding: '3px 9px', borderRadius: '99px', background: inv.responded ? 'var(--success-bg)' : '#F0EDED', color: inv.responded ? 'var(--success)' : 'var(--text-muted-2)' }}>
                                        {inv.responded ? '● Respondida' : '○ Pendiente'}
                                    </span>
                                </span>
                                <span style={{ flex: 1, color: 'var(--text-muted)', fontSize: '12px' }}>
                                    <span className="table-cell-label">Fecha: </span>
                                    {inv.responded_at ? new Date(inv.responded_at).toLocaleDateString('es-AR') : '—'}
                                </span>
                            </div>
                        ))}
                    </div>
                )}

                {responses.length > 0 && (
                    <div style={{ background: '#fff', border: '0.5px solid var(--border)', borderRadius: '12px', padding: '20px', marginBottom: '16px' }}>
                        <div style={{ fontSize: '14px', fontWeight: '500', marginBottom: '16px' }}>Respuestas individuales</div>
                        <div className="table-header" style={{ fontSize: '11px', fontWeight: '500', color: 'var(--text-muted)', paddingBottom: '10px', borderBottom: '0.5px solid var(--border-light)', marginBottom: '8px' }}>
                            <span style={{ flex: 0.5 }}>#</span>
                            <span style={{ flex: 2 }}>Respondido por</span>
                            <span style={{ flex: 1 }}>Fecha</span>
                            <span style={{ flex: 0.8 }}>Ver</span>
                        </div>
                        {responses.map((r, i) => (
                            <div key={r.id} className="table-row">
                                <span style={{ flex: 0.5, color: 'var(--primary)', fontWeight: '500' }}>
                                    <span className="table-cell-label">#</span>{String(i + 1).padStart(3, '0')}
                                </span>
                                <span style={{ flex: 2, color: r.invitation_email ? 'var(--text)' : 'var(--text-muted)', fontSize: '12px' }}>
                                    <span className="table-cell-label">Respondido por: </span>
                                    {r.invitation_email || 'Anónimo (link general)'}
                                </span>
                                <span style={{ flex: 1, color: 'var(--text-muted)', fontSize: '12px' }}>
                                    <span className="table-cell-label">Fecha: </span>
                                    {new Date(r.submitted_at).toLocaleDateString('es-AR')}
                                </span>
                                <span style={{ flex: 0.8 }}>
                                    <button
                                        onClick={() => {
                                            const text = fields.map(f => {
                                                const ans = r.answers.find(a => a.field_id === f.id)
                                                return `${f.label}: ${ans?.value || '—'}`
                                            }).join('\n')
                                            alert(text)
                                        }}
                                        style={{ background: 'var(--bg)', border: '0.5px solid var(--border)', borderRadius: '7px', padding: '5px 12px', fontSize: '12px', cursor: 'pointer' }}
                                    >
                                        Ver
                                    </button>
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="footer">© {new Date().getFullYear()} — Todos los derechos reservados</div>
        </div>
    )
}
