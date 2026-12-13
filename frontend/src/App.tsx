import { useEffect, useState } from 'react';
import {
  Compass, LayoutDashboard, ClipboardList, Sparkles, Map,
  MessageCircle, ShieldCheck, LogOut, Menu, X, UserCog,
} from 'lucide-react';
import { api, getToken, setToken } from './api';
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import Onboarding from './pages/Onboarding';
import Assessment from './pages/Assessment';
import Recommendations from './pages/Recommendations';
import CareerDetail from './pages/CareerDetail';
import SkillGap from './pages/SkillGap';
import Roadmap from './pages/Roadmap';
import Chat from './pages/Chat';
import Dashboard from './pages/Dashboard';
import Admin from './pages/Admin';
import type { Page, User } from './types';

const PROTECTED: Page[] = [
  'onboarding', 'assessment', 'recommendations', 'career',
  'skillgap', 'roadmap', 'chat', 'dashboard', 'admin',
];

export default function App() {
  const [page, setPage] = useState<Page>('landing');
  const [user, setUser] = useState<User | null>(null);
  const [careerTitle, setCareerTitle] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [restoring, setRestoring] = useState(!!getToken());

  useEffect(() => {
    if (!getToken()) return;
    api.me()
      .then((u) => setUser(u))
      .catch(() => setToken(null))
      .finally(() => setRestoring(false));
  }, []);

  const navigate = (p: Page) => {
    setMenuOpen(false);
    if (PROTECTED.includes(p) && !user && !getToken()) {
      setPage('login');
      window.scrollTo({ top: 0 });
      return;
    }
    setPage(p);
    window.scrollTo({ top: 0 });
  };

  const openCareer = (title: string, dest: Page) => {
    setCareerTitle(title);
    navigate(dest);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setPage('landing');
    setMenuOpen(false);
  };

  const navItems: { label: string; page: Page; icon: typeof LayoutDashboard }[] = user
    ? [
        { label: 'Dashboard', page: 'dashboard', icon: LayoutDashboard },
        { label: 'Profile', page: 'onboarding', icon: UserCog },
        { label: 'Assessment', page: 'assessment', icon: ClipboardList },
        { label: 'Recommendations', page: 'recommendations', icon: Sparkles },
        { label: 'Roadmap', page: 'roadmap', icon: Map },
        { label: 'AI Counselor', page: 'chat', icon: MessageCircle },
        ...(user.role === 'admin'
          ? [{ label: 'Admin', page: 'admin' as Page, icon: ShieldCheck }]
          : []),
      ]
    : [];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <button
            className="flex items-center gap-2 text-lg font-bold text-slate-900"
            onClick={() => navigate(user ? 'dashboard' : 'landing')}
          >
            <Compass className="h-6 w-6 text-brand-600" />
            CareerPath <span className="text-brand-600">AI</span>
          </button>

          <nav className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => (
              <button
                key={item.page}
                onClick={() => navigate(item.page)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  page === item.page ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <item.icon className="h-4 w-4" /> {item.label}
              </button>
            ))}
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            {user ? (
              <>
                <span className="text-sm text-slate-500">{user.full_name}</span>
                <button
                  onClick={logout}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  <LogOut className="h-4 w-4" /> Logout
                </button>
              </>
            ) : (
              <>
                <button onClick={() => navigate('login')} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">
                  Sign In
                </button>
                <button onClick={() => navigate('register')} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
                  Get Started
                </button>
              </>
            )}
          </div>

          <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-50 lg:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu">
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {menuOpen && (
          <nav className="border-t border-slate-100 bg-white px-4 py-3 lg:hidden">
            {navItems.map((item) => (
              <button
                key={item.page}
                onClick={() => navigate(item.page)}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-brand-50"
              >
                <item.icon className="h-4 w-4 text-brand-600" /> {item.label}
              </button>
            ))}
            {user ? (
              <button onClick={logout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50">
                <LogOut className="h-4 w-4" /> Logout ({user.full_name})
              </button>
            ) : (
              <>
                <button onClick={() => navigate('login')} className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50">Sign In</button>
                <button onClick={() => navigate('register')} className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-brand-700 hover:bg-brand-50">Get Started</button>
              </>
            )}
          </nav>
        )}
      </header>

      <main className="flex-1">
        {restoring && page === 'landing' ? (
          <Landing navigate={navigate} loggedIn={!!user} />
        ) : page === 'landing' ? (
          <Landing navigate={navigate} loggedIn={!!user} />
        ) : page === 'login' || page === 'register' || page === 'forgot' ? (
          <Auth mode={page} navigate={navigate} onAuth={setUser} />
        ) : !user ? (
          <Auth mode="login" navigate={navigate} onAuth={setUser} />
        ) : page === 'onboarding' ? (
          <Onboarding navigate={navigate} />
        ) : page === 'assessment' ? (
          <Assessment navigate={navigate} />
        ) : page === 'recommendations' ? (
          <Recommendations navigate={navigate} openCareer={openCareer} />
        ) : page === 'career' ? (
          <CareerDetail title={careerTitle} navigate={navigate} openCareer={openCareer} />
        ) : page === 'skillgap' ? (
          <SkillGap title={careerTitle} navigate={navigate} openCareer={openCareer} />
        ) : page === 'roadmap' ? (
          <Roadmap initialCareer={careerTitle} />
        ) : page === 'chat' ? (
          <Chat />
        ) : page === 'admin' && user.role === 'admin' ? (
          <Admin />
        ) : (
          <Dashboard user={user} navigate={navigate} openCareer={openCareer} />
        )}
      </main>
    </div>
  );
}
