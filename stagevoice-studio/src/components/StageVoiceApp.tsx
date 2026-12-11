'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  FolderOpen,
  Mic,
  Pause,
  Play,
  Plus,
  Repeat,
  Settings,
  SkipBack,
  SkipForward,
  Sparkles,
  Star,
  Trash2,
  Tv,
  Volume2,
  X,
} from 'lucide-react';
import type {
  ClientVoiceConfig,
  EventScript,
  HostingStyle,
  NotebookData,
  ScriptSentence,
  ServerStatus,
  WordInfo,
} from '@/types/stagevoice';
import { INITIAL_NOTEBOOK, INITIAL_SCRIPTS, LOCAL_DICT, STYLE_LABELS } from '@/lib/presets';
import {
  US_MALE_NAMES,
  fetchCloudTtsUrl,
  getRankedEnglishVoices,
  resolveActiveTtsEngine,
} from '@/lib/ttsClient';
import TeleprompterView from './TeleprompterView';
import NotebookView from './NotebookView';
import SettingsModal from './SettingsModal';
import PasscodeModal from './PasscodeModal';

const DEFAULT_CONFIG: ClientVoiceConfig = {
  aiProvider: 'auto',
  doubaoModel: 'doubao-1-5-pro-32k-250115',
  openaiModel: 'gpt-4o-mini',
  openaiVoice: 'ash',
  elevenVoice: 'pNInz6obpgDQGcFmaJgB',
  ttsEngine: 'auto',
  browserVoiceName: '',
  localDoubaoKey: '',
  localOpenaiKey: '',
  localElevenKey: '',
};

const STORAGE_KEYS = {
  scripts: 'sv_next_scripts_v1',
  notebook: 'sv_next_notebook_v1',
  config: 'sv_next_config_v1',
};

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, val: T) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}

