'use client';

import { useState } from 'react';
import { Lock } from 'lucide-react';

interface PasscodeModalProps {
  open: boolean;
  onUnlocked: () => void;
}

export default function PasscodeModal({ open, onUnlocked }: PasscodeModalProps) {
  const [passcode, setPasscode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!passcode.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setError(data.error || '访问密码不正确');
      } else {
        setPasscode('');
        onUnlocked();
      }
    } catch {
      setError('网络请求失败，请重试');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-xl"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-soft-fg)] flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold">输入访问密码</h2>
            <p className="text-xs text-[var(--fg-muted)]">
              此站点已开启访问保护，验证一次即可使用 30 天
            </p>
          </div>
        </div>

        <div>
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="请输入 ACCESS_PASSCODE"
            autoFocus
            className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />
          {error && <p className="mt-1.5 text-xs text-red-500">{error}</p>}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer transition"
        >
          {loading ? '正在验证...' : '解锁 StageVoice Studio'}
        </button>
      </form>
    </div>
  );
}
