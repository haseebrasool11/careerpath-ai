const BASE = (import.meta.env.VITE_API_URL as string | undefined)
  || (import.meta.env.PROD ? '' : 'http://127.0.0.1:8000');

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getToken(): string | null {
  return localStorage.getItem('careerpath_token');
}
export function setToken(token: string | null) {
  if (token) localStorage.setItem('careerpath_token', token);
  else localStorage.removeItem('careerpath_token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new ApiError(
      `Cannot reach the CareerPath AI backend at ${BASE}. Please make sure the backend server is running, then try again.`,
      0,
    );
  }
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) {
        detail = Array.isArray(body.detail)
          ? body.detail.map((d: { msg?: string }) => d.msg || JSON.stringify(d)).join('; ')
          : String(body.detail);
      }
    } catch { /* keep default */ }
    if (res.status === 401) setToken(null);
    throw new ApiError(detail, res.status);
  }
  return res.json() as Promise<T>;
}

export const api = {
  register: (email: string, password: string, full_name: string) =>
    request<{ access_token: string; user: import('./types').User }>('/api/auth/register', {
      method: 'POST', body: JSON.stringify({ email, password, full_name }),
    }),
  login: (email: string, password: string) =>
    request<{ access_token: string; user: import('./types').User }>('/api/auth/login', {
      method: 'POST', body: JSON.stringify({ email, password }),
    }),
  me: () => request<import('./types').User>('/api/auth/me'),
  getProfile: () => request<import('./types').Profile>('/api/profile'),
  putProfile: (p: import('./types').Profile) =>
    request<import('./types').Profile>('/api/profile', { method: 'PUT', body: JSON.stringify(p) }),
  submitAssessment: (answers: Record<string, number>) =>
    request<{ scores: Record<string, number> }>('/api/assessment', {
      method: 'POST', body: JSON.stringify({ answers }),
    }),
  careers: () => request<import('./types').Career[]>('/api/careers'),
  career: (title: string) =>
    request<import('./types').Career>(`/api/careers/${encodeURIComponent(title)}`),
  recommendations: () =>
    request<{ recommendations: import('./types').Recommendation[] }>('/api/recommendations', { method: 'POST' }),
  skillGap: (title: string) =>
    request<import('./types').SkillGap>(`/api/skill-gap/${encodeURIComponent(title)}`),
  createRoadmap: (career_title: string, months: number) =>
    request<import('./types').Roadmap>('/api/roadmap', {
      method: 'POST', body: JSON.stringify({ career_title, months }),
    }),
  latestRoadmap: () => request<import('./types').Roadmap>('/api/roadmap/latest'),
  latestRecommendations: () =>
    request<{ recommendations: import('./types').Recommendation[] }>('/api/recommendations/latest'),
  patchTask: (index: number, done: boolean) =>
    request<import('./types').Roadmap>('/api/roadmap/task', {
      method: 'PATCH', body: JSON.stringify({ index, done }),
    }),
  chat: (message: string) =>
    request<{ reply: string; mode: string }>('/api/chat', {
      method: 'POST', body: JSON.stringify({ message }),
    }),
  dashboard: () => request<import('./types').DashboardData>('/api/dashboard'),
  adminUsers: () =>
    request<import('./types').User[]>('/api/admin/users'),
  adminActivity: () =>
    request<unknown>('/api/admin/activity'),
  adminCareers: () =>
    request<import('./types').Career[]>('/api/admin/careers'),
  adminAddCareer: (career: import('./types').Career) =>
    request<import('./types').Career>('/api/admin/careers', {
      method: 'POST', body: JSON.stringify(career),
    }),
};
