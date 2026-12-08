import mysql, { type Pool } from 'mysql2/promise'

export const ROLES = ['admin', 'analyst', 'operator', 'readonly'] as const
export type Role = (typeof ROLES)[number]

const env = process.env

function makePool(user: string): Pool {
    return mysql.createPool({
        host: env.DB_HOST ?? '127.0.0.1',
        port: Number(env.DB_PORT ?? 3306),
        database: env.DB_NAME ?? 'csc370',
        user,
        password: env.GUI_DB_PASSWORD ?? 'gui-pass',
        connectionLimit: 5,
        // MySQL 8 caching_sha2_password over the private compose network (no TLS)
        allowPublicKeyRetrieval: true,
    })
}

// Login only: can read Users and AppRole, nothing else.
export const authPool = makePool('gui_auth')

// One MySQL account per role from sql/roles.sql. Every data request runs on
// the pool matching the signed-in user's role, so MySQL enforces the access.
export const rolePools = Object.fromEntries(
    ROLES.map((role) => [role, makePool(`gui_${role}`)]),
) as Record<Role, Pool>

export const dbAccount = (role: Role) => `gui_${role}`

export async function waitForDb(attempts = 60): Promise<void> {
    for (let i = 1; ; i++) {
        try {
            await authPool.query('SELECT 1')
            return
        } catch (err) {
            if (i >= attempts) throw err
            console.log(
                `waiting for MySQL (${i}/${attempts}): ${(err as Error).message}`,
            )
            await new Promise((r) => setTimeout(r, 2000))
        }
    }
}
