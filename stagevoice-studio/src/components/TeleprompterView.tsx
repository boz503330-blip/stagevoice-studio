'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Pause, Play, RotateCcw, Volume2 } from 'lucide-react';
import type { PrompterMode, ScriptSentence } from '@/types/stagevoice';

interface TeleprompterViewProps {
  sentences: ScriptSentence[];
  onPlaySentence: (idx: number) => void;
  onNotify: (msg: string) => void;
}

const FLIP_MAP: Record<PrompterMode, PrompterMode> = {
  en: 'zh',
  zh: 'en',
  'en-zh': 'zh-en',
  'zh-en': 'en-zh',
};

const MODE_LABELS: Record<PrompterMode, string> = {
  en: '纯英文',
  'en-zh': '英中对照',
  'zh-en': '中英对照',
  zh: '纯中文',
};

function renderAnnotatedEnglishNodes(text: string, showCues: boolean) {
  const tokens = text.split(/(\/\/|\/|\*[^*]+\*)/g);
  return tokens.map((tok, i) => {
    if (!tok) return null;
    if (tok === '//' || tok === '/') {
      return showCues ? (
        <span key={i} className="pause-chip">
          {tok}
        </span>
      ) : null;
    }
    if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
      return (
        <span
          key={i}
          className="font-bold underline decoration-[var(--accent)] decoration-2 underline-offset-4"
        >
          {tok.slice(1, -1)}
        </span>
      );
    }
    return <span key={i}>{tok}</span>;
  });
}

