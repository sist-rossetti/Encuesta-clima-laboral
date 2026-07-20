import { useEffect, useState, useRef } from 'react'
import { api } from '../lib/api'
import { useNavigate, useParams } from 'react-router-dom'

const s = {
    body: { maxWidth: '640px', margin: '0 auto', padding: '28px 16px' },
    card: { background: '#fff', border: '0.5px solid var(--border)', borderRadius: '14px', padding: '22px 20px', marginBottom: '18px' },
    label: { fontSize: '12px', color: 'var(--text-muted)', marginBottom: '6px', display: 'block', fontWeight: '500' },
    input: { background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '9px', padding: '11px 14px', width: '100%', outline: 'none' },
    textarea: { background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '9px', padding: '11px 14px', width: '100%', outline: 'none', resize: 'none', minHeight: '90px' },
    select: { background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '9px', padding: '11px 14px', width: '100%', outline: 'none', cursor: 'pointer' },
    cardTitle: { fontSize: '14px', fontWeight: '500', marginBottom: '16px' },
    fieldRow: { background: 'var(--bg)', borderRadius: '10px', padding: '12px 14px', marginBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' },
    fieldType: { fontSize: '11px', padding: '3px 9px', borderRadius: '99px', background: 'var(--primary-bg)', color: 'var(--primary)', display: 'inline-block' },
    deleteBtn: { background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '18px', color: 'var(--accent-2)', padding: '0', flexShrink: 0 },
    addFieldBtn: { width: '100%', background: 'transparent', border: '1.5px dashed var(--accent-2)', borderRadius: '10px', padding: '13px', fontSize: '13px', color: 'var(--primary)', cursor: 'pointer', fontWeight: '500' },
    linkBox: { background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '9px', padding: '11px 14px', fontSize: '13px', color: 'var(--text-muted-2)', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', wordBreak: 'break-all' },
    copyBtn: { background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: '7px', padding: '6px 14px', fontSize: '12px', fontWeight: '500', cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0 },
    overlay: { position: 'fixed', inset: 0, background: 'rgba(26,18,20,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' },
    modal: { background: '#fff', borderRadius: '14px', padding: '24px', width: '100%', maxWidth: '400px', maxHeight: '90vh', overflowY: 'auto' },
    cancelBtn: { flex: 1, background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '9px', padding: '11px', fontSize: '13px', cursor: 'pointer' },
    confirmBtn: (disabled) => ({ flex: 1, background: disabled ? 'var(--disabled)' : 'var(--primary)', color: '#fff', border: 'none', borderRadius: '9px', padding: '11px', fontSize: '13px', fontWeight: '500', cursor: disabled ? 'not-allowed' : 'pointer' }),
    addOptBtn: { fontSize: '13px', color: 'var(--primary)', background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px 0' },
    hint: { fontSize: '13px', color: 'var(--text-muted)', textAlign: 'center', padding: '8px 0' },
    deleteSurveyBtn: { background: 'var(--danger-bg)', color: 'var(--danger)', border: '0.5px solid #F09595', borderRadius: '8px', padding: '8px 14px', fontSize: '12px', fontWeight: '500', cursor: 'pointer', whiteSpace: 'nowrap' },
}

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = reject
        reader.readAsDataURL(file)
    })
}

