import { useState } from 'react'
import { api } from '../lib/api'
import { useNavigate } from 'react-router-dom'

export default function Login() {
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const navigate = useNavigate()

    async function handleLogin() {
        setLoading(true)
        setError('')
        try {
            const { token } = await api.login(password)
            localStorage.setItem('admin_token', token)
            navigate('/dashboard')
        } catch (e) {
            setError(e.message || 'No se pudo iniciar sesión')
        }
        setLoading(false)
    }

    return (
        <div style={{ background: 'var(--bg)', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <div style={{ background: '#fff', border: '0.5px solid var(--border)', borderRadius: '12px', padding: '36px 28px', width: '100%', maxWidth: '320px' }}>
                <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                    <div style={{ width: '38px', height: '38px', background: 'var(--primary)', borderRadius: '9px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                        <span style={{ color: '#fff', fontSize: '18px' }}>✓</span>
                    </div>
                    <div style={{ fontSize: '16px', fontWeight: '500' }}>Bienvenido</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '3px' }}>Panel de administración</div>
                </div>

                <div style={{ marginBottom: '16px' }}>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>Contraseña</div>
                    <input
                        type="password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleLogin()}
                        style={{ background: 'var(--bg)', border: '0.5px solid var(--border)', borderRadius: '8px', padding: '10px 12px', width: '100%' }}
                    />
                </div>

                {error && <div style={{ fontSize: '12px', color: 'var(--primary)', marginBottom: '10px' }}>{error}</div>}

                <button
                    onClick={handleLogin}
                    disabled={loading || !password}
                    style={{ background: loading || !password ? 'var(--disabled)' : 'var(--primary)', color: '#fff', border: 'none', borderRadius: '8px', padding: '10px 16px', fontSize: '13px', fontWeight: '500', width: '100%', cursor: loading ? 'not-allowed' : 'pointer' }}
                >
                    {loading ? 'Ingresando...' : 'Ingresar →'}
                </button>
            </div>
        </div>
    )
}
