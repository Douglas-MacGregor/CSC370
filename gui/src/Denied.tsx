import { ApiError } from './api'

// Shows an error exactly as MySQL reported it.
export default function Denied({ error }: { error: Error }) {
    const denied = error instanceof ApiError && error.status === 403
    return (
        <div className={denied ? 'denied' : 'denied other'}>
            <div className="denied-title">
                {denied ? 'Access denied by MySQL' : 'Request failed'}
            </div>
            <code>{error.message}</code>
            {error instanceof ApiError && error.code && (
                <div className="muted small">{error.code}</div>
            )}
        </div>
    )
}