export default function TeleprompterView({
  sentences,
  onPlaySentence,
  onNotify,
}: TeleprompterViewProps) {
  const [mode, setMode] = useState<PrompterMode>('en-zh');
  const [flippedSet, setFlippedSet] = useState<Set<number>>(new Set());
  const [fontSize, setFontSize] = useState(34);
  const [speed, setSpeed] = useState(3);
  const [showCues, setShowCues] = useState(true);
  const [running, setRunning] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const speedRef = useRef(speed);
  speedRef.current = speed;

  useEffect(() => {
    if (!running) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }
    lastTimeRef.current = performance.now();
    const step = (now: number) => {
      const dt = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;
      if (stageRef.current) {
        stageRef.current.scrollTop += speedRef.current * 15 * dt;
      }
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [running]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag && ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setRunning((prev) => !prev);
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        setMode((prev) => {
          const next = FLIP_MAP[prev];
          onNotify(`提词器已切换：${MODE_LABELS[next]}`);
          return next;
        });
        setFlippedSet(new Set());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onNotify]);

  function handleSelectMode(next: PrompterMode) {
    setMode(next);
    setFlippedSet(new Set());
  }

  function handleFlipAll() {
    const next = FLIP_MAP[mode];
    setMode(next);
    setFlippedSet(new Set());
    onNotify(`提词器已切换：${MODE_LABELS[next]}`);
  }

  function toggleSentenceFlip(idx: number) {
    setFlippedSet((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }

  function handleReset() {
    setRunning(false);
    if (stageRef.current) stageRef.current.scrollTop = 0;
  }

  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setRunning((r) => !r)}
              className="px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{running ? '暂停滚屏' : '开始自动滚屏'}</span>
            </button>
            <button
              onClick={handleReset}
              className="px-3 py-2 rounded-lg border border-[var(--border)] hover:bg-[var(--hover)] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>回到顶部</span>
            </button>
            <button
              onClick={handleFlipAll}
              title="一键切换中/英主显语言（快捷键 L）"
              className="px-3 py-2 rounded-lg border border-[var(--accent)] text-[var(--fg)] hover:bg-[var(--hover)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{mode === 'en' || mode === 'en-zh' ? '切至中文主显' : '切至英文主显'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-xs overflow-x-auto whitespace-nowrap">
            {(['en', 'en-zh', 'zh-en', 'zh'] as PrompterMode[]).map((m) => (
              <button
                key={m}
                onClick={() => handleSelectMode(m)}
                className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                  mode === m
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                }`}
              >
                {MODE_LABELS[m]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)] text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2">
              <span className="text-[var(--fg-muted)]">字号</span>
              <input
                type="range"
                min={24}
                max={54}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="w-24 accent-[var(--accent)]"
              />
              <span className="font-mono tabular-nums w-9">{fontSize}px</span>
            </label>
            <label className="flex items-center gap-2">
              <span className="text-[var(--fg-muted)]">滚屏速度</span>
              <input
                type="range"
                min={1}
                max={10}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-24 accent-[var(--accent)]"
              />
              <span className="font-mono tabular-nums w-4">{speed}</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showCues}
                onChange={(e) => setShowCues(e.target.checked)}
                className="accent-[var(--accent)]"
              />
              <span>舞台气口</span>
            </label>
          </div>
          <span className="text-[var(--fg-muted)] hidden sm:inline">
            快捷键：空格 滚屏/暂停 · L 一键切换中/英 · 点击单句可独立翻转语言
          </span>
        </div>
      </div>

      <div
        ref={stageRef}
        className="relative overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] h-[68vh] px-6 sm:px-14 py-10"
      >
        <div className="teleprompter-guide" />
        <div className="max-w-4xl mx-auto space-y-10 pb-64 pt-12">
          {sentences.map((s, idx) => {
            const isFlipped = flippedSet.has(idx);
            const effMode = isFlipped ? FLIP_MAP[mode] : mode;
            const enNodes = renderAnnotatedEnglishNodes(
              showCues ? s.annotated || s.en : s.en,
              showCues
            );

            return (
              <div
                key={idx}
                className="group space-y-2 p-3 -mx-3 rounded-xl hover:bg-[var(--hover)]/60 transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs sm:text-sm font-medium text-[var(--accent)]">
                    {showCues && s.cue
                      ? `[${String(idx + 1).padStart(2, '0')} · ${s.cue}]`
                      : `#${String(idx + 1).padStart(2, '0')}`}
                  </div>
                  <div className="flex items-center gap-1.5 opacity-80 sm:opacity-50 group-hover:opacity-100 transition">
                    <button
                      onClick={() => toggleSentenceFlip(idx)}
                      className={`px-2 py-0.5 rounded border text-xs cursor-pointer bg-[var(--bg)] hover:bg-[var(--hover)] ${
                        isFlipped
                          ? 'border-[var(--accent)] font-semibold'
                          : 'border-[var(--border)]'
                      }`}
                    >
                      ⇄ {effMode.startsWith('en') ? 'EN' : '中文'}
                    </button>
                    <button
                      onClick={() => onPlaySentence(idx)}
                      title="朗读本句英文"
                      className="px-2 py-1 rounded border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--hover)] cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div
                  onClick={() => toggleSentenceFlip(idx)}
                  className="space-y-2 cursor-pointer"
                  title="点击翻转本句中/英显示"
                >
                  {effMode === 'en' && (
                    <div
                      style={{ fontSize: `${fontSize}px` }}
                      className="leading-snug font-medium text-[var(--fg)]"
                    >
                      {enNodes}
                    </div>
                  )}
                  {effMode === 'zh' && (
                    <div
                      style={{ fontSize: `${fontSize}px` }}
                      className="leading-snug font-medium text-[var(--fg)]"
                    >
                      {s.zh}
                    </div>
                  )}
                  {effMode === 'en-zh' && (
                    <>
                      <div
                        style={{ fontSize: `${fontSize}px` }}
                        className="leading-snug font-medium text-[var(--fg)]"
                      >
                        {enNodes}
                      </div>
                      <div className="text-base sm:text-lg text-[var(--fg-muted)] leading-relaxed">
                        {s.zh}
                      </div>
                    </>
                  )}
                  {effMode === 'zh-en' && (
                    <>
                      <div
                        style={{ fontSize: `${fontSize}px` }}
                        className="leading-snug font-medium text-[var(--fg)]"
                      >
                        {s.zh}
                      </div>
                      <div className="text-base sm:text-lg text-[var(--fg-muted)] leading-relaxed">
                        {enNodes}
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
