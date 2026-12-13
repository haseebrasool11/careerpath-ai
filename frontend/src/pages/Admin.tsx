import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { api } from '../api';
import { Button, Card, ErrorBox, Spinner, Tag, inputCls } from '../components/ui';
import type { Career, User } from '../types';

const emptyCareer: Career = {
  title: '',
  category: '',
  description: '',
  responsibilities: [],
  technical_skills: [],
  soft_skills: [],
  education: '',
  interests: [],
  subjects: [],
  work_environments: [],
  goals: [],
  entry_path: [],
  intermediate_path: [],
  advanced_path: [],
  projects: [],
  alternatives: [],
};

const listField = (value: unknown) =>
  Array.isArray(value) ? value.join(', ') : '';

const setListField = (value: string) =>
  value.split(',').map((item) => item.trim()).filter(Boolean);

export default function Admin() {
  const [users, setUsers] = useState<User[] | null>(null);
  const [activity, setActivity] = useState<unknown>(null);
  const [careers, setCareers] = useState<Career[] | null>(null);
  const [career, setCareer] = useState<Career>(emptyCareer);
  const [addingCareer, setAddingCareer] = useState(false);
  const [careerMessage, setCareerMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.adminUsers(), api.adminActivity(), api.adminCareers()])
      .then(([u, a, c]) => { setUsers(u); setActivity(a); setCareers(c); })
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load admin data.'));
  }, []);

  const addCareer = async (event: React.FormEvent) => {
    event.preventDefault();
    setAddingCareer(true);
    setCareerMessage('');
    setError('');
    try {
      const added = await api.adminAddCareer(career);
      setCareers((current) => [...(current || []), added]);
      setCareer(emptyCareer);
      setCareerMessage(`${added.title} was added successfully.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add career.');
    } finally {
      setAddingCareer(false);
    }
  };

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
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold text-slate-900">Career catalog</h2>
            <p className="mt-1 text-sm text-slate-500">
              {careers?.length ?? 0} careers available. Add any career with a custom title and fields.
            </p>
          </div>
        </div>
        {careerMessage && (
          <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{careerMessage}</p>
        )}
        <form onSubmit={addCareer} className="mt-5 grid gap-4 md:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">
            Career title *
            <input className={`${inputCls} mt-1.5`} value={career.title} onChange={(e) => setCareer({ ...career, title: e.target.value })} required placeholder="e.g. Biomedical Engineer" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Category
            <input className={`${inputCls} mt-1.5`} value={career.category || ''} onChange={(e) => setCareer({ ...career, category: e.target.value })} placeholder="e.g. Engineering" />
          </label>
          <label className="text-sm font-medium text-slate-700 md:col-span-2">
            Description
            <textarea className={`${inputCls} mt-1.5 min-h-20`} value={career.description || ''} onChange={(e) => setCareer({ ...career, description: e.target.value })} placeholder="What this career does..." />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Technical skills (comma separated)
            <input className={`${inputCls} mt-1.5`} value={listField(career.technical_skills)} onChange={(e) => setCareer({ ...career, technical_skills: setListField(e.target.value) })} placeholder="Python, Statistics, SQL" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Soft skills (comma separated)
            <input className={`${inputCls} mt-1.5`} value={listField(career.soft_skills)} onChange={(e) => setCareer({ ...career, soft_skills: setListField(e.target.value) })} placeholder="Communication, Teamwork" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Interests (comma separated)
            <input className={`${inputCls} mt-1.5`} value={listField(career.interests)} onChange={(e) => setCareer({ ...career, interests: setListField(e.target.value) })} placeholder="Technology, Research" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Subjects (comma separated)
            <input className={`${inputCls} mt-1.5`} value={listField(career.subjects)} onChange={(e) => setCareer({ ...career, subjects: setListField(e.target.value) })} placeholder="Mathematics, Biology" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Work environments (comma separated)
            <input className={`${inputCls} mt-1.5`} value={listField(career.work_environments)} onChange={(e) => setCareer({ ...career, work_environments: setListField(e.target.value) })} placeholder="Office, Remote, Laboratory" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Career goals (comma separated)
            <input className={`${inputCls} mt-1.5`} value={listField(career.goals)} onChange={(e) => setCareer({ ...career, goals: setListField(e.target.value) })} placeholder="Research, Stable career" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Education
            <input className={`${inputCls} mt-1.5`} value={career.education || ''} onChange={(e) => setCareer({ ...career, education: e.target.value })} placeholder="Bachelor's in..." />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Beginner learning steps
            <input className={`${inputCls} mt-1.5`} value={listField(career.entry_path)} onChange={(e) => setCareer({ ...career, entry_path: setListField(e.target.value) })} placeholder="Learn basics, Build first project" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Intermediate learning steps
            <input className={`${inputCls} mt-1.5`} value={listField(career.intermediate_path)} onChange={(e) => setCareer({ ...career, intermediate_path: setListField(e.target.value) })} placeholder="Advanced tools, Certification" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Advanced learning steps
            <input className={`${inputCls} mt-1.5`} value={listField(career.advanced_path)} onChange={(e) => setCareer({ ...career, advanced_path: setListField(e.target.value) })} placeholder="Leadership, Specialisation" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Projects (comma separated)
            <input className={`${inputCls} mt-1.5`} value={listField(career.projects)} onChange={(e) => setCareer({ ...career, projects: setListField(e.target.value) })} placeholder="Portfolio project, Research project" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Responsibilities (comma separated)
            <input className={`${inputCls} mt-1.5`} value={listField(career.responsibilities)} onChange={(e) => setCareer({ ...career, responsibilities: setListField(e.target.value) })} placeholder="Analyse, Design, Test" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Alternative careers
            <input className={`${inputCls} mt-1.5`} value={listField(career.alternatives)} onChange={(e) => setCareer({ ...career, alternatives: setListField(e.target.value) })} placeholder="Software Engineer, Data Analyst" />
          </label>
          <div className="md:col-span-2">
            <Button type="submit" disabled={addingCareer}>
              {addingCareer ? 'Adding career…' : 'Add Career'}
            </Button>
          </div>
        </form>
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
