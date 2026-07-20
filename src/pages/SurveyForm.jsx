import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useParams, useSearchParams } from 'react-router-dom'

export default function SurveyForm() {
    const { id } = useParams()
    const [searchParams] = useSearchParams()
    const token = searchParams.get('token')

    const [survey, setSurvey] = useState(null)
    const [fields, setFields] = useState([])
    const [answers, setAnswers] = useState({})
    const [loading, setLoading] = useState(true)
    const [submitted, setSubmitted] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [currentStep, setCurrentStep] = useState(0)
    const [error, setError] = useState('')
    const [tokenError, setTokenError] = useState(false)

    useEffect(() => { fetchSurvey() }, [id])

    async function fetchSurvey() {
        try {
            const data = await api.getPublicSurvey(id, token)
            setSurvey(data.survey)
            setFields(data.survey.fields || [])
            if (data.tokenError) setTokenError(true)
            if (data.alreadyResponded) setSubmitted(true)
        } catch {
            setSurvey(null)
        }
        setLoading(false)
    }

    async function handleSubmit() {
        setSubmitting(true)
        setError('')
        try {
            await api.submitResponse(id, token, answers)
            setSubmitted(true)
        } catch (e) {
            setError(e.message || 'Error al enviar. Intentá de nuevo.')
        }
        setSubmitting(false)
    }

    function handleAnswer(fieldId, value) {
        setAnswers(prev => ({ ...prev, [fieldId]: value }))
    }

    const currentField = fields[currentStep]
    const isLast = currentStep === fields.length - 1
    const progress = fields.length > 0 ? Math.round(((currentStep + 1) / fields.length) * 100) : 0
    const canAdvance = !currentField?.required || !!answers[currentField?.id]

    const header = (
        <div style={{ background: '#fff', borderBottom: '0.5px solid var(--border)', padding: '20px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', textAlign: 'center' }}>
            {survey?.logo_url
                ? <img src={survey.logo_url} alt="Logo" style={{ height: '56px', maxWidth: '260px', objectFit: 'contain' }} />
                : <div style={{ width: '44px', height: '44px', background: 'var(--primary)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ color: '#fff', fontSize: '20px' }}>✓</span></div>
            }
            {survey?.title && (
                <div style={{ fontSize: '18px', fontWeight: '600', color: 'var(--text)', lineHeight: '1.3' }}>{survey.title}</div>
            )}
        </div>
    )

    const footer = <div className="footer">© {new Date().getFullYear()} — Todos los derechos reservados</div>

    if (loading) return (
        <div className="page" style={{ alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ fontSize: '14px', color: 'var(--text-muted)' }}>Cargando encuesta...</div>
        </div>
    )

    if (tokenError) return (
        <div className="page">
            {header}
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px' }}>
                <div style={{ background: '#fff', border: '0.5px solid var(--border)', borderRadius: '14px', padding: '40px 24px', textAlign: 'center', maxWidth: '400px', width: '100%' }}>
                    <div style={{ fontSize: '16px', fontWeight: '500', marginBottom: '10px' }}>Link inválido</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Este link de invitación no es válido o ya no está disponible.</div>
                </div>
            </div>
            {footer}
        </div>
    )

    if (!survey || !survey.is_active) return (
        <div className="page">
            {header}
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px' }}>
                <div style={{ background: '#fff', border: '0.5px solid var(--border)', borderRadius: '14px', padding: '40px 24px', textAlign: 'center', maxWidth: '400px', width: '100%' }}>
                    <div style={{ fontSize: '16px', fontWeight: '500', marginBottom: '10px' }}>Encuesta no disponible</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Esta encuesta no está activa o el link es incorrecto.</div>
                </div>
            </div>
            {footer}
        </div>
    )

    if (submitted) return (
        <div className="page">
            {header}
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px' }}>
                <div style={{ background: '#fff', border: '0.5px solid var(--border)', borderRadius: '14px', padding: '40px 24px', textAlign: 'center', maxWidth: '440px', width: '100%' }}>
                    <div style={{ width: '56px', height: '56px', background: 'var(--success-bg)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                        <span style={{ fontSize: '26px', color: 'var(--success)' }}>✓</span>
                    </div>
                    <div style={{ fontSize: '18px', fontWeight: '500', marginBottom: '10px' }}>¡Listo!</div>
                    <div style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                        {survey.completion_message || 'Tu respuesta fue guardada. Podés cerrar esta ventana.'}
                    </div>
                </div>
            </div>
            {footer}
        </div>
    )

    return (
        <div className="page">
            {header}

            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px 16px' }}>
                <div style={{ width: '100%', maxWidth: '520px' }}>

                    <div style={{ marginBottom: '20px' }}>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', marginBottom: '8px' }}>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{currentStep + 1} de {fields.length}</div>
                        </div>
                        <div style={{ background: '#F0EDED', borderRadius: '99px', height: '4px' }}>
                            <div style={{ background: 'var(--primary)', borderRadius: '99px', height: '4px', width: `${progress}%`, transition: 'width 0.3s ease' }} />
                        </div>
                    </div>

                    <div style={{ background: '#fff', border: '0.5px solid var(--border)', borderRadius: '14px', padding: '24px 20px', marginBottom: '16px' }}>
                        <div style={{ fontSize: '16px', fontWeight: '500', marginBottom: '20px', lineHeight: '1.5' }}>
                            {currentField?.label}
                            {currentField?.required && <span style={{ color: 'var(--accent-2)', marginLeft: '4px' }}>*</span>}
                        </div>

                        {currentField?.type === 'text' && (
                            <textarea
                                value={answers[currentField.id] || ''}
                                onChange={e => handleAnswer(currentField.id, e.target.value)}
                                placeholder="Escribí tu respuesta..."
                                rows={4}
                                style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '9px', padding: '11px 14px', width: '100%', outline: 'none', resize: 'none' }}
                            />
                        )}

                        {currentField?.type === 'multiple_choice' && currentField?.options && (
                            <div>
                                {currentField.options.map((opt, i) => {
                                    const selected = answers[currentField.id] === opt
                                    return (
                                        <div
                                            key={i}
                                            onClick={() => handleAnswer(currentField.id, opt)}
                                            style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '13px 16px', borderRadius: '10px', border: `1px solid ${selected ? 'var(--primary)' : 'var(--border)'}`, background: selected ? 'var(--primary-bg)' : '#fff', marginBottom: '10px', cursor: 'pointer' }}
                                        >
                                            <div style={{ width: '16px', height: '16px', borderRadius: '50%', border: `2px solid ${selected ? 'var(--primary)' : 'var(--disabled)'}`, background: selected ? 'var(--primary)' : 'transparent', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                {selected && <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#fff' }} />}
                                            </div>
                                            <span style={{ fontSize: '14px' }}>{opt}</span>
                                        </div>
                                    )
                                })}
                            </div>
                        )}

                        {currentField?.type === 'select' && currentField?.options && (
                            <select
                                value={answers[currentField.id] || ''}
                                onChange={e => handleAnswer(currentField.id, e.target.value)}
                                style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '9px', padding: '11px 14px', width: '100%', outline: 'none', cursor: 'pointer' }}
                            >
                                <option value="">Seleccioná una opción...</option>
                                {currentField.options.map((opt, i) => (
                                    <option key={i} value={opt}>{opt}</option>
                                ))}
                            </select>
                        )}
                    </div>

                    {error && <div style={{ fontSize: '13px', color: 'var(--danger)', marginBottom: '12px', textAlign: 'center' }}>{error}</div>}

                    <div style={{ display: 'flex', gap: '10px' }}>
                        {currentStep > 0 && (
                            <button
                                onClick={() => setCurrentStep(s => s - 1)}
                                style={{ flex: 1, background: '#fff', border: '0.5px solid var(--border)', borderRadius: '9px', padding: '13px', fontSize: '14px', cursor: 'pointer' }}
                            >
                                ← Anterior
                            </button>
                        )}
                        {!isLast && (
                            <button
                                onClick={() => setCurrentStep(s => s + 1)}
                                disabled={!canAdvance}
                                style={{ flex: 2, background: canAdvance ? 'var(--primary)' : 'var(--disabled)', color: '#fff', border: 'none', borderRadius: '9px', padding: '13px', fontSize: '14px', fontWeight: '500', cursor: canAdvance ? 'pointer' : 'not-allowed' }}
                            >
                                Siguiente →
                            </button>
                        )}
                        {isLast && (
                            <button
                                onClick={handleSubmit}
                                disabled={submitting || !canAdvance}
                                style={{ flex: 2, background: submitting || !canAdvance ? 'var(--disabled)' : 'var(--primary)', color: '#fff', border: 'none', borderRadius: '9px', padding: '13px', fontSize: '14px', fontWeight: '500', cursor: submitting || !canAdvance ? 'not-allowed' : 'pointer' }}
                            >
                                {submitting ? 'Enviando...' : 'Enviar respuesta'}
                            </button>
                        )}
                    </div>

                </div>
            </div>

            {footer}
        </div>
    )
}
