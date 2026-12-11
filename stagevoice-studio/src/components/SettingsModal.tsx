'use client';

import { useState } from 'react';
import { CheckCircle2, ShieldCheck, X } from 'lucide-react';
import type { ClientVoiceConfig, ServerStatus } from '@/types/stagevoice';

interface SettingsModalProps {
  open: boolean;
  config: ClientVoiceConfig;
  serverStatus: ServerStatus;
  onClose: () => void;
  onSave: (next: ClientVoiceConfig) => void;
}

export default function SettingsModal({
  open,
  config,
  serverStatus,
  onClose,
  onSave,
}: SettingsModalProps) {
  const [draft, setDraft] = useState<ClientVoiceConfig>(config);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h3 className="text-base font-semibold">AI 改写引擎与美式男声设置</h3>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              支持豆包（火山方舟 · 国内推荐）与 OpenAI / ElevenLabs，推荐在 Vercel 环境变量中配置。
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-[var(--hover)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Server Env Status */}
        <div className="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
            <span className="font-medium">服务端环境变量：</span>
          </div>
          <span className="flex items-center gap-1">
            <CheckCircle2
              className={`w-3.5 h-3.5 ${serverStatus.hasDoubao ? 'text-emerald-500' : 'text-[var(--fg-muted)]'}`}
            />
            豆包 {serverStatus.hasDoubao ? '已就绪' : '未配置'}
          </span>
          <span className="flex items-center gap-1">
            <CheckCircle2
              className={`w-3.5 h-3.5 ${serverStatus.hasOpenAI ? 'text-emerald-500' : 'text-[var(--fg-muted)]'}`}
            />
            OpenAI {serverStatus.hasOpenAI ? '已就绪' : '未配置'}
          </span>
          <span className="flex items-center gap-1">
            <CheckCircle2
              className={`w-3.5 h-3.5 ${serverStatus.hasElevenLabs ? 'text-emerald-500' : 'text-[var(--fg-muted)]'}`}
            />
            ElevenLabs {serverStatus.hasElevenLabs ? '已就绪' : '未配置'}
          </span>
        </div>

        <div className="space-y-3.5 text-xs">
          {/* Doubao / Volcengine Ark (China Recommended) */}
          <div className="p-3.5 rounded-xl border border-[var(--accent)]/50 bg-[var(--bg)] space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="font-semibold text-sm">豆包大模型 · 火山方舟（国内推荐）</div>
              <span className="px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-soft-fg)] text-[11px] font-medium">
                改写 + 单词解析
              </span>
            </div>
            <div>
              <label className="block text-[var(--fg-muted)] mb-1">
                豆包模型 ID 或推理接入点（Model ID / ep-...）
              </label>
              <input
                type="text"
                value={draft.doubaoModel}
                onChange={(e) => setDraft({ ...draft, doubaoModel: e.target.value })}
                placeholder={serverStatus.defaultDoubaoModel || 'doubao-1-5-pro-32k-250115'}
                className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] font-mono"
              />
              <p className="mt-1 text-[11px] text-[var(--fg-muted)]">
                填写你在火山方舟开通的模型 ID（如 doubao-1-5-pro-32k-250115、doubao-seed-1-6-250615 或 ep-...）。
              </p>
            </div>
            {!serverStatus.hasDoubao && (
              <div>
                <label className="block text-[var(--fg-muted)] mb-1">
                  本地临时豆包 API Key（ark-...，仅存当前浏览器）
                </label>
                <input
                  type="password"
                  value={draft.localDoubaoKey || ''}
                  onChange={(e) => setDraft({ ...draft, localDoubaoKey: e.target.value })}
                  placeholder="ark-..."
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
                />
              </div>
            )}
          </div>

          {/* OpenAI Settings */}
          <div className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] space-y-2.5">
            <div className="font-semibold text-sm">OpenAI（可选：改写 + gpt-4o-mini-tts 美式男声）</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[var(--fg-muted)] mb-1">改写模型</label>
                <select
                  value={draft.openaiModel}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      openaiModel: e.target.value as ClientVoiceConfig['openaiModel'],
                    })
                  }
                  className="w-full px-2.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
                >
                  <option value="gpt-4o-mini">gpt-4o-mini（快速高性价比）</option>
                  <option value="gpt-4o">gpt-4o（最高地道度）</option>
                </select>
              </div>
              <div>
                <label className="block text-[var(--fg-muted)] mb-1">OpenAI 美式男声</label>
                <select
                  value={draft.openaiVoice}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      openaiVoice: e.target.value as ClientVoiceConfig['openaiVoice'],
                    })
                  }
                  className="w-full px-2.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
                >
                  <option value="ash">Ash · 自信舞台感染力（推荐）</option>
                  <option value="onyx">Onyx · 沉稳磁性播音腔（峰会/晚宴）</option>
                  <option value="verse">Verse · 表现力与张力（盛典）</option>
                  <option value="echo">Echo · 温和清晰（论坛/访谈）</option>
                  <option value="ballad">Ballad · 温暖叙事（走心串词）</option>
                </select>
              </div>
            </div>
            {!serverStatus.hasOpenAI && (
              <div>
                <label className="block text-[var(--fg-muted)] mb-1">
                  本地临时 OpenAI API Key（可选）
                </label>
                <input
                  type="password"
                  value={draft.localOpenaiKey || ''}
                  onChange={(e) => setDraft({ ...draft, localOpenaiKey: e.target.value })}
                  placeholder="sk-..."
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
                />
              </div>
            )}
          </div>

          {/* ElevenLabs Settings */}
          <div className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] space-y-2.5">
            <div className="font-semibold text-sm">ElevenLabs（可选：电影级美式主持男声）</div>
            <div>
              <label className="block text-[var(--fg-muted)] mb-1">美式主持男声预设</label>
              <select
                value={draft.elevenVoice}
                onChange={(e) => setDraft({ ...draft, elevenVoice: e.target.value })}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
              >
                <option value="pNInz6obpgDQGcFmaJgB">Adam · 浑厚大气播音腔（晚宴/典礼）</option>
                <option value="TxGEqnHWrfWFTfGW9XjX">Josh · 自信现代美式男声（科技峰会）</option>
                <option value="nPczCjzI2devNBz1zQrb">Brian · 沉稳权威解说男声（商务论坛）</option>
                <option value="ErXwobaYiN019PkySvjV">Antoni · 温暖亲和男声（轻松访谈）</option>
              </select>
            </div>
            {!serverStatus.hasElevenLabs && (
              <div>
                <label className="block text-[var(--fg-muted)] mb-1">
                  本地临时 ElevenLabs API Key（可选）
                </label>
                <input
                  type="password"
                  value={draft.localElevenKey || ''}
                  onChange={(e) => setDraft({ ...draft, localElevenKey: e.target.value })}
                  placeholder="sk_..."
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
                />
              </div>
            )}
          </div>

          {/* Provider & TTS Engine priority */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[var(--fg-muted)] mb-1 font-medium">文本改写引擎</label>
              <select
                value={draft.aiProvider}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    aiProvider: e.target.value as ClientVoiceConfig['aiProvider'],
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg)]"
              >
                <option value="auto">自动优选（豆包 → OpenAI）</option>
                <option value="doubao">优先使用豆包（火山方舟）</option>
                <option value="openai">优先使用 OpenAI</option>
              </select>
            </div>
            <div>
              <label className="block text-[var(--fg-muted)] mb-1 font-medium">朗读语音引擎</label>
              <select
                value={draft.ttsEngine}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    ttsEngine: e.target.value as ClientVoiceConfig['ttsEngine'],
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg)]"
              >
                <option value="auto">自动优选（云端男声 → 本机音色）</option>
                <option value="elevenlabs">优先使用 ElevenLabs</option>
                <option value="openai">优先使用 OpenAI TTS</option>
                <option value="browser">仅使用本机浏览器音色（零成本）</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
          <button
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg border border-[var(--border)] text-xs font-medium hover:bg-[var(--hover)] cursor-pointer"
          >
            取消
          </button>
          <button
            onClick={() => onSave(draft)}
            className="px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold hover:opacity-90 cursor-pointer"
          >
            保存设置
          </button>
        </div>
      </div>
    </div>
  );
}