export default function SurveyEditor() {
    const { id } = useParams()
    const navigate = useNavigate()
    const isNew = !id
    const logoInputRef = useRef(null)

    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [isActive, setIsActive] = useState(false)
    const [logoUrl, setLogoUrl] = useState(null)
    const [completionMessage, setCompletionMessage] = useState('¡Gracias! Tu respuesta fue registrada.')
    const [fields, setFields] = useState([])
    const [loading, setLoading] = useState(false)
    const [saved, setSaved] = useState(false)
    const [showModal, setShowModal] = useState(false)
    const [showDeleteModal, setShowDeleteModal] = useState(false)
    const [newField, setNewField] = useState({ type: 'multiple_choice', label: '', options: ['', ''], required: true })

    async function fetchSurvey() {
        const data = await api.getSurvey(id)
        if (data) {
            setTitle(data.title)
            setDescription(data.description || '')
            setIsActive(data.is_active)
            setLogoUrl(data.logo_url || null)
            setCompletionMessage(data.completion_message || '¡Gracias! Tu respuesta fue registrada.')
            setFields(data.fields || [])
        }
    }

    useEffect(() => { if (!isNew) fetchSurvey() }, [id])

    async function handleSave() {
        if (!title.trim()) return
        setLoading(true)
        setSaved(false)
        try {
            if (isNew) {
                const data = await api.createSurvey({ title, description })
                navigate(`/admin/encuesta/${data.id}`)
            } else {
                await api.updateSurvey(id, { title, description, is_active: isActive, logo_url: logoUrl, completion_message: completionMessage })
                setSaved(true)
                setTimeout(() => setSaved(false), 3000)
            }
        } catch (e) { alert('Error: ' + e.message) }
        setLoading(false)
    }

    async function handleToggleActive() {
        const newState = !isActive
        try {
            await api.updateSurvey(id, { is_active: newState })
            setIsActive(newState)
        } catch (e) { alert('Error: ' + e.message) }
    }

    async function handleDeleteSurvey() {
        try {
            await api.deleteSurvey(id)
            navigate('/dashboard')
        } catch (e) { alert('Error: ' + e.message) }
    }

    async function handleLogoChange(e) {
        const file = e.target.files?.[0]
        if (!file) return
        if (file.size > 800 * 1024) {
            alert('El logo es muy pesado. Usá una imagen de menos de 800KB (ideal: PNG o SVG chico).')
            return
        }
        const base64 = await fileToBase64(file)
        setLogoUrl(base64)
    }

    async function handleAddField() {
        const opts = (newField.type === 'multiple_choice' || newField.type === 'select') ? newField.options.filter(o => o.trim()) : null
        try {
            const field = await api.addField(id, { type: newField.type, label: newField.label, options: opts, required: newField.required })
            setFields([...fields, field])
            setShowModal(false)
            setNewField({ type: 'multiple_choice', label: '', options: ['', ''], required: true })
        } catch (e) { alert('Error: ' + e.message) }
    }

    async function handleDeleteField(fieldId) {
        await api.deleteField(id, fieldId)
        setFields(fields.filter(f => f.id !== fieldId))
    }

    function updateOption(index, value) {
        const opts = [...newField.options]
        opts[index] = value
        setNewField({ ...newField, options: opts })
    }

    const surveyUrl = !isNew ? `${window.location.origin}/encuesta/${id}` : ''

    return (
        <div className="page">
            <div className="topbar">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <button onClick={() => navigate('/dashboard')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '20px', color: 'var(--text-muted)' }}>←</button>
                    <span style={{ fontSize: '15px', fontWeight: '500' }}>{isNew ? 'Nueva encuesta' : 'Editar encuesta'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    {saved && <span style={{ fontSize: '12px', color: 'var(--success)', background: 'var(--success-bg)', padding: '5px 12px', borderRadius: '99px' }}>✓ Guardado</span>}
                    {!isNew && (
                        <>
                            <button onClick={() => setShowDeleteModal(true)} style={s.deleteSurveyBtn}>Eliminar</button>
                            <button onClick={handleToggleActive} style={{ background: isActive ? 'var(--success-bg)' : '#F0EDED', color: isActive ? 'var(--success)' : 'var(--text-muted-2)', border: 'none', borderRadius: '8px', padding: '8px 14px', fontSize: '12px', fontWeight: '500', cursor: 'pointer' }}>
                                {isActive ? '● Activa' : '○ Inactiva'}
                            </button>
                        </>
                    )}
                    <button onClick={handleSave} disabled={loading || !title.trim()} style={{ background: loading || !title.trim() ? 'var(--disabled)' : 'var(--primary)', color: '#fff', border: 'none', borderRadius: '8px', padding: '9px 20px', fontSize: '13px', fontWeight: '500', cursor: loading ? 'not-allowed' : 'pointer' }}>
                        {loading ? 'Guardando...' : 'Guardar'}
                    </button>
                </div>
            </div>

            <div style={s.body}>
                <div style={s.card}>
                    <div style={{ marginBottom: '16px' }}>
                        <label style={s.label}>Título</label>
                        <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Ej: Clima laboral Q2 2025" style={s.input} />
                    </div>
                    <div>
                        <label style={s.label}>Descripción (opcional)</label>
                        <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Descripción de la encuesta..." style={s.textarea} />
                    </div>
                </div>

                {!isNew && (
                    <div style={s.card}>
                        <div style={s.cardTitle}>Logo de la encuesta</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                            <div style={{ width: '64px', height: '64px', border: '1px dashed var(--border)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', background: 'var(--bg)', flexShrink: 0 }}>
                                {logoUrl ? <img src={logoUrl} alt="Logo" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} /> : <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Sin logo</span>}
                            </div>
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                <button onClick={() => logoInputRef.current?.click()} style={{ background: 'var(--bg)', border: '0.5px solid var(--border)', borderRadius: '8px', padding: '8px 14px', fontSize: '12px', cursor: 'pointer' }}>
                                    {logoUrl ? 'Cambiar logo' : 'Subir logo'}
                                </button>
                                {logoUrl && (
                                    <button onClick={() => setLogoUrl(null)} style={{ background: 'transparent', border: '0.5px solid var(--border)', borderRadius: '8px', padding: '8px 14px', fontSize: '12px', cursor: 'pointer', color: 'var(--danger)' }}>
                                        Quitar
                                    </button>
                                )}
                            </div>
                            <input ref={logoInputRef} type="file" accept="image/*" onChange={handleLogoChange} style={{ display: 'none' }} />
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '10px' }}>Se muestra en la parte superior de la encuesta. Recordá guardar los cambios.</div>
                    </div>
                )}

                {!isNew && (
                    <div style={s.card}>
                        <div style={s.cardTitle}>Campos de la encuesta</div>
                        {fields.length === 0 && (
                            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '14px', textAlign: 'center', padding: '16px 0' }}>
                                No hay campos todavía. Agregá el primero.
                            </div>
                        )}
                        {fields.map(field => (
                            <div key={field.id} style={s.fieldRow}>
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontSize: '13px', marginBottom: '5px' }}>{field.label}</div>
                                    <span style={s.fieldType}>{field.type}</span>
                                </div>
                                <button onClick={() => handleDeleteField(field.id)} style={s.deleteBtn}>✕</button>
                            </div>
                        ))}
                        <button onClick={() => setShowModal(true)} style={s.addFieldBtn}>+ Agregar campo</button>
                    </div>
                )}

                {!isNew && (
                    <div style={s.card}>
                        <div style={s.cardTitle}>Mensaje de encuesta completada</div>
                        <textarea value={completionMessage} onChange={e => setCompletionMessage(e.target.value)} style={s.textarea} />
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px' }}>Este texto se muestra cuando alguien termina de responder.</div>
                    </div>
                )}

                {!isNew && (
                    <div style={s.card}>
                        <div style={s.cardTitle}>Link de la encuesta</div>
                        <div style={s.linkBox}>
                            <span>{surveyUrl}</span>
                            <button onClick={() => { navigator.clipboard.writeText(surveyUrl); alert('¡Link copiado!') }} style={s.copyBtn}>
                                Copiar
                            </button>
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '10px' }}>
                            Para invitar a personas específicas y poder rastrear quién respondió, usá la sección "Invitaciones".
                        </div>
                    </div>
                )}

                {isNew && title.trim() && <div style={s.hint}>Guardá primero para poder agregar campos.</div>}
            </div>

            {showModal && (
                <div style={s.overlay}>
                    <div style={s.modal}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <span style={{ fontSize: '15px', fontWeight: '500' }}>Nuevo campo</span>
                            <button onClick={() => setShowModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '20px', color: 'var(--text-muted)' }}>✕</button>
                        </div>
                        <div style={{ marginBottom: '14px' }}>
                            <label style={s.label}>Tipo de campo</label>
                            <select value={newField.type} onChange={e => setNewField({ ...newField, type: e.target.value })} style={s.select}>
                                <option value="multiple_choice">Multiple choice</option>
                                <option value="text">Texto libre</option>
                                <option value="select">Selección única</option>
                            </select>
                        </div>
                        <div style={{ marginBottom: '14px' }}>
                            <label style={s.label}>Pregunta</label>
                            <input value={newField.label} onChange={e => setNewField({ ...newField, label: e.target.value })} placeholder="Ej: ¿Cómo calificás el ambiente?" style={s.input} />
                        </div>
                        {(newField.type === 'multiple_choice' || newField.type === 'select') && (
                            <div style={{ marginBottom: '14px' }}>
                                <label style={s.label}>Opciones</label>
                                {newField.options.map((opt, i) => (
                                    <input key={i} value={opt} onChange={e => updateOption(i, e.target.value)} placeholder={`Opción ${i + 1}`} style={{ ...s.input, marginBottom: '8px' }} />
                                ))}
                                <button onClick={() => setNewField({ ...newField, options: [...newField.options, ''] })} style={s.addOptBtn}>
                                    + Agregar opción
                                </button>
                            </div>
                        )}
                        <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                            <button onClick={() => setShowModal(false)} style={s.cancelBtn}>Cancelar</button>
                            <button onClick={handleAddField} disabled={!newField.label.trim()} style={s.confirmBtn(!newField.label.trim())}>
                                Guardar campo
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showDeleteModal && (
                <div style={s.overlay}>
                    <div style={s.modal}>
                        <div style={{ marginBottom: '20px' }}>
                            <div style={{ fontSize: '15px', fontWeight: '500', marginBottom: '10px' }}>¿Eliminar encuesta?</div>
                            <div style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                                Esta acción es irreversible. Se eliminarán también todos los campos, invitaciones y respuestas asociadas.
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button onClick={() => setShowDeleteModal(false)} style={s.cancelBtn}>Cancelar</button>
                            <button onClick={handleDeleteSurvey} style={{ ...s.confirmBtn(false), background: 'var(--danger)' }}>Sí, eliminar</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
