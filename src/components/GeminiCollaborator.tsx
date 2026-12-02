import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export interface GroundingSource {
  title: string;
  url: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  modelUsed?: string;
  sources?: GroundingSource[];
}

interface LiveTranscriptLine {
  id: string;
  speaker: 'You' | 'MBG Voice';
  text: string;
}

interface GeminiCollaboratorProps {
  ingredients: string[];
  allergies: string[];
  warnings: string[];
}

const MODEL_OPTIONS = [
  {
    id: 'gemini-4-hydrogen',
    labelEn: 'General + Google Search',
    labelId: 'Umum + Google Search',
    tag: 'gemini-4-hydrogen',
  },
  {
    id: 'gemini-3.1-flash-lite',
    labelEn: 'Fast Check',
    labelId: 'Cek Cepat',
    tag: 'gemini-3.1-flash-lite',
  },
  {
    id: 'gemini-4-argon',
    labelEn: 'Complex Menu Plan',
    labelId: 'Rencana Menu Kompleks',
    tag: 'gemini-4-argon',
  },
  {
    id: 'gemini-4-carbon',
    labelEn: 'Deep Safety Audit',
    labelId: 'Audit Keamanan Mendalam',
    tag: 'gemini-4-carbon',
  },
] as const;

const WELCOME_TEXT = {
  en: 'Ask me about hidden allergens in Indonesian sauces, safe healthy meal ideas using your current plate, or nutrition swaps. Select a Gemini model mode above anytime.',
  id: 'Tanyakan tentang alergen tersembunyi di bumbu Indonesia, ide menu sehat dari piring Anda saat ini, atau pengganti bahan gizi seimbang. Pilih mode model Gemini di atas kapan saja.',
};

