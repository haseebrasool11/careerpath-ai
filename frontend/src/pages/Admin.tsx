import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { api } from '../api';
import { Card, ErrorBox, Spinner, Tag } from '../components/ui';
import type { User } from '../types';

export default function Admin() {
  const [users, setUsers] = useState<User[] | null>(null);
  const [activity, setActivity] = useState<unknown>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.adminUsers(), api.adminActivity()])
      .then(([u, a]) => { setUsers(u); setActivity(a); })
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load admin data.'));
  }, []);

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="mb-6 text-3xl font-bold text-slate-900">Admin Dashboard</h1>
        <ErrorBox message={error} />
      </div>
    );
  }
  if (!users) return <Spinner label="Loading admin data…" />;

  const activityList: { action: string; created_at?: string; user?: string }[] = Array.isArray(activity)
    ? activity.map((a) => (typeof a === 'string' ? { action: a } : a))
    : Array.isArray((activity as { activity?: unknown[] })?.activity)
      ? ((activity as { activity: unknown[] }).activity.map((a) =>
          typeof a === 'string' ? { action: a } : (a as { action: string })))
      : [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="flex items-center gap-3 text-3xl font-bold text-slate-900">
        <ShieldCheck className="h-8 w-8 text-brand-600" /> Admin Dashboard
      </h1>
      <p className="mt-2 text-slate-600">Registered users and recent platform activity. Admin access only.</p>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        <Card>
          <h2 className="text-sm font-semibold text-slate-500">Registered users</h2>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{users.length}</p>
        </Card>
        <Card>
          <h2 className="text-sm font-semibold text-slate-500">Admins</h2>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{users.filter((u) => u.role === 'admin').length}</p>
        </Card>
        <Card>
          <h2 className="text-sm font-semibold text-slate-500">Activity records</h2>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{activityList.length}</p>
        </Card>
      </div>

      <Card className="mt-6 overflow-x-auto p-0">
        <h2 className="px-6 pt-6 font-semibold text-slate-900">Users</h2>
        <table className="mt-4 w-full min-w-[560px] text-left text-sm">
          <thead>
            <tr className="border-y border-slate-100 bg-slate-50 text-slate-500">
              <th className="px-6 py-3 font-medium">ID</th>
              <th className="px-6 py-3 font-medium">Name</th>
              <th className="px-6 py-3 font-medium">Email</th>
              <th className="px-6 py-3 font-medium">Role</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-slate-50">
                <td className="px-6 py-3 text-slate-500">{u.id}</td>
                <td className="px-6 py-3 font-medium text-slate-800">{u.full_name}</td>
                <td className="px-6 py-3 text-slate-600">{u.email}</td>
                <td className="px-6 py-3">
                  <Tag tone={u.role === 'admin' ? 'purple' : 'slate'}>{u.role}</Tag>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && <p className="px-6 py-6 text-sm text-slate-500">No users registered yet.</p>}
      </Card>

      <Card className="mt-6">
        <h2 className="font-semibold text-slate-900">Platform activity</h2>
        {activityList.length ? (
          <ul className="mt-4 space-y-3">
            {activityList.map((a, i) => (
              <li key={i} className="flex items-start justify-between gap-3 text-sm">
                <span className="text-slate-700">{a.user ? `${a.user} — ` : ''}{a.action}</span>
                {a.created_at && (
                  <span className="shrink-0 text-xs text-slate-400">{new Date(a.created_at).toLocaleString()}</span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-slate-500">No activity recorded yet.</p>
        )}
        <p className="mt-5 text-xs text-slate-400">
          Career categories, skill requirements and learning resources are managed in the
          backend dataset in this version.
        </p>
      </Card>
    </div>
  );
}
