import express, {
    type NextFunction,
    type Request,
    type Response,
} from 'express'
import cookieSession from 'cookie-session'
import bcrypt from 'bcryptjs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { RowDataPacket, ResultSetHeader, Pool } from 'mysql2/promise'
import {
    authPool,
    dbAccount,
    rolePools,
    ROLES,
    waitForDb,
    type Role,
} from './db.js'

type User = { user_id: number; username: string; role: Role }
type Ctx = { user: User; db: Pool }

const app = express()
app.use(express.json())
app.use(
    cookieSession({
        name: 'session',
        secret: process.env.SESSION_SECRET ?? 'change-me',
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 8 * 60 * 60 * 1000,
    }),
)

// ---- auth -------------------------------------------------------------------

// Looks the user up on every request, so a role change applies immediately.
async function currentUser(req: Request): Promise<User | null> {
    const uid = req.session?.uid
    if (!uid) return null
    const [rows] = await authPool.query<RowDataPacket[]>(
        `SELECT u.user_id, u.username, r.role_name AS role
     FROM Users AS u JOIN AppRole AS r ON r.role_id = u.role_id
     WHERE u.user_id = ?`,
        [uid],
    )
    const row = rows[0]
    if (!row || !ROLES.includes(row.role)) return null
    return row as User
}

const ctx = (res: Response) => res.locals as Ctx

async function requireUser(req: Request, res: Response, next: NextFunction) {
    const user = await currentUser(req)
    if (!user) {
        res.status(401).json({ error: 'Not signed in' })
        return
    }
    res.locals.user = user
    res.locals.db = rolePools[user.role]
    next()
}

app.post('/api/login', async (req, res) => {
    const { username, password } = req.body ?? {}
    const [rows] = await authPool.query<RowDataPacket[]>(
        'SELECT user_id, password FROM Users WHERE username = ?',
        [String(username ?? '')],
    )
    const row = rows[0]
    if (!row || !(await bcrypt.compare(String(password ?? ''), row.password))) {
        res.status(401).json({ error: 'Invalid username or password' })
        return
    }
    req.session = { uid: row.user_id }
    res.json({ ok: true })
})

app.post('/api/logout', (req, res) => {
    req.session = null
    res.json({ ok: true })
})

app.get('/api/me', requireUser, (_req, res) => {
    const { user } = ctx(res)
    res.json({ ...user, dbAccount: dbAccount(user.role) })
})

// ---- data -------------------------------------------------------------------

const SOURCES: Record<
    string,
    { table: string; orderBy: string; hasStatus: boolean }
> = {
    requests: {
        table: 'InferenceRequest',
        orderBy: 'request_id',
        hasStatus: true,
    },
    servers: { table: 'GPUServer', orderBy: 'machine_id', hasStatus: false },
    'request-summary': {
        table: 'RequestSummary',
        orderBy: 'request_id',
        hasStatus: true,
    },
    'server-summary': {
        table: 'ServerSummary',
        orderBy: 'machine_id',
        hasStatus: false,
    },
}
const PAGE_SIZE = 25

app.get('/api/data/:source', requireUser, async (req, res) => {
    const source = SOURCES[String(req.params.source)]
    if (!source) {
        res.status(404).json({ error: 'Unknown data source' })
        return
    }
    const page = Math.max(1, Number(req.query.page) || 1)
    const status =
        source.hasStatus && req.query.status ? String(req.query.status) : null
    const where = status ? ' WHERE status = ?' : ''
    const params = status ? [status] : []

    const sql = `SELECT * FROM ${source.table}${where} ORDER BY ${source.orderBy} LIMIT ? OFFSET ?`
    const { db, user } = ctx(res)
    const [rows, fields] = await db.query<RowDataPacket[]>(sql, [
        ...params,
        PAGE_SIZE,
        (page - 1) * PAGE_SIZE,
    ])
    const [[{ total }]] = await db.query<RowDataPacket[]>(
        `SELECT COUNT(*) AS total FROM ${source.table}${where}`,
        params,
    )
    res.json({
        columns: fields.map((f) => f.name),
        rows,
        total,
        page,
        pageSize: PAGE_SIZE,
        sql: db.format(sql, [...params, PAGE_SIZE, (page - 1) * PAGE_SIZE]),
        dbAccount: dbAccount(user.role),
    })
})

