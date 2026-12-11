'use client';

import { useState } from 'react';
import { Copy, Trash2, Volume2 } from 'lucide-react';
import type { NotebookData } from '@/types/stagevoice';

interface NotebookViewProps {
  notebook: NotebookData;
  onSpeak: (text: string) => void;
  onRemoveVocab: (idx: number) => void;
  onRemovePhrase: (idx: number) => void;
  onNotify: (msg: string) => void;
}

export default function NotebookView({
  notebook,
  onSpeak,
  onRemoveVocab,
  onRemovePhrase,
  onNotify,
}: NotebookViewProps) {
  const [subTab, setSubTab] = useState<'vocab' | 'phrases'>('vocab');

  async function handleCopyMarkdown() {
    const lines = ['# StageVoice 英文主持词句本', '', '## 生词本'];
    notebook.vocab.forEach((v) => lines.push(`- **${v.word}** \`${v.ipa}\` — ${v.zh}`));
    lines.push('', '## 主持金句');
    notebook.phrases.forEach((p) => lines.push(`- **${p.en}**\n  ${p.zh}`));
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      onNotify('已复制全部词句为 Markdown');
    } catch {
      onNotify('复制失败，请检查剪贴板权限');
    }
  }

  return (
    <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSubTab('vocab')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition ${
              subTab === 'vocab'
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'bg-[var(--surface-subtle)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
            }`}
          >
            生词本 ({notebook.vocab.length})
          </button>
          <button
            onClick={() => setSubTab('phrases')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition ${
              subTab === 'phrases'
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'bg-[var(--surface-subtle)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
            }`}
          >
            主持金句 ({notebook.phrases.length})
          </button>
        </div>

        <button
          onClick={handleCopyMarkdown}
          className="px-3 py-1.5 rounded-md border border-[var(--border)] hover:bg-[var(--hover)] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
        >
          <Copy className="w-3.5 h-3.5" />
          <span>复制为 Markdown</span>
        </button>
      </div>

      {subTab === 'vocab' ? (
        notebook.vocab.length === 0 ? (
          <div className="text-center py-12 text-xs text-[var(--fg-muted)]">
            还没有收藏单词，在主持工作台点击任意英文单词即可加入生词本。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {notebook.vocab.map((v, i) => (
              <div
                key={`${v.word}-${i}`}
                className="p-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <span className="font-bold text-base">{v.word}</span>
                    <span className="font-mono text-xs text-[var(--fg-muted)]">{v.ipa}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onSpeak(v.word)}
                      className="p-1.5 rounded-md border border-[var(--border)] hover:bg-[var(--hover)] cursor-pointer"
                      title="朗读发音"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onRemoveVocab(i)}
                      className="p-1.5 rounded-md border border-[var(--border)] hover:bg-[var(--hover)] text-[var(--fg-muted)] cursor-pointer"
                      title="删除"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="text-xs text-[var(--fg)]">{v.zh}</div>
                {v.stageTip && (
                  <div className="text-xs text-[var(--fg-muted)] leading-relaxed">{v.stageTip}</div>
                )}
              </div>
            ))}
          </div>
        )
      ) : notebook.phrases.length === 0 ? (
        <div className="text-center py-12 text-xs text-[var(--fg-muted)]">
          还没有收藏主持金句，点击工作台任意句子右上角的星标即可收藏。
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {notebook.phrases.map((p, i) => (
            <div
              key={i}
              className="p-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-soft-fg)] text-xs font-medium">
                  {p.style || '主持金句'}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => onSpeak(p.en)}
                    className="px-2 py-1 rounded-md border border-[var(--border)] hover:bg-[var(--hover)] text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>朗读</span>
                  </button>
                  <button
                    onClick={() => onRemovePhrase(i)}
                    className="p-1.5 rounded-md border border-[var(--border)] hover:bg-[var(--hover)] text-[var(--fg-muted)] cursor-pointer"
                    title="删除"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="text-sm font-medium text-[var(--fg)] leading-relaxed">{p.en}</div>
              <div className="text-xs text-[var(--fg-muted)]">{p.zh}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
