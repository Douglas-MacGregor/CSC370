import { useState, type FormEvent } from 'react'
import { api } from './api'

export default function Login({ onLogin }: { onLogin: () => void }) {
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [busy, setBusy] = useState(false)

    const submit = async (e: FormEvent) => {
        e.preventDefault()
        setBusy(true)
        setError(null)
        try {
            await api('/api/login', {
                method: 'POST',
                body: { username, password },
            })
            onLogin()
        } catch (err) {
            setError((err as Error).message)
        } finally {
            setBusy(false)
        }
    }

    return (
        <div className="login-page">
            <form className="card login" onSubmit={submit}>
                <div className="brand big">
                    <span className="logo">▦</span> GPU Inference DB
                </div>
                <p className="muted">CSC 370 · sign in to continue</p>
                <label>
                    Username
                    <input
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        autoFocus
                    />
                </label>
                <label>
                    Password
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                </label>
                {error && <div className="error-inline">{error}</div>}
                <button
                    className="primary"
                    disabled={busy || !username || !password}
                >
                    {busy ? 'Signing in…' : 'Sign in'}
                </button>
            </form>
        </div>
    )
}
