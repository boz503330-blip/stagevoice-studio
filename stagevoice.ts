export type HostingStyle = 'summit' | 'gala' | 'casual';

export type PrompterMode = 'en' | 'en-zh' | 'zh-en' | 'zh';

export type TtsEnginePref = 'auto' | 'elevenlabs' | 'openai' | 'browser';

export interface ScriptSentence {
  zh: string;
  en: string;
  annotated: string;
  cue?: string;
  tip?: string;
}

export interface EventScript {
  id: string;
  title: string;
  segment: string; // e.g., 开场 / 颁奖 / 嘉宾请出 / 破冰
  style: HostingStyle;
  zhInput: string;
  sentences: ScriptSentence[];
  updatedAt: number;
}

export interface WordInfo {
  word: string;
  ipa: string;
  pos: string;
  zh: string;
  stageTip: string;
  collocations: string[];
}

export interface SavedVocab {
  word: string;
  ipa: string;
  zh: string;
  stageTip: string;
}

export interface SavedPhrase {
  en: string;
  zh: string;
  style: string;
}

export interface NotebookData {
  vocab: SavedVocab[];
  phrases: SavedPhrase[];
}

export interface ClientVoiceConfig {
  openaiModel: 'gpt-4o-mini' | 'gpt-4o';
  openaiVoice: 'ash' | 'onyx' | 'verse' | 'echo' | 'ballad';
  elevenVoice: string;
  ttsEngine: TtsEnginePref;
  browserVoiceName: string;
  // Optional client-side override keys if server env vars are not set yet
  localOpenaiKey?: string;
  localElevenKey?: string;
}

export interface ServerStatus {
  hasOpenAI: boolean;
  hasElevenLabs: boolean;
  requiresPasscode: boolean;
  authenticated: boolean;
}
