import {
    createContext,
    useCallback,
    useContext,
    useState,
    type ReactNode,
} from 'react'

type Toast = { id: number; kind: 'ok' | 'error'; text: string }
const ToastContext = createContext<(kind: Toast['kind'], text: string) => void>(
    () => {},
)

export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([])
    const push = useCallback((kind: Toast['kind'], text: string) => {
        const id = Date.now() + Math.random()
        setToasts((t) => [...t, { id, kind, text }])
        setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 6000)
    }, [])
    return (
        <ToastContext.Provider value={push}>
            {children}
            <div className="toasts">
                {toasts.map((t) => (
                    <div key={t.id} className={`toast ${t.kind}`}>
                        {t.text}
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    )
}
