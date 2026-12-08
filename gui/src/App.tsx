import { useCallback, useEffect, useState } from 'react'
import { api, ApiError, type Me } from './api'
import Login from './Login'
import DataView from './DataView'
import UsersView from './UsersView'
import { ToastProvider } from './Toast'

const TABS = [
    {
        id: 'requests',
        label: 'Inference requests',
        hint: 'InferenceRequest table',
    },
    { id: 'servers', label: 'GPU servers', hint: 'GPUServer table' },
    {
        id: 'request-summary',
        label: 'Request summary',
        hint: 'RequestSummary view',
    },
    {
        id: 'server-summary',
        label: 'Server summary',
        hint: 'ServerSummary view',
    },
    { id: 'users', label: 'Users', hint: 'Users + AppRole tables' },
] as const
type TabId = (typeof TABS)[number]['id']

export default function App() {
    const [me, setMe] = useState<Me | null | undefined>(undefined)
    const [tab, setTab] = useState<TabId>('requests')

    const loadMe = useCallback(() => {
        api<Me>('/api/me')
            .then(setMe)
            .catch((e) =>
                e instanceof ApiError && e.status === 401
                    ? setMe(null)
                    : setMe(null),
            )
    }, [])
    useEffect(loadMe, [loadMe])

    if (me === undefined) return null
    if (me === null) return <Login onLogin={loadMe} />

    const logout = async () => {
        await api('/api/logout', { method: 'POST' })
        setTab('requests')
        setMe(null)
    }

    return (
        <ToastProvider>
            <header className="topbar">
                <div className="brand">
                    <span className="logo">▦</span> GPU Inference DB
                </div>
                <div className="who">
                    <span className="user">{me.username}</span>
                    <span className={`role role-${me.role}`}>{me.role}</span>
                    <span
                        className="account"
                        title="MySQL account this session queries as"
                    >
                        MySQL user: <code>{me.dbAccount}</code>
                    </span>
                    <button className="ghost" onClick={logout}>
                        Log out
                    </button>
                </div>
            </header>
            <nav className="tabs">
                {TABS.map((t) => (
                    <button
                        key={t.id}
                        className={t.id === tab ? 'tab active' : 'tab'}
                        onClick={() => setTab(t.id)}
                    >
                        {t.label}
                        <small>{t.hint}</small>
                    </button>
                ))}
            </nav>
            <main>
                {tab === 'users' ? (
                    <UsersView me={me} onSelfChange={loadMe} />
                ) : (
                    <DataView
                        key={tab}
                        source={tab}
                        editableStatus={tab === 'requests'}
                    />
                )}
            </main>
        </ToastProvider>
    )
}
