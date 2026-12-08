export class ApiError extends Error {
    constructor(
        message: string,
        public status: number,
        public code?: string,
    ) {
        super(message)
    }
}

export async function api<T>(
    url: string,
    init?: { method?: string; body?: unknown },
): Promise<T> {
    const res = await fetch(url, {
        method: init?.method ?? 'GET',
        headers: init?.body
            ? { 'Content-Type': 'application/json' }
            : undefined,
        body: init?.body ? JSON.stringify(init.body) : undefined,
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok)
        throw new ApiError(data.error ?? res.statusText, res.status, data.code)
    return data as T
}

export type Me = {
    user_id: number
    username: string
    role: string
    dbAccount: string
}
