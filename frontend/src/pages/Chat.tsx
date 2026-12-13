import { FormEvent, useEffect, useRef, useState } from 'react';
import { Bot, Send, User as UserIcon } from 'lucide-react';
import { api } from '../api';
import { Card, ErrorBox, Tag } from '../components/ui';

interface Msg { role: 'user' | 'assistant'; text: string }

const SUGGESTIONS = [
  'Which career suits my interests?',
  'AI Engineer vs Data Scientist: what is the difference?',
  'What skills do I need to become a Full Stack Developer?',
  'Which programming language should I learn first?',
  'How can I prepare for an AI career?',
  'Which university subjects are important?',
];

export default function Chat() {
  const [messages, setMessages] = useState<Msg[]>([
    { role: 'assistant', text: 'Hello! I am your AI career counselor. Ask me about careers, skills, or how to prepare for your future.' },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<string | null>(null);
  const [error, setError] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || busy) return;
    setMessages((m) => [...m, { role: 'user', text: message }]);
    setInput(''); setBusy(true); setError('');
    try {
      const res = await api.chat(message);
      setMode(res.mode);
      setMessages((m) => [...m, { role: 'assistant', text: res.reply }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The counselor could not reply. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: FormEvent) => { e.preventDefault(); send(input); };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold text-slate-900">AI Career Counselor</h1>
        {mode === 'demo' && <Tag tone="purple">Demo mode</Tag>}
        {mode && mode !== 'demo' && <Tag tone="green">AI mode</Tag>}
      </div>
      <p className="mt-2 text-slate-600">
        Answers use your profile and selected career when relevant.
        {mode === 'demo' && ' Demo mode uses built-in career guidance because no LLM API key is configured on the server.'}
      </p>

      <Card className="mt-8 flex h-[540px] flex-col p-0">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                m.role === 'user' ? 'bg-brand-600 text-white' : 'bg-accent-50 text-accent-600'
              }`}>
                {m.role === 'user' ? <UserIcon className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
              </div>
              <div className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                m.role === 'user' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}>
                {m.text}
              </div>
            </div>
          ))}
          {busy && <p className="pl-12 text-sm text-slate-400">Counselor is typing…</p>}
          <div ref={bottomRef} />
        </div>
        <div className="border-t border-slate-100 p-4">
          {error && <div className="mb-3"><ErrorBox message={error} /></div>}
          <div className="mb-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                disabled={busy}
                className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-brand-50 hover:text-brand-700 disabled:opacity-50"
              >
                {s}
              </button>
            ))}
          </div>
          <form onSubmit={submit} className="flex gap-2">
            <input
              className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about careers, skills, roadmaps…"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
            >
              <Send className="h-4 w-4" /> Send
            </button>
          </form>
        </div>
      </Card>
    </div>
  );
}