app.patch('/api/requests/:id', requireUser, async (req, res) => {
    const { db } = ctx(res)
    const [result] = await db.query<ResultSetHeader>(
        'UPDATE InferenceRequest SET status = ? WHERE request_id = ?',
        [String(req.body?.status ?? ''), Number(req.params.id)],
    )
    res.json({ updated: result.affectedRows })
})

// ---- application users (admin) ---------------------------------------------

app.get('/api/users', requireUser, async (_req, res) => {
    const { db } = ctx(res)
    const [users] = await db.query<RowDataPacket[]>(
        `SELECT u.user_id, u.username, u.email, u.role_id, r.role_name
     FROM Users AS u JOIN AppRole AS r ON r.role_id = u.role_id
     ORDER BY u.user_id`,
    )
    const [roles] = await db.query<RowDataPacket[]>(
        'SELECT role_id, role_name FROM AppRole ORDER BY role_id',
    )
    res.json({ users, roles })
})

app.post('/api/users', requireUser, async (req, res) => {
    const { username, email, password, role_id } = req.body ?? {}
    if (!username || !email || !password || !role_id) {
        res.status(400).json({
            error: 'Username, email, password and role are required',
        })
        return
    }
    const { db } = ctx(res)
    const hash = await bcrypt.hash(String(password), 10)
    const [result] = await db.query<ResultSetHeader>(
        'INSERT INTO Users (role_id, username, email, password) VALUES (?, ?, ?, ?)',
        [Number(role_id), String(username), String(email), hash],
    )
    res.status(201).json({ user_id: result.insertId })
})

app.patch('/api/users/:id', requireUser, async (req, res) => {
    const { db } = ctx(res)
    const [result] = await db.query<ResultSetHeader>(
        'UPDATE Users SET role_id = ? WHERE user_id = ?',
        [Number(req.body?.role_id), Number(req.params.id)],
    )
    res.json({ updated: result.affectedRows })
})

app.delete('/api/users/:id', requireUser, async (req, res) => {
    const { db, user } = ctx(res)
    if (Number(req.params.id) === user.user_id) {
        res.status(400).json({ error: 'You cannot delete your own account' })
        return
    }
    const [result] = await db.query<ResultSetHeader>(
        'DELETE FROM Users WHERE user_id = ?',
        [Number(req.params.id)],
    )
    res.json({ deleted: result.affectedRows })
})

// ---- errors: pass MySQL's own message through ---------------------------------

const STATUS_BY_CODE: Record<string, number> = {
    ER_TABLEACCESS_DENIED_ERROR: 403,
    ER_COLUMNACCESS_DENIED_ERROR: 403,
    ER_DBACCESS_DENIED_ERROR: 403,
    ER_SPECIFIC_ACCESS_DENIED_ERROR: 403,
    ER_DUP_ENTRY: 409,
    ER_CHECK_CONSTRAINT_VIOLATED: 400,
    ER_NO_REFERENCED_ROW_2: 400,
}

app.use(
    '/api',
    (err: any, _req: Request, res: Response, _next: NextFunction) => {
        if (err?.sqlMessage) {
            res.status(STATUS_BY_CODE[err.code] ?? 500).json({
                error: err.sqlMessage,
                code: err.code,
            })
            return
        }
        console.error(err)
        res.status(500).json({ error: 'Internal server error' })
    },
)

// ---- static client ------------------------------------------------------------

const clientDir = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../client',
)
app.use(express.static(clientDir))
app.get('/{*splat}', (_req, res) =>
    res.sendFile(path.join(clientDir, 'index.html')),
)

// ---- startup ----------------------------------------------------------------

// First start only: create one demo account per role so there is someone to log in as.
async function seedDemoUsers() {
    const admin = rolePools.admin
    const [[{ n }]] = await admin.query<RowDataPacket[]>(
        'SELECT COUNT(*) AS n FROM Users',
    )
    if (n > 0) return
    for (const role of ROLES) {
        const hash = await bcrypt.hash(`${role}123`, 10) // same demo passwords as `csc370 populate`
        await admin.query(
            `INSERT INTO Users (role_id, username, email, password)
       SELECT role_id, ?, ?, ? FROM AppRole WHERE role_name = ?`,
            [role, `${role}@example.com`, hash, role],
        )
    }
    console.log(`seeded demo users: ${ROLES.join(', ')}`)
}

await waitForDb()
await seedDemoUsers()
const port = Number(process.env.PORT ?? 3000)
app.listen(port, () => console.log(`GUI listening on http://localhost:${port}`))
