import { useEffect, useState, type FormEvent } from 'react'
import { api, type Me } from './api'
import Denied from './Denied'
import { useToast } from './Toast'

type User = {
    user_id: number
    username: string
    email: string
    role_id: number
    role_name: string
}
type Role = { role_id: number; role_name: string }

const EMPTY = { username: '', email: '', password: '', role_id: '' }

export default function UsersView({
    me,
    onSelfChange,
}: {
    me: Me
    onSelfChange: () => void
}) {
    const [users, setUsers] = useState<User[] | null>(null)
    const [roles, setRoles] = useState<Role[]>([])
    const [error, setError] = useState<Error | null>(null)
    const [form, setForm] = useState(EMPTY)
    const toast = useToast()

    const load = () =>
        api<{ users: User[]; roles: Role[] }>('/api/users')
            .then((d) => {
                setUsers(d.users)
                setRoles(d.roles)
                setError(null)
            })
            .catch((e) => {
                setUsers(null)
                setError(e)
            })
    useEffect(() => {
        load()
    }, [])

    const run = async (action: () => Promise<unknown>, ok: string) => {
        try {
            await action()
            toast('ok', ok)
            await load()
            return true
        } catch (e) {
            toast('error', (e as Error).message)
            return false
        }
    }

    const create = async (e: FormEvent) => {
        e.preventDefault()
        const done = await run(
            () =>
                api('/api/users', {
                    method: 'POST',
                    body: { ...form, role_id: Number(form.role_id) },
                }),
            `Created ${form.username}`,
        )
        if (done) setForm(EMPTY)
    }

    const changeRole = (u: User, role_id: number) =>
        run(
            async () => {
                await api(`/api/users/${u.user_id}`, {
                    method: 'PATCH',
                    body: { role_id },
                })
                if (u.user_id === me.user_id) onSelfChange()
            },
            `${u.username} is now ${roles.find((r) => r.role_id === role_id)?.role_name}`,
        )

    const remove = (u: User) => {
        if (!confirm(`Delete ${u.username}?`)) return
        run(
            () => api(`/api/users/${u.user_id}`, { method: 'DELETE' }),
            `Deleted ${u.username}`,
        )
    }

    if (error) return <Denied error={error} />
    if (!users) return null

    return (
        <section className="users">
            <form className="card create" onSubmit={create}>
                <h3>New user</h3>
                <input
                    placeholder="Username"
                    value={form.username}
                    onChange={(e) =>
                        setForm({ ...form, username: e.target.value })
                    }
                />
                <input
                    placeholder="Email"
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                        setForm({ ...form, email: e.target.value })
                    }
                />
                <input
                    placeholder="Password"
                    type="password"
                    value={form.password}
                    onChange={(e) =>
                        setForm({ ...form, password: e.target.value })
                    }
                />
                <select
                    value={form.role_id}
                    onChange={(e) =>
                        setForm({ ...form, role_id: e.target.value })
                    }
                >
                    <option value="" disabled>
                        Role
                    </option>
                    {roles.map((r) => (
                        <option key={r.role_id} value={r.role_id}>
                            {r.role_name}
                        </option>
                    ))}
                </select>
                <button
                    className="primary"
                    disabled={
                        !form.username ||
                        !form.email ||
                        !form.password ||
                        !form.role_id
                    }
                >
                    Create
                </button>
            </form>

            <div className="table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>user_id</th>
                            <th>username</th>
                            <th>email</th>
                            <th>role</th>
                            <th />
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((u) => (
                            <tr key={u.user_id}>
                                <td>{u.user_id}</td>
                                <td>
                                    {u.username}
                                    {u.user_id === me.user_id && (
                                        <span className="muted"> (you)</span>
                                    )}
                                </td>
                                <td>{u.email}</td>
                                <td>
                                    <select
                                        value={u.role_id}
                                        onChange={(e) =>
                                            changeRole(
                                                u,
                                                Number(e.target.value),
                                            )
                                        }
                                    >
                                        {roles.map((r) => (
                                            <option
                                                key={r.role_id}
                                                value={r.role_id}
                                            >
                                                {r.role_name}
                                            </option>
                                        ))}
                                    </select>
                                </td>
                                <td className="right">
                                    <button
                                        className="danger"
                                        disabled={u.user_id === me.user_id}
                                        onClick={() => remove(u)}
                                    >
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    )
}
