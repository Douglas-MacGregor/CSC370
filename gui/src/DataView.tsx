import { useEffect, useState } from 'react'
import { api } from './api'
import Denied from './Denied'
import { useToast } from './Toast'

type Page = {
    columns: string[]
    rows: Record<string, unknown>[]
    total: number
    page: number
    pageSize: number
    sql: string
    dbAccount: string
}

const STATUSES = ['Failed', 'Running', 'Terminated']
const hasStatus = (source: string) =>
    source === 'requests' || source === 'request-summary'

function fmt(v: unknown) {
    if (v === null || v === undefined) return <span className="null">NULL</span>
    if (typeof v === 'number' && !Number.isInteger(v)) return v.toFixed(2)
    return String(v)
}

export default function DataView({
    source,
    editableStatus,
}: {
    source: string
    editableStatus: boolean
}) {
    const [page, setPage] = useState(1)
    const [status, setStatus] = useState('')
    const [data, setData] = useState<Page | null>(null)
    const [error, setError] = useState<Error | null>(null)
    const [reload, setReload] = useState(0)
    const toast = useToast()

    useEffect(() => {
        const q = new URLSearchParams({ page: String(page) })
        if (status) q.set('status', status)
        setError(null)
        api<Page>(`/api/data/${source}?${q}`)
            .then(setData)
            .catch((e) => {
                setData(null)
                setError(e)
            })
    }, [source, page, status, reload])

    const updateStatus = async (id: unknown, next: string) => {
        try {
            await api(`/api/requests/${id}`, {
                method: 'PATCH',
                body: { status: next },
            })
            toast('ok', `Request ${id} set to ${next}`)
            setReload((n) => n + 1)
        } catch (e) {
            toast('error', (e as Error).message)
        }
    }

    const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1

    return (
        <section>
            <div className="toolbar">
                {hasStatus(source) && (
                    <label className="inline">
                        Status
                        <select
                            value={status}
                            onChange={(e) => {
                                setStatus(e.target.value)
                                setPage(1)
                            }}
                        >
                            <option value="">All</option>
                            {STATUSES.map((s) => (
                                <option key={s}>{s}</option>
                            ))}
                        </select>
                    </label>
                )}
                {data && (
                    <span className="muted">
                        {data.total.toLocaleString()} rows · page {data.page} of{' '}
                        {pages}
                    </span>
                )}
                <div className="spacer" />
                <button
                    className="ghost"
                    disabled={page <= 1}
                    onClick={() => setPage(page - 1)}
                >
                    ← Prev
                </button>
                <button
                    className="ghost"
                    disabled={!data || page >= pages}
                    onClick={() => setPage(page + 1)}
                >
                    Next →
                </button>
            </div>

            {error && <Denied error={error} />}

            {data && (
                <>
                    <div className="sql">
                        <span className="muted">{data.dbAccount} ran</span>{' '}
                        <code>{data.sql}</code>
                    </div>
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    {data.columns.map((c) => (
                                        <th key={c}>{c}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {data.rows.map((row, i) => (
                                    <tr key={i}>
                                        {data.columns.map((c) => (
                                            <td key={c}>
                                                {editableStatus &&
                                                c === 'status' ? (
                                                    <select
                                                        className={`status status-${row.status}`}
                                                        value={String(
                                                            row.status,
                                                        )}
                                                        onChange={(e) =>
                                                            updateStatus(
                                                                row.request_id,
                                                                e.target.value,
                                                            )
                                                        }
                                                    >
                                                        {STATUSES.map((s) => (
                                                            <option key={s}>
                                                                {s}
                                                            </option>
                                                        ))}
                                                    </select>
                                                ) : c === 'status' ? (
                                                    <span
                                                        className={`pill status-${row.status}`}
                                                    >
                                                        {fmt(row[c])}
                                                    </span>
                                                ) : (
                                                    fmt(row[c])
                                                )}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </section>
    )
}
