export type HostingStyle = 'summit' | 'gala' | 'casual';

export type PrompterMode = 'en' | 'en-zh' | 'zh-en' | 'zh';

export type AiProvider = 'auto' | 'doubao' | 'openai';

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
  segment: string;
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
  aiProvider: AiProvider;
  doubaoModel: string;
  openaiModel: 'gpt-4o-mini' | 'gpt-4o';
  openaiVoice: 'ash' | 'onyx' | 'verse' | 'echo' | 'ballad';
  elevenVoice: string;
  ttsEngine: TtsEnginePref;
  browserVoiceName: string;
  localDoubaoKey?: string;
  localOpenaiKey?: string;
  localElevenKey?: string;
}

export interface ServerStatus {
  hasDoubao: boolean;
  defaultDoubaoModel: string;
  hasOpenAI: boolean;
  hasElevenLabs: boolean;
  requiresPasscode: boolean;
  authenticated: boolean;
}