export default function StageVoiceApp() {
  const [activeTab, setActiveTab] = useState<'studio' | 'prompter' | 'notebook'>('studio');
  const [scripts, setScripts] = useState<EventScript[]>(INITIAL_SCRIPTS);
  const [activeScriptId, setActiveScriptId] = useState<string>(INITIAL_SCRIPTS[0].id);
  const [libraryOpen, setLibraryOpen] = useState(false);

  const [notebook, setNotebook] = useState<NotebookData>(INITIAL_NOTEBOOK);
  const [config, setConfig] = useState<ClientVoiceConfig>(DEFAULT_CONFIG);
  const [serverStatus, setServerStatus] = useState<ServerStatus>({
    hasDoubao: false,
    defaultDoubaoModel: 'doubao-1-5-pro-32k-250115',
    hasOpenAI: false,
    hasElevenLabs: false,
    requiresPasscode: false,
    authenticated: true,
  });

  // Studio display toggles
  const [showMarks, setShowMarks] = useState(true);
  const [showCues, setShowCues] = useState(true);
  const [showZh, setShowZh] = useState(true);
  const [useStagePauses, setUseStagePauses] = useState(true);

  // Word Inspector state
  const [selectedWord, setSelectedWord] = useState<string>('innovators');
  const [selectedSentenceIdx, setSelectedSentenceIdx] = useState<number>(0);
  const [wordInfo, setWordInfo] = useState<WordInfo | null>({
    word: 'innovators',
    ...LOCAL_DICT.innovators,
  });
  const [wordLoading, setWordLoading] = useState(false);
  const aiWordCacheRef = useRef<Map<string, WordInfo>>(new Map());

  // Audio playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [playingIndex, setPlayingIndex] = useState(-1);
  const [loopMode, setLoopMode] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [playerStatus, setPlayerStatus] = useState('点击任意句子或“全文男声朗读”开始跟读');
  const [browserVoices, setBrowserVoices] = useState<SpeechSynthesisVoice[]>([]);

  // Modals & UI feedback
  const [generating, setGenerating] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Mutable refs for async audio callbacks
  const playSessionRef = useRef(0);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const loopModeRef = useRef(loopMode);
  loopModeRef.current = loopMode;
  const playbackRateRef = useRef(playbackRate);
  playbackRateRef.current = playbackRate;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const activeScript = scripts.find((s) => s.id === activeScriptId) || scripts[0];
  const activeEngine = resolveActiveTtsEngine(config, serverStatus);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const refreshServerStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/status', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as ServerStatus;
        setServerStatus(data);
      }
    } catch {}
  }, []);

  // Hydrate persisted state & server status on mount
  useEffect(() => {
    const savedScripts = safeRead<EventScript[]>(STORAGE_KEYS.scripts, INITIAL_SCRIPTS);
    if (Array.isArray(savedScripts) && savedScripts.length > 0) {
      setScripts(savedScripts);
      setActiveScriptId(savedScripts[0].id);
    }
    setNotebook(safeRead<NotebookData>(STORAGE_KEYS.notebook, INITIAL_NOTEBOOK));
    setConfig({ ...DEFAULT_CONFIG, ...safeRead<Partial<ClientVoiceConfig>>(STORAGE_KEYS.config, {}) });
    refreshServerStatus();

    const loadVoices = () => {
      const ranked = getRankedEnglishVoices();
      if (ranked.length) setBrowserVoices(ranked.slice(0, 18));
    };
    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
      const t = setTimeout(loadVoices, 350);
      return () => clearTimeout(t);
    }
  }, [refreshServerStatus]);

  // Persist scripts & notebook
  useEffect(() => {
    safeWrite(STORAGE_KEYS.scripts, scripts);
  }, [scripts]);

  useEffect(() => {
    safeWrite(STORAGE_KEYS.notebook, notebook);
  }, [notebook]);

  // Update active script helper
  const updateActiveScript = useCallback(
    (patch: Partial<EventScript>) => {
      setScripts((prev) =>
        prev.map((item) =>
          item.id === activeScript.id ? { ...item, ...patch, updatedAt: Date.now() } : item
        )
      );
    },
    [activeScript.id]
  );

  // Stop audio playback cleanly
  const stopPlayback = useCallback(() => {
    playSessionRef.current += 1;
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    isPlayingRef.current = false;
    setPlayerStatus('点击任意句子或“全文男声朗读”开始跟读');
  }, []);

  const pickBrowserVoice = useCallback((): SpeechSynthesisVoice | null => {
    const ranked = getRankedEnglishVoices();
    if (!ranked.length) return null;
    if (config.browserVoiceName) {
      const found = ranked.find((v) => v.name === config.browserVoiceName);
      if (found) return found;
    }
    return ranked[0];
  }, [config.browserVoiceName]);

  const speakBrowserUtterance = useCallback(
    (text: string, session: number, onEnd?: () => void) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        notify('当前浏览器不支持语音合成');
        onEnd?.();
        return;
      }
      window.speechSynthesis.cancel();
      const clean = text.replace(/\*/g, '').replace(/\s*—\s*/g, ', ').trim();
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = 'en-US';
      utter.rate = playbackRateRef.current;
      utter.pitch = 1.0; // Natural undistorted pitch
      const voice = pickBrowserVoice();
      if (voice) utter.voice = voice;
      utter.onend = () => {
        if (session === playSessionRef.current) onEnd?.();
      };
      utter.onerror = () => {
        if (session === playSessionRef.current) onEnd?.();
      };
      window.speechSynthesis.speak(utter);
    },
    [notify, pickBrowserVoice]
  );

  const speakText = useCallback(
    async (text: string, annotated: string, onEnd?: () => void) => {
      const session = playSessionRef.current;
      const engine = resolveActiveTtsEngine(config, serverStatus);

      if (engine === 'elevenlabs' || engine === 'openai') {
        try {
          setPlayerStatus('正在合成美式主持男声音频...');
          const url = await fetchCloudTtsUrl({
            text,
            annotated,
            style: activeScript.style,
            useStagePauses,
            config,
            engine,
          });
          if (session !== playSessionRef.current) return;
          const audio = new Audio(url);
          audio.playbackRate = playbackRateRef.current;
          currentAudioRef.current = audio;
          audio.onended = () => {
            if (session === playSessionRef.current) onEnd?.();
          };
          await audio.play();
          return;
        } catch (err) {
          const msg = err instanceof Error ? err.message : '云端语音暂不可用';
          notify(`${msg}，已回退本机音色`);
        }
      }

      if (useStagePauses && annotated && annotated.includes('//')) {
        const chunks = annotated
          .split('//')
          .map((c) => c.replace(/\*/g, '').replace(/\//g, '').replace(/\s+/g, ' ').trim())
          .filter(Boolean);

        const playChunk = (cIdx: number) => {
          if (session !== playSessionRef.current) return;
          if (cIdx >= chunks.length) {
            onEnd?.();
            return;
          }
          speakBrowserUtterance(chunks[cIdx], session, () => {
            if (session !== playSessionRef.current) return;
            if (cIdx + 1 < chunks.length) {
              setTimeout(() => playChunk(cIdx + 1), Math.round(380 / playbackRateRef.current));
            } else {
              onEnd?.();
            }
          });
        };
        playChunk(0);
        return;
      }

      speakBrowserUtterance(text, session, onEnd);
    },
    [activeScript.style, config, notify, serverStatus, speakBrowserUtterance, useStagePauses]
  );

  const playSentence = useCallback(
    (idx: number, autoAdvance = false) => {
      if (isPlayingRef.current && playingIndex === idx && !autoAdvance) {
        stopPlayback();
        return;
      }
      const list = activeScript.sentences;
      if (idx < 0 || idx >= list.length) {
        stopPlayback();
        return;
      }

      playSessionRef.current += 1;
      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
        currentAudioRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }

      setIsPlaying(true);
      isPlayingRef.current = true;
      setPlayingIndex(idx);

      const s = list[idx];
      setPlayerStatus(`正在朗读第 ${idx + 1} 句：${s.en}`);

      speakText(s.en, s.annotated || '', () => {
        if (!isPlayingRef.current) return;
        if (loopModeRef.current) {
          setTimeout(() => {
            if (isPlayingRef.current) playSentence(idx, true);
          }, 520);
        } else if (autoAdvance && idx + 1 < list.length) {
          setTimeout(() => {
            if (isPlayingRef.current) playSentence(idx + 1, true);
          }, 420);
        } else {
          stopPlayback();
        }
      });
    },
    [activeScript.sentences, playingIndex, speakText, stopPlayback]
  );

  const speakSinglePhrase = useCallback(
    (text: string) => {
      stopPlayback();
      playSessionRef.current += 1;
      speakText(text, '', undefined);
    },
    [speakText, stopPlayback]
  );

  // AI Transcreation handler
  async function handleTranscreate() {
    const zhText = activeScript.zhInput.trim();
    if (!zhText) {
      notify('请先输入中文主持词');
      return;
    }

    const hasDoubao = serverStatus.hasDoubao || Boolean(config.localDoubaoKey?.trim());
    const hasOpenAI = serverStatus.hasOpenAI || Boolean(config.localOpenaiKey?.trim());
    if (!hasDoubao && !hasOpenAI) {
      notify('请先在「设置」或 Vercel 环境变量中配置豆包或 OpenAI API Key');
      setSettingsOpen(true);
      return;
    }

    stopPlayback();
    setGenerating(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (config.localDoubaoKey?.trim()) headers['x-doubao-key'] = config.localDoubaoKey.trim();
      if (config.localOpenaiKey?.trim()) headers['x-openai-key'] = config.localOpenaiKey.trim();

      const res = await fetch('/api/transcreate', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          zhText,
          style: activeScript.style,
          provider: config.aiProvider,
          doubaoModel: config.doubaoModel || serverStatus.defaultDoubaoModel,
          model: config.openaiModel,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setServerStatus((prev) => ({ ...prev, requiresPasscode: true, authenticated: false }));
        return;
      }
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

      updateActiveScript({ sentences: data.sentences as ScriptSentence[] });
      notify(data.provider === 'doubao' ? '豆包已完成美式主持词改写！' : '已改写为地道美式主持词！');
    } catch (err) {
      notify(`改写失败：${err instanceof Error ? err.message : '请稍后重试'}`);
    } finally {
      setGenerating(false);
    }
  }

  // Clickable Word Inspector
  async function handleInspectWord(rawWord: string, sIdx: number) {
    const clean = rawWord.replace(/[^A-Za-z'-]/g, '');
    if (!clean) return;
    const lower = clean.toLowerCase();
    setSelectedWord(lower);
    setSelectedSentenceIdx(sIdx);

    const dictKey = LOCAL_DICT[lower]
      ? lower
      : lower.endsWith('s') && LOCAL_DICT[lower.slice(0, -1)]
        ? lower.slice(0, -1)
        : null;

    if (dictKey) {
      setWordInfo({ word: clean, ...LOCAL_DICT[dictKey] });
      return;
    }

    const cached = aiWordCacheRef.current.get(lower);
    if (cached) {
      setWordInfo(cached);
      return;
    }

    const hasDoubao = serverStatus.hasDoubao || Boolean(config.localDoubaoKey?.trim());
    const hasOpenAI = serverStatus.hasOpenAI || Boolean(config.localOpenaiKey?.trim());
    if (!hasDoubao && !hasOpenAI) {
      setWordInfo({
        word: clean,
        ipa: '点击右侧听美式发音',
        pos: 'word',
        zh: '配置豆包或 OpenAI API Key 后，点击任意生词即可实时解析美式 IPA 音标、连读技巧与主持语境用法。',
        stageTip: '先点击上方「美式发音」跟读两遍，留意重音位置。',
        collocations: [],
      });
      return;
    }

    setWordLoading(true);
    setWordInfo({ word: clean, ipa: '', pos: '...', zh: '正在解析主持语境...', stageTip: '', collocations: [] });

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (config.localDoubaoKey?.trim()) headers['x-doubao-key'] = config.localDoubaoKey.trim();
      if (config.localOpenaiKey?.trim()) headers['x-openai-key'] = config.localOpenaiKey.trim();
      const res = await fetch('/api/word', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          word: clean,
          sentence: activeScript.sentences[sIdx]?.en || '',
          provider: config.aiProvider,
          doubaoModel: config.doubaoModel || serverStatus.defaultDoubaoModel,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.word) {
        aiWordCacheRef.current.set(lower, data as WordInfo);
        setWordInfo(data as WordInfo);
      } else {
        throw new Error(data.error || '解析失败');
      }
    } catch {
      setWordInfo({
        word: clean,
        ipa: '',
        pos: 'word',
        zh: '暂时无法获取 AI 解析，可直接点击发音按钮跟读。',
        stageTip: '',
        collocations: [],
      });
    } finally {
      setWordLoading(false);
    }
  }

  // Event script library actions
  function handleCreateScript() {
    stopPlayback();
    const id = `evt-${Date.now()}`;
    const newItem: EventScript = {
      id,
      title: `新活动场次 ${scripts.length + 1}`,
      segment: '开场白',
      style: 'summit',
      zhInput: '',
      sentences: [],
      updatedAt: Date.now(),
    };
    setScripts((prev) => [newItem, ...prev]);
    setActiveScriptId(id);
    setLibraryOpen(false);
    setActiveTab('studio');
    notify('已新建空白主持稿件');
  }

  function handleDeleteScript(id: string) {
    if (scripts.length <= 1) {
      notify('至少保留 1 份稿件');
      return;
    }
    stopPlayback();
    const next = scripts.filter((s) => s.id !== id);
    setScripts(next);
    if (activeScriptId === id) {
      setActiveScriptId(next[0].id);
    }
    notify('已删除稿件');
  }

  // Notebook actions
  function toggleSaveVocab(info: WordInfo) {
    setNotebook((prev) => {
      const exists = prev.vocab.some((v) => v.word.toLowerCase() === info.word.toLowerCase());
      if (exists) {
        notify(`已移出生词本：${info.word}`);
        return {
          ...prev,
          vocab: prev.vocab.filter((v) => v.word.toLowerCase() !== info.word.toLowerCase()),
        };
      }
      notify(`已收藏单词：${info.word}`);
      return {
        ...prev,
        vocab: [
          { word: info.word, ipa: info.ipa, zh: info.zh, stageTip: info.stageTip },
          ...prev.vocab,
        ],
      };
    });
  }

  function toggleSavePhrase(s: ScriptSentence) {
    setNotebook((prev) => {
      const exists = prev.phrases.some((p) => p.en === s.en);
      if (exists) {
        notify('已移出主持金句本');
        return { ...prev, phrases: prev.phrases.filter((p) => p.en !== s.en) };
      }
      notify('已收藏到主持金句本');
      return {
        ...prev,
        phrases: [{ en: s.en, zh: s.zh, style: STYLE_LABELS[activeScript.style] }, ...prev.phrases],
      };
    });
  }

  function renderInteractiveEnglish(s: ScriptSentence, sIdx: number) {
    const source = showMarks ? s.annotated || s.en : s.en;
    const tokens = source.split(/(\/\/|\/|\s+)/);
    return tokens.map((tok, i) => {
      if (!tok) return null;
      if (/^\s+$/.test(tok)) return <span key={i}>{tok}</span>;
      if (tok === '//' || tok === '/') {
        return showMarks ? (
          <span key={i} className="pause-chip" title={tok === '//' ? '长停顿 / 等掌声' : '短气口'}>
            {tok}
          </span>
        ) : null;
      }
      const isStress = tok.startsWith('*') && tok.endsWith('*') && tok.length > 2;
      const cleanTok = isStress ? tok.slice(1, -1) : tok;
      const match = cleanTok.match(/^([^A-Za-z0-9']*)([A-Za-z0-9'-]+)([^A-Za-z0-9']*)$/);
      if (!match) return <span key={i}>{cleanTok}</span>;
      const [, lead, word, trail] = match;
      const isSelected = selectedWord === word.toLowerCase() && selectedSentenceIdx === sIdx;
      return (
        <span key={i}>
          {lead}
          <span
            onClick={() => handleInspectWord(word, sIdx)}
            className={`word-token ${isStress && showMarks ? 'stress-word' : ''} ${
              isSelected ? 'selected-word' : ''
            }`}
          >
            {word}
          </span>
          {trail}
        </span>
      );
    });
  }

  const totalNotebookCount = notebook.vocab.length + notebook.phrases.length;
  const isWordSaved = wordInfo
    ? notebook.vocab.some((v) => v.word.toLowerCase() === wordInfo.word.toLowerCase())
    : false;
  const hasAnyAi =
    serverStatus.hasDoubao ||
    serverStatus.hasOpenAI ||
    serverStatus.hasElevenLabs ||
    Boolean(config.localDoubaoKey?.trim()) ||
    Boolean(config.localOpenaiKey?.trim()) ||
    Boolean(config.localElevenKey?.trim());

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-[var(--surface)]/95 backdrop-blur-xs border-b border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => setLibraryOpen(true)}
              className="p-2 rounded-lg border border-[var(--border)] hover:bg-[var(--hover)] cursor-pointer flex items-center gap-1.5 text-xs font-medium"
              title="切换或新建活动场次稿件"
            >
              <FolderOpen className="w-4 h-4 text-[var(--accent)]" />
              <span className="hidden md:inline max-w-[140px] truncate">{activeScript.title}</span>
            </button>
            <div className="hidden sm:flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center">
                <Mic className="w-4 h-4" />
              </div>
              <span className="font-semibold text-sm tracking-tight">StageVoice</span>
            </div>
          </div>

          <nav className="flex items-center gap-1 overflow-x-auto whitespace-nowrap">
            <button
              onClick={() => setActiveTab('studio')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer transition ${
                activeTab === 'studio'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--fg-muted)] hover:bg-[var(--hover)]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>主持工作台</span>
            </button>
            <button
              onClick={() => setActiveTab('prompter')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer transition ${
                activeTab === 'prompter'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--fg-muted)] hover:bg-[var(--hover)]'
              }`}
            >
              <Tv className="w-3.5 h-3.5" />
              <span>提词器彩排</span>
            </button>
            <button
              onClick={() => setActiveTab('notebook')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer transition ${
                activeTab === 'notebook'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--fg-muted)] hover:bg-[var(--hover)]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>词句本</span>
              <span className="px-1.5 py-0.5 rounded-full text-[11px] bg-black/10 dark:bg-white/15">
                {totalNotebookCount}
              </span>
            </button>
          </nav>

          <button
            onClick={() => setSettingsOpen(true)}
            className="shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--hover)] text-xs font-medium cursor-pointer"
          >
            <span
              className={`w-2 h-2 rounded-full ${hasAnyAi ? 'bg-emerald-500' : 'bg-amber-500'}`}
            />
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{hasAnyAi ? '音色与 AI' : '配置 API'}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 pb-28">
        {activeTab === 'studio' && (
          <div className="space-y-5">
            {/* Script Editor & Style Card */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
                  <input
                    value={activeScript.title}
                    onChange={(e) => updateActiveScript({ title: e.target.value })}
                    className="text-base font-semibold bg-transparent border-b border-transparent hover:border-[var(--border)] focus:border-[var(--accent)] focus:outline-none px-0.5 py-0.5 min-w-[160px]"
                    aria-label="活动名称"
                  />
                  <input
                    value={activeScript.segment}
                    onChange={(e) => updateActiveScript({ segment: e.target.value })}
                    className="text-xs px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-soft-fg)] font-medium w-24 text-center focus:outline-none"
                    aria-label="环节名称"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setLibraryOpen(true)}
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--hover)] text-xs font-medium cursor-pointer"
                  >
                    切换活动 ({scripts.length})
                  </button>
                  <button
                    onClick={handleCreateScript}
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--hover)] text-xs font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>新建稿件</span>
                  </button>
                </div>
              </div>

              <textarea
                rows={3}
                value={activeScript.zhInput}
                onChange={(e) => updateActiveScript({ zhInput: e.target.value })}
                placeholder="在这里粘贴你的中文主持词，例如：各位来宾晚上好，欢迎来到2026全球创新峰会..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[var(--accent)] resize-y"
              />

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-[var(--fg-muted)] font-medium">主持风格：</span>
                  {(['summit', 'gala', 'casual'] as HostingStyle[]).map((st) => (
                    <button
                      key={st}
                      onClick={() => updateActiveScript({ style: st })}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                        activeScript.style === st
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                          : 'bg-[var(--bg)] text-[var(--fg)] border-[var(--border)] hover:bg-[var(--hover)]'
                      }`}
                    >
                      {STYLE_LABELS[st]}
                    </button>
                  ))}
                </div>

                <button
                  onClick={handleTranscreate}
                  disabled={generating}
                  className="px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
                  <span>{generating ? '正在本土化改写...' : '改写为地道美式主持词'}</span>
                </button>
              </div>
            </div>

            {/* Main Split: Annotated Script + Word Inspector */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
                <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold">美式主持逐句稿</h2>
                    <span className="px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-soft-fg)] text-xs font-medium">
                      {STYLE_LABELS[activeScript.style]}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <label className="flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showMarks}
                        onChange={(e) => setShowMarks(e.target.checked)}
                        className="accent-[var(--accent)]"
                      />
                      <span>停顿 / 重音</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showCues}
                        onChange={(e) => setShowCues(e.target.checked)}
                        className="accent-[var(--accent)]"
                      />
                      <span>舞台提示</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showZh}
                        onChange={(e) => setShowZh(e.target.checked)}
                        className="accent-[var(--accent)]"
                      />
                      <span>中文对照</span>
                    </label>
                  </div>
                </div>

                {activeScript.sentences.length === 0 ? (
                  <div className="p-10 text-center space-y-2">
                    <p className="text-sm font-medium">还没有生成美式主持词</p>
                    <p className="text-xs text-[var(--fg-muted)]">
                      在上方输入中文主持词并点击「改写为地道美式主持词」，即可生成带重音、气口和舞台提示的双语台本。
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {activeScript.sentences.map((s, idx) => {
                      const activePlay = isPlaying && playingIndex === idx;
                      const saved = notebook.phrases.some((p) => p.en === s.en);
                      return (
                        <div
                          key={idx}
                          className={`p-4 sm:p-5 border-l-4 transition ${
                            activePlay
                              ? 'border-l-[var(--accent)] bg-[var(--hover)]'
                              : 'border-l-transparent'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-[var(--fg-muted)]">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              {showCues && s.cue && (
                                <span className="px-2 py-0.5 rounded-full text-xs bg-[var(--accent-soft)] text-[var(--accent-soft-fg)] font-medium">
                                  {s.cue}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => playSentence(idx, false)}
                                className="px-2.5 py-1 rounded-md border border-[var(--border)] hover:bg-[var(--hover)] text-xs font-medium flex items-center gap-1 cursor-pointer"
                              >
                                {activePlay ? (
                                  <Pause className="w-3 h-3" />
                                ) : (
                                  <Play className="w-3 h-3" />
                                )}
                                <span>{activePlay ? '朗读中' : '朗读'}</span>
                              </button>
                              <button
                                onClick={() => {
                                  setLoopMode(true);
                                  loopModeRef.current = true;
                                  playSentence(idx, false);
                                  notify(`已开启第 ${idx + 1} 句单句循环跟读`);
                                }}
                                title="单句循环跟读"
                                className="p-1.5 rounded-md border border-[var(--border)] hover:bg-[var(--hover)] cursor-pointer"
                              >
                                <Repeat className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => toggleSavePhrase(s)}
                                title={saved ? '移出金句本' : '收藏到金句本'}
                                className="p-1.5 rounded-md border border-[var(--border)] hover:bg-[var(--hover)] cursor-pointer"
                              >
                                <Star
                                  className={`w-3.5 h-3.5 ${
                                    saved ? 'fill-[var(--accent)] text-[var(--accent)]' : ''
                                  }`}
                                />
                              </button>
                            </div>
                          </div>

                          <div className="text-base sm:text-[17px] leading-relaxed text-[var(--fg)]">
                            {renderInteractiveEnglish(s, idx)}
                          </div>

                          {showZh && (
                            <div className="mt-2 text-xs sm:text-sm text-[var(--fg-muted)]">
                              {s.zh}
                            </div>
                          )}

                          {s.tip && (
                            <div className="mt-2.5 text-xs text-[var(--fg-muted)] bg-[var(--bg)] border border-[var(--border-subtle)] rounded-lg px-3 py-2">
                              <span className="font-semibold text-[var(--fg)]">主持贴士：</span>
                              {s.tip}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Word Inspector */}
              <aside className="lg:col-span-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 lg:sticky lg:top-20 space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                  <h2 className="text-sm font-semibold">单词与主持语境解析</h2>
                  <span className="text-xs text-[var(--fg-muted)]">点击稿件单词触发</span>
                </div>

                {wordInfo ? (
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xl font-bold tracking-tight">{wordInfo.word}</div>
                        <div className="flex items-center gap-2 mt-1 text-xs">
                          <span className="px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] font-mono">
                            {wordInfo.pos}
                          </span>
                          <span className="font-mono text-[var(--fg-muted)]">{wordInfo.ipa}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => speakSinglePhrase(wordInfo.word)}
                        className="shrink-0 px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-medium hover:opacity-90 flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>美式发音</span>
                      </button>
                    </div>

                    <div className="p-3 rounded-lg bg-[var(--bg)] border border-[var(--border-subtle)] space-y-1">
                      <div className="text-xs font-semibold text-[var(--fg-muted)]">主持语境释义</div>
                      <div className="text-sm text-[var(--fg)]">
                        {wordLoading ? '正在解析美式音标与语境...' : wordInfo.zh}
                      </div>
                    </div>

                    {wordInfo.stageTip && (
                      <div className="p-3 rounded-lg bg-[var(--bg)] border border-[var(--border-subtle)] space-y-1">
                        <div className="text-xs font-semibold text-[var(--fg-muted)]">
                          发音与舞台表现提示
                        </div>
                        <div className="text-xs leading-relaxed text-[var(--fg)]">
                          {wordInfo.stageTip}
                        </div>
                      </div>
                    )}

                    {wordInfo.collocations.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-xs font-semibold text-[var(--fg-muted)]">
                          地道主持搭配
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {wordInfo.collocations.map((col, idx) => (
                            <button
                              key={idx}
                              onClick={() => speakSinglePhrase(col)}
                              className="px-2.5 py-1 rounded-md bg-[var(--surface-subtle)] hover:bg-[var(--hover)] text-xs flex items-center gap-1 cursor-pointer"
                            >
                              <Volume2 className="w-3 h-3 text-[var(--accent)]" />
                              <span>{col}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <button
                      onClick={() => toggleSaveVocab(wordInfo)}
                      className="w-full py-2 rounded-lg border border-[var(--border)] hover:bg-[var(--hover)] text-xs font-medium cursor-pointer transition"
                    >
                      {isWordSaved ? '✓ 已在生词本中（点击移出）' : '+ 加入生词本'}
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-[var(--fg-muted)]">
                    点击左侧任意英文单词，即可查看美式音标、发音技巧和主持搭配。
                  </p>
                )}
              </aside>
            </div>
          </div>
        )}

        {activeTab === 'prompter' && (
          <TeleprompterView
            sentences={activeScript.sentences}
            onPlaySentence={(idx) => playSentence(idx, false)}
            onNotify={notify}
          />
        )}

        {activeTab === 'notebook' && (
          <NotebookView
            notebook={notebook}
            onSpeak={speakSinglePhrase}
            onRemoveVocab={(idx) =>
              setNotebook((prev) => ({
                ...prev,
                vocab: prev.vocab.filter((_, i) => i !== idx),
              }))
            }
            onRemovePhrase={(idx) =>
              setNotebook((prev) => ({
                ...prev,
                phrases: prev.phrases.filter((_, i) => i !== idx),
              }))
            }
            onNotify={notify}
          />
        )}
      </main>

      {/* Sticky Audio Practice Bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 bg-[var(--surface)]/95 backdrop-blur-xs border-t border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => playSentence(Math.max(0, playingIndex - 1), !loopMode)}
              className="w-8 h-8 rounded-lg border border-[var(--border)] hover:bg-[var(--hover)] flex items-center justify-center cursor-pointer"
              title="上一句"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                if (isPlaying) stopPlayback();
                else playSentence(playingIndex >= 0 ? playingIndex : 0, true);
              }}
              className="px-3.5 h-8 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? '暂停朗读' : '全文男声朗读'}</span>
            </button>
            <button
              onClick={() =>
                playSentence(
                  Math.min(activeScript.sentences.length - 1, playingIndex + 1),
                  !loopMode
                )
              }
              className="w-8 h-8 rounded-lg border border-[var(--border)] hover:bg-[var(--hover)] flex items-center justify-center cursor-pointer"
              title="下一句"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                setLoopMode((v) => {
                  notify(!v ? '单句循环跟读：已开启' : '单句循环跟读：已关闭');
                  return !v;
                });
              }}
              className={`px-2.5 h-8 rounded-lg border text-xs font-medium flex items-center gap-1 cursor-pointer transition ${
                loopMode
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                  : 'border-[var(--border)] hover:bg-[var(--hover)]'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">循环</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-[var(--fg-muted)] min-w-0 flex-1 justify-center">
            <span className="px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-soft-fg)] font-medium shrink-0">
              {activeEngine === 'elevenlabs'
                ? 'ElevenLabs 男声'
                : activeEngine === 'openai'
                  ? `OpenAI (${config.openaiVoice})`
                  : '本机音色'}
            </span>

            {activeEngine === 'browser' && browserVoices.length > 0 && (
              <select
                value={config.browserVoiceName || browserVoices[0]?.name || ''}
                onChange={(e) => {
                  const next = { ...config, browserVoiceName: e.target.value };
                  setConfig(next);
                  safeWrite(STORAGE_KEYS.config, next);
                  stopPlayback();
                  playSessionRef.current += 1;
                  speakBrowserUtterance(
                    'Good evening, ladies and gentlemen! Welcome to the stage.',
                    playSessionRef.current
                  );
                }}
                className="max-w-[160px] sm:max-w-[210px] px-2 py-1 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] text-xs truncate cursor-pointer"
              >
                {browserVoices.map((v, idx) => {
                  const tag = idx === 0 ? '★ ' : US_MALE_NAMES.test(v.name) ? '男声 · ' : '';
                  const clean =
                    v.name
                      .replace(/Microsoft |Online \(Natural\) - English \(United States\)/g, '')
                      .trim() || v.name;
                  return (
                    <option key={v.name} value={v.name}>
                      {tag + clean}
                    </option>
                  );
                })}
              </select>
            )}

            <label className="hidden lg:flex items-center gap-1 cursor-pointer select-none text-[var(--fg)] shrink-0">
              <input
                type="checkbox"
                checked={useStagePauses}
                onChange={(e) => setUseStagePauses(e.target.checked)}
                className="accent-[var(--accent)]"
              />
              <span>主持气口</span>
            </label>

            <span className="hidden xl:inline truncate">{playerStatus}</span>
          </div>

          <div className="flex items-center gap-1 text-xs">
            {[0.75, 0.9, 1.0, 1.15].map((r) => (
              <button
                key={r}
                onClick={() => {
                  setPlaybackRate(r);
                  if (currentAudioRef.current) currentAudioRef.current.playbackRate = r;
                }}
                className={`px-2 py-1 rounded-md border cursor-pointer transition ${
                  playbackRate === r
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                    : 'border-[var(--border)] hover:bg-[var(--hover)]'
                }`}
              >
                {r}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Multi-Event Script Library Drawer */}
      {libraryOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/45" onClick={() => setLibraryOpen(false)} />
          <div className="relative z-10 w-80 max-w-[85vw] bg-[var(--surface)] border-r border-[var(--border)] h-full p-4 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h3 className="text-sm font-semibold">活动稿件库</h3>
                <p className="text-xs text-[var(--fg-muted)]">按场次与环节管理你的主持词</p>
              </div>
              <button
                onClick={() => setLibraryOpen(false)}
                className="p-1.5 rounded-md hover:bg-[var(--hover)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={handleCreateScript}
              className="w-full py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>新建活动 / 环节稿件</span>
            </button>

            <div className="flex-1 overflow-y-auto space-y-2">
              {scripts.map((sc) => {
                const active = sc.id === activeScript.id;
                return (
                  <div
                    key={sc.id}
                    onClick={() => {
                      stopPlayback();
                      setActiveScriptId(sc.id);
                      setLibraryOpen(false);
                    }}
                    className={`p-3 rounded-xl border cursor-pointer transition ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]/40'
                        : 'border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--hover)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{sc.title}</div>
                        <div className="flex items-center gap-1.5 mt-1 text-[11px] text-[var(--fg-muted)]">
                          <span>{sc.segment}</span>
                          <span>·</span>
                          <span>{sc.sentences.length} 句</span>
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteScript(sc.id);
                        }}
                        className="p-1 rounded hover:bg-[var(--hover)] text-[var(--fg-muted)] cursor-pointer"
                        title="删除稿件"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <SettingsModal
        open={settingsOpen}
        config={config}
        serverStatus={serverStatus}
        onClose={() => setSettingsOpen(false)}
        onSave={(next) => {
          setConfig(next);
          safeWrite(STORAGE_KEYS.config, next);
          setSettingsOpen(false);
          notify('设置已保存');
        }}
      />

      <PasscodeModal
        open={serverStatus.requiresPasscode && !serverStatus.authenticated}
        onUnlocked={() => {
          setServerStatus((prev) => ({ ...prev, authenticated: true }));
          notify('验证成功，欢迎使用 StageVoice Studio');
        }}
      />

      {/* Toast */}
      {toast && (
        <div className="fixed top-16 right-4 z-50 px-4 py-2.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