function float32ToBase64Pcm16(float32: Float32Array): string {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const float32 = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

export function GeminiCollaborator({
  ingredients,
  allergies,
  warnings,
}: GeminiCollaboratorProps) {
  const { lang } = useLanguage();
  const isId = lang === 'id';

  // Multi-turn Chat State
  const [selectedModel, setSelectedModel] = useState<string>('gemini-4-hydrogen');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      modelUsed: 'gemini-4-hydrogen',
      text: WELCOME_TEXT[lang],
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  // Live Voice Conversation State (gemini-3.8-live)
  const [voiceState, setVoiceState] = useState<'idle' | 'connecting' | 'live'>('idle');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<LiveTranscriptLine[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) => (m.id === 'welcome' ? { ...m, text: WELCOME_TEXT[lang] } : m))
    );
  }, [lang]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, chatLoading]);

  const stopLiveVoice = () => {
    try {
      processorRef.current?.disconnect();
      processorRef.current = null;
    } catch {
      // ignore
    }
    try {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    } catch {
      // ignore
    }
    try {
      if (inputCtxRef.current && inputCtxRef.current.state !== 'closed') {
        void inputCtxRef.current.close();
      }
      inputCtxRef.current = null;
    } catch {
      // ignore
    }
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // ignore
      }
    }
    activeSourcesRef.current.clear();
    try {
      if (outputCtxRef.current && outputCtxRef.current.state !== 'closed') {
        void outputCtxRef.current.close();
      }
      outputCtxRef.current = null;
    } catch {
      // ignore
    }
    try {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.close();
      }
      wsRef.current = null;
    } catch {
      // ignore
    }
    nextStartTimeRef.current = 0;
    setVoiceState('idle');
  };

  useEffect(() => {
    return () => {
      stopLiveVoice();
    };
  }, []);

  const playPcm24kChunk = (base64Audio: string) => {
    const ctx = outputCtxRef.current;
    if (!ctx) return;

    const samples = base64Pcm16ToFloat32(base64Audio);
    if (samples.length === 0) return;

    const audioBuffer = ctx.createBuffer(1, samples.length, 24000);
    audioBuffer.copyToChannel(new Float32Array(samples), 0);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    const startAt = Math.max(now, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + audioBuffer.duration;

    activeSourcesRef.current.add(source);
    source.onended = () => {
      activeSourcesRef.current.delete(source);
    };
  };

  const startLiveVoice = async () => {
    if (voiceState !== 'idle') {
      stopLiveVoice();
      return;
    }

    setVoiceError(null);
    setVoiceState('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const params = new URLSearchParams({
        allergies: allergies.join(', '),
        ingredients: ingredients.join(', '),
        lang,
      });
      const ws = new WebSocket(`${wsProtocol}//${window.location.host}/api/mbg/live?${params.toString()}`);
      wsRef.current = ws;

      ws.onopen = () => {
        const micSource = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        processor.onaudioprocess = (event) => {
          const activeWs = wsRef.current;
          if (!activeWs || activeWs.readyState !== WebSocket.OPEN) return;
          const channelData = event.inputBuffer.getChannelData(0);
          const base64 = float32ToBase64Pcm16(channelData);
          activeWs.send(JSON.stringify({ audio: base64 }));
        };

        micSource.connect(processor);
        processor.connect(inputCtx.destination);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string) as {
            status?: string;
            audio?: string;
            inputTranscript?: string;
            outputTranscript?: string;
            interrupted?: boolean;
            error?: string;
          };

          if (msg.status === 'ready') {
            setVoiceState('live');
            setTranscripts((prev) => [
              ...prev.slice(-8),
              {
                id: `sys-${Date.now()}`,
                speaker: 'MBG Voice',
                text: isId
                  ? 'Terhubung. Silakan berbicara langsung untuk bertanya tentang menu atau langkah memasak.'
                  : 'Connected. Speak naturally to ask about your meal or cooking steps.',
              },
            ]);
          }

          if (msg.error) {
            setVoiceError(msg.error);
            stopLiveVoice();
            return;
          }

          if (msg.interrupted) {
            for (const src of activeSourcesRef.current) {
              try {
                src.stop();
              } catch {
                // ignore
              }
            }
            activeSourcesRef.current.clear();
            if (outputCtxRef.current) {
              nextStartTimeRef.current = outputCtxRef.current.currentTime;
            }
          }

          if (msg.audio) {
            playPcm24kChunk(msg.audio);
          }

          if (msg.inputTranscript) {
            setTranscripts((prev) => [
              ...prev.slice(-10),
              { id: `in-${Date.now()}`, speaker: 'You', text: msg.inputTranscript! },
            ]);
          }

          if (msg.outputTranscript) {
            setTranscripts((prev) => [
              ...prev.slice(-10),
              { id: `out-${Date.now()}`, speaker: 'MBG Voice', text: msg.outputTranscript! },
            ]);
          }
        } catch {
          // ignore malformed frames
        }
      };

      ws.onerror = () => {
        const isVercelHost =
          typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app');
        setVoiceError(
          isVercelHost
            ? isId
              ? 'Suara Langsung real-time (WebSocket) tidak didukung di hosting serverless Vercel. Gunakan Chatbot Gemini di sebelah kiri atau tombol "Bacakan Langkah Ini" di Mode Masak.'
              : 'Real-time Live Voice (WebSocket) is not supported on Vercel serverless hosting. Use the Gemini Chatbot on the left or "Speak Current Step" in Cook Mode.'
            : isId
            ? 'Koneksi WebSocket suara langsung gagal.'
            : 'Live voice WebSocket connection failed.'
        );
        stopLiveVoice();
      };

      ws.onclose = () => {
        stopLiveVoice();
      };
    } catch (err) {
      setVoiceError(
        err instanceof Error
          ? err.message
          : isId
          ? 'Akses mikrofon diperlukan untuk percakapan suara Gemini Live.'
          : 'Microphone access is required for Gemini Live voice conversations.'
      );
      stopLiveVoice();
    }
  };

  const sendChatMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || chatLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setChatInput('');
    setChatLoading(true);
    setChatError(null);

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch('/api/mbg/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: selectedModel,
          messages: apiMessages,
          lang,
          context: {
            ingredients,
            allergies,
            warnings,
          },
        }),
      });

      const data = (await res.json()) as {
        reply?: string;
        modelUsed?: string;
        sources?: GroundingSource[];
        error?: string;
      };

      if (!res.ok) {
        throw new Error(
          data.error || (isId ? 'Obrolan Gemini gagal.' : 'Gemini chat failed.')
        );
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `model-${Date.now()}`,
          role: 'model',
          text:
            data.reply ||
            (isId ? 'Belum ada teks balasan yang diterima.' : 'No response text received.'),
          modelUsed: data.modelUsed || selectedModel,
          sources: Array.isArray(data.sources) ? data.sources : [],
        },
      ]);
    } catch (err) {
      setChatError(
        err instanceof Error
          ? err.message
          : isId
          ? 'Tidak dapat mengirim pesan obrolan.'
          : 'Unable to send chat message.'
      );
    } finally {
      setChatLoading(false);
    }
  };

  const handleChatSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendChatMessage(chatInput);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Multi-Turn Gemini Kitchen Chatbot (7 cols) */}
      <div className="lg:col-span-7 rounded-[24px] bg-[#FFF8F0] border border-[#1F2933]/15 p-5 sm:p-6 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#2F8F5B] flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {isId ? 'Chatbot Dapur Multi-Giliran Gemini' : 'Multi-Turn Gemini Kitchen Chatbot'}
                </span>
              </p>
              <h3 className="font-display text-lg sm:text-xl font-bold text-[#14281D] mt-0.5">
                {isId
                  ? 'Tanya soal peringatan, pengganti bahan & rencana menu sehat'
                  : 'Ask about warnings, swaps & healthy meal planning'}
              </h3>
            </div>

            <button
              type="button"
              onClick={() => {
                setMessages([messages[0]]);
                setChatError(null);
              }}
              aria-label={isId ? 'Bersihkan riwayat obrolan' : 'Clear chat history'}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-[#1F2933]/15 text-xs font-semibold text-[#52606D] hover:text-[#1F2933] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isId ? 'Bersihkan' : 'Clear'}</span>
            </button>
          </div>

          {/* Model Mode Selector */}
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label={isId ? 'Pilih mode model Gemini' : 'Select Gemini model mode'}
          >
            {MODEL_OPTIONS.map((opt) => {
              const active = selectedModel === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedModel(opt.id)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#14281D] text-white border-[#14281D]'
                      : 'bg-white text-[#52606D] border-[#1F2933]/15 hover:text-[#1F2933]'
                  }`}
                >
                  {isId ? opt.labelId : opt.labelEn}
                </button>
              );
            })}
          </div>

          {/* Scrollable Message Thread */}
          <div className="bg-white rounded-2xl border border-[#1F2933]/10 p-4 h-[280px] overflow-y-auto space-y-3">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-[#2F8F5B] text-white'
                        : 'bg-[#FFF8F0] text-[#1F2933] border border-[#1F2933]/10'
                    }`}
                  >
                    {!isUser && msg.modelUsed && (
                      <p className="text-[11px] font-mono font-semibold text-[#2F8F5B] mb-1">
                        {msg.modelUsed}
                      </p>
                    )}
                    <p className="whitespace-pre-wrap">{msg.text}</p>

                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-[#1F2933]/10 flex flex-wrap gap-1.5">
                        {msg.sources.map((src) => (
                          <a
                            key={src.url}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded-lg bg-white border border-[#1F2933]/15 text-[11px] font-medium text-[#1F2933] hover:text-[#2F8F5B] inline-flex items-center gap-1"
                          >
                            <span className="truncate max-w-[160px]">{src.title}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {chatLoading && (
              <div className="flex items-center gap-2 text-xs text-[#52606D] px-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#2F8F5B]" aria-hidden="true" />
                <span>
                  {isId ? `Berpikir dengan ${selectedModel}...` : `Thinking with ${selectedModel}...`}
                </span>
              </div>
            )}
            <div ref={threadEndRef} />
          </div>
        </div>

        <div className="space-y-2.5">
          {chatError && (
            <p role="alert" className="text-xs font-medium text-[#C83E3B]">
              {chatError}
            </p>
          )}

          {/* Quick Contextual Prompts */}
          <div className="flex flex-wrap gap-1.5">
            {(isId
              ? [
                  'Sarankan makan malam sehat dari bahan aman di piring saya',
                  'Apa alergen tersembunyi di kecap manis & terasi?',
                  'Susun rencana menu 2 hari yang bebas alergi keluarga kami',
                ]
              : [
                  'Suggest a healthy dinner using my safe plate items',
                  'What hidden allergens are in kecap manis & terasi?',
                  'Plan a 2-day menu avoiding our active allergies',
                ]
            ).map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void sendChatMessage(prompt)}
                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white border border-[#1F2933]/15 text-xs text-[#52606D] hover:text-[#14281D] hover:border-[#2F8F5B] transition-colors cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form onSubmit={handleChatSubmit} className="flex gap-2">
            <label htmlFor="mbg-chatbot-input" className="sr-only">
              {isId ? 'Mengobrol dengan Asisten Gemini MBG' : 'Chat with MBG Gemini Assistant'}
            </label>
            <input
              id="mbg-chatbot-input"
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={isId ? 'Ajukan pertanyaan lanjutan...' : 'Ask a follow-up question...'}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl border border-[#1F2933]/20 bg-white text-sm text-[#1F2933] placeholder:text-[#52606D]"
            />
            <button
              type="submit"
              disabled={chatLoading || !chatInput.trim()}
              aria-label={isId ? 'Kirim pesan obrolan' : 'Send chat message'}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#2F8F5B] text-white text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-[#257449] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{isId ? 'Kirim' : 'Send'}</span>
            </button>
          </form>
        </div>
      </div>

      {/* Real-Time Voice Conversations via Gemini Live API (5 cols) */}
      <div className="lg:col-span-5 rounded-[24px] bg-[#14281D] text-white p-5 sm:p-6 flex flex-col justify-between gap-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#FFD166] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {isId
                  ? 'Suara Langsung Gemini · gemini-3.8-live'
                  : 'Gemini Live Voice · gemini-3.8-live'}
              </span>
            </p>
            <span className="font-mono text-xs text-white/75">
              {voiceState === 'live'
                ? isId
                  ? 'Audio Langsung Aktif'
                  : 'Live Audio Active'
                : voiceState === 'connecting'
                ? isId
                  ? 'Menghubungkan...'
                  : 'Connecting...'
                : isId
                ? 'Siaga'
                : 'Standby'}
            </span>
          </div>

          <h3 className="font-display text-lg sm:text-xl font-bold text-white">
            {isId
              ? 'Percakapan Suara Dapur Bebas Tangan'
              : 'Hands-Free Kitchen Voice Conversation'}
          </h3>
          <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
            {isId
              ? 'Dirancang untuk skenario tangan basah Ibu Sulastri di depan kompor: berbicara langsung untuk mengecek bahan, meminta pengganti bebas alergi, atau mendengar panduan langkah demi langkah secara real time.'
              : 'Built for Ibu Sulastri’s wet-hands stove scenario: speak naturally to check ingredients, ask for allergy-safe swaps, or hear step-by-step guidance in real time.'}
          </p>

          {/* Live Transcript Log */}
          <div className="rounded-2xl bg-white/10 border border-white/15 p-4 h-[210px] overflow-y-auto space-y-2.5 text-xs">
            {transcripts.length === 0 ? (
              <p className="text-white/65 leading-relaxed">
                {isId
                  ? 'Ketuk “Mulai Percakapan Suara Langsung” di bawah, izinkan akses mikrofon, lalu tanyakan misalnya: “Apakah saya boleh pakai kecap manis jika ada alergi kedelai, dan masakan apa yang cocok sebagai gantinya?”'
                  : 'Tap “Start Live Voice” below, allow microphone access, and ask something like: “Can I use kecap manis if someone has a soy allergy, and what can I cook instead?”'}
              </p>
            ) : (
              transcripts.map((line) => (
                <div key={line.id} className="leading-relaxed">
                  <span
                    className={`font-semibold ${
                      line.speaker === 'You' ? 'text-[#FFD166]' : 'text-[#7CE0A8]'
                    }`}
                  >
                    {line.speaker === 'You'
                      ? isId
                        ? 'Anda'
                        : 'You'
                      : isId
                      ? 'Suara MBG'
                      : 'MBG Voice'}
                    :{' '}
                  </span>
                  <span className="text-white/90">{line.text}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-3">
          {voiceError && (
            <p role="alert" className="text-xs font-medium text-[#FFD166]">
              {voiceError}
            </p>
          )}

          <button
            type="button"
            onClick={() => void startLiveVoice()}
            disabled={voiceState === 'connecting'}
            className={`w-full min-h-[48px] px-5 py-3 rounded-2xl font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              voiceState === 'live'
                ? 'bg-[#C83E3B] text-white hover:bg-[#ad3230]'
                : 'bg-[#FF8A3D] text-[#1F2933] hover:bg-[#ff9c5c]'
            }`}
          >
            {voiceState === 'connecting' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>
                  {isId ? 'Menghubungkan Suara Langsung...' : 'Connecting Live Voice...'}
                </span>
              </>
            ) : voiceState === 'live' ? (
              <>
                <MicOff className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isId ? 'Akhiri Sesi Suara Langsung' : 'End Live Voice Session'}
                </span>
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isId ? 'Mulai Percakapan Suara Langsung' : 'Start Live Voice Conversation'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
