"use client";

import React, { useEffect, useRef, useState } from "react";
import { MessageCircle, RotateCcw, Send, Sparkles, X } from "lucide-react";

export interface ChatPrefillRequest {
  text: string;
  nonce: number;
}

export interface ChatbotWidgetProps {
  prefill?: ChatPrefillRequest | null;
  openSignal?: number;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "error";
  text: string;
}

export interface QuickChip {
  label: string;
  template: string;
}

export const QUICK_CHIPS: QuickChip[] = [
  {
    label: "Jalan pagi",
    template:
      "Saya [kondisi saya], mau jalan pagi selama [durasi] di [kota/kabupaten, provinsi]. Aman tidak?",
  },
  {
    label: "Anak sekolah",
    template:
      "Anak saya berusia [usia] dan [kondisi anak], mau [aktivitas sekolah] selama [durasi] di [kota/kabupaten, provinsi]. Aman tidak?",
  },
  {
    label: "Kerja luar ruang",
    template:
      "Saya [kondisi saya], bekerja di luar ruangan selama [durasi] di [kota/kabupaten, provinsi]. Apa yang perlu saya lakukan?",
  },
  {
    label: "Olahraga",
    template:
      "Saya [kondisi saya], mau [jenis olahraga] selama [durasi] di [kota/kabupaten, provinsi]. Aman tidak?",
  },
];

const ERROR_TEXT = "Asisten sedang tidak dapat dihubungi saat ini. Silakan coba lagi.";

function createSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `sess-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function createMessageId(): string {
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function ChatbotWidget({
  prefill,
  openSignal,
}: ChatbotWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);

  const sessionIdRef = useRef<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const lastPrefillNonceRef = useRef<number | null>(null);
  const lastOpenSignalRef = useRef<number | undefined>(openSignal);

  if (!sessionIdRef.current) {
    sessionIdRef.current = createSessionId();
  }

  const dismissHint = () => {
    setShowHint(false);
  };

  const openChatPanel = () => {
    setIsOpen(true);
    dismissHint();
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  };

  // Show coachmark on client after mount to avoid hydration mismatch
  useEffect(() => {
    setShowHint(true);
  }, []);

  // Handle external open trigger (e.g., from Header or ChatbotBanner)
  useEffect(() => {
    if (openSignal === undefined || openSignal === lastOpenSignalRef.current) {
      return;
    }
    lastOpenSignalRef.current = openSignal;
    if (openSignal > 0) {
      openChatPanel();
    }
  }, [openSignal]);

  const focusAndSelectFirstPlaceholder = (value: string) => {
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      const match = value.match(/\[[^\]]+\]/);
      if (match && match.index !== undefined) {
        el.setSelectionRange(match.index, match.index + match[0].length);
      } else {
        el.setSelectionRange(value.length, value.length);
      }
    });
  };

  // Handle external prefill (e.g., from CityDetailPanel "Tanya tentang daerah ini")
  useEffect(() => {
    if (!prefill || !prefill.text) return;
    if (lastPrefillNonceRef.current === prefill.nonce) return;
    lastPrefillNonceRef.current = prefill.nonce;

    setIsOpen(true);
    dismissHint();
    setInput(prefill.text);
    focusAndSelectFirstPlaceholder(prefill.text);
  }, [prefill]);

  // Escape key closes panel
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Auto-scroll to latest message
  useEffect(() => {
    if (!isOpen) return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading, isOpen]);

  const handleChipClick = (template: string) => {
    setInput(template);
    focusAndSelectFirstPlaceholder(template);
  };

  const sendMessageToApi = async (textToSend: string, isRetry: boolean) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isLoading) return;

    if (!isRetry) {
      setMessages((prev) => [
        ...prev,
        { id: createMessageId(), role: "user", text: trimmed },
      ]);
      setInput("");
    } else {
      // Remove trailing error bubble before retrying
      setMessages((prev) =>
        prev.length > 0 && prev[prev.length - 1].role === "error"
          ? prev.slice(0, -1)
          : prev
      );
    }

    setLastFailedPrompt(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: trimmed,
          session_id: sessionIdRef.current,
        }),
      });

      if (!response.ok) {
        throw new Error("Request failed");
      }

      const data = (await response.json()) as { reply?: unknown };
      if (typeof data?.reply !== "string" || !data.reply.trim()) {
        throw new Error("Invalid reply");
      }

      setMessages((prev) => [
        ...prev,
        { id: createMessageId(), role: "assistant", text: data.reply as string },
      ]);
    } catch {
      setLastFailedPrompt(trimmed);
      setMessages((prev) => [
        ...prev,
        { id: createMessageId(), role: "error", text: ERROR_TEXT },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessageToApi(input, false);
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessageToApi(input, false);
    }
  };

  return (
    <>
      {!isOpen && (
        <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2">
          {showHint && (
            <div
              role="status"
              className="relative w-[270px] max-w-[calc(100vw-2.5rem)] rounded-2xl border border-[#C6DDF4] bg-white p-3 pr-8 text-left shadow-lg"
            >
              <p className="text-xs font-bold leading-snug text-[#0F294A]">
                Cek keamanan aktivitas luar ruang?
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#3E5C7E]">
                Tanyakan kebutuhan udara sesuai aktivitas &amp; durasi Anda — mulai dari{" "}
                <strong className="font-semibold text-[#1D4E89]">
                  jalan pagi, sekolah, kerja luar ruang, hingga olahraga
                </strong>
                .
              </p>
              <button
                type="button"
                onClick={dismissHint}
                aria-label="Tutup petunjuk"
                className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-md text-[#607D9E] transition hover:bg-[#F3F8FD] hover:text-[#0F294A] focus:outline-none focus:ring-2 focus:ring-[#1D4E89]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span
                aria-hidden="true"
                className="absolute -bottom-1.5 right-7 h-3 w-3 rotate-45 border-b border-r border-[#C6DDF4] bg-white"
              />
            </div>
          )}

          <button
            type="button"
            onClick={openChatPanel}
            className="relative inline-flex items-center gap-2.5 rounded-full bg-[#1D4E89] px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-[#163C6B] focus:outline-none focus:ring-2 focus:ring-[#1D4E89] focus:ring-offset-2"
            aria-label="Buka Tanya NapasAman"
          >
            {showHint && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1 animate-ping rounded-full bg-[#3B82F6]/30 [animation-duration:2.4s]"
              />
            )}
            <MessageCircle className="relative h-5 w-5" aria-hidden="true" />
            <span className="relative">Tanya NapasAman</span>
          </button>
        </div>
      )}

      {isOpen && (
        <section
          role="dialog"
          aria-label="Tanya NapasAman"
          className="fixed inset-x-3 bottom-3 top-14 z-50 flex flex-col overflow-hidden rounded-2xl border border-[#D2E3F4] bg-white shadow-2xl sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[600px] sm:max-h-[calc(100vh-2.5rem)] sm:w-[390px] sm:max-w-[calc(100vw-2rem)]"
        >
          {/* Panel Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[#D2E3F4] bg-[#F3F8FD] px-4 py-3.5">
            <div className="flex items-start gap-2.5">
              <div
                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1D4E89] text-white"
                aria-hidden="true"
              >
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#0F294A]">Tanya NapasAman</h2>
                <p className="text-xs text-[#3E5C7E]">
                  Cek keamanan aktivitas berdasarkan kualitas udara
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#D2E3F4] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F294A] hover:bg-[#EBF3FA] focus:outline-none focus:ring-2 focus:ring-[#1D4E89]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tutup</span>
            </button>
          </div>

          {/* Messages Area */}
          <div className="chat-scroll flex-1 space-y-3 overflow-y-auto bg-[#F8FBFF] p-4">
            {/* Initial Guide Message */}
            <div className="rounded-2xl rounded-tl-sm border border-[#D2E3F4] bg-white p-3.5 text-xs leading-relaxed text-[#0F294A] shadow-2xs">
              <p>
                Halo, saya bisa membantu menilai apakah aktivitas luar ruanganmu aman berdasarkan
                kualitas udara.
              </p>
              <p className="mt-2">Agar jawabannya lebih tepat, ceritakan dengan pola ini:</p>
              <p className="mt-2 rounded-lg bg-[#F3F8FD] px-2.5 py-2 font-semibold text-[#1D4E89]">
                [Kondisi saya] + [rencana aktivitas dan durasi] + [kota/kabupaten, provinsi] +
                [aman tidak?]
              </p>
              <p className="mt-2 text-[#3E5C7E]">
                Contoh: “Saya sedang hamil, mau jalan pagi 30 menit di Kota Surabaya, Jawa Timur.
                Aman tidak?”
              </p>
              <p className="mt-2.5 border-t border-[#E6F0FA] pt-2 text-[11px] text-[#607D9E]">
                Sebutkan kota atau kabupaten beserta provinsinya agar lokasi tidak tertukar dengan
                daerah lain yang namanya sama.
              </p>
            </div>

            {/* Conversation Messages */}
            {messages.map((msg) => {
              if (msg.role === "user") {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-tr-sm bg-[#1D4E89] px-3.5 py-2.5 text-xs leading-relaxed text-white shadow-2xs">
                      {msg.text}
                    </div>
                  </div>
                );
              }

              if (msg.role === "error") {
                return (
                  <div key={msg.id} className="flex justify-start">
                    <div className="max-w-[90%] rounded-2xl rounded-tl-sm border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs leading-relaxed text-red-900">
                      <p>{msg.text}</p>
                      {lastFailedPrompt && (
                        <button
                          type="button"
                          onClick={() => void sendMessageToApi(lastFailedPrompt, true)}
                          disabled={isLoading}
                          className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-800 hover:bg-red-100 disabled:opacity-50"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                          <span>Coba Lagi</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              }

              return (
                <div key={msg.id} className="flex justify-start">
                  <div className="max-w-[90%] whitespace-pre-wrap break-words rounded-2xl rounded-tl-sm border border-[#D2E3F4] bg-white px-3.5 py-2.5 text-xs leading-relaxed text-[#0F294A] shadow-2xs">
                    {msg.text}
                  </div>
                </div>
              );
            })}

            {/* Typing/Loading Indicator */}
            {isLoading && (
              <div className="flex justify-start" aria-live="polite">
                <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-tl-sm border border-[#D2E3F4] bg-white px-3.5 py-2.5 text-xs text-[#3E5C7E]">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#1D4E89] [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#1D4E89] [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#1D4E89]" />
                  <span className="ml-1">Menyiapkan jawaban...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Chips + Input Form */}
          <div className="border-t border-[#D2E3F4] bg-white p-3">
            <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label="Contoh pertanyaan">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => handleChipClick(chip.template)}
                  disabled={isLoading}
                  className="rounded-full border border-[#D2E3F4] bg-[#F3F8FD] px-2.5 py-1 text-[11px] font-medium text-[#1D4E89] transition hover:border-[#8FC2F2] hover:bg-[#E4F0FB] disabled:opacity-50"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex items-end gap-2">
              <label htmlFor="napasaman-chat-input" className="sr-only">
                Tulis pertanyaan tentang kualitas udara dan aktivitas Anda
              </label>
              <textarea
                id="napasaman-chat-input"
                ref={textareaRef}
                rows={3}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleTextareaKeyDown}
                placeholder="Contoh: Saya punya asma, mau jalan pagi 30 menit di Kota Bogor, Jawa Barat. Aman tidak?"
                disabled={isLoading}
                className="min-h-[68px] max-h-32 flex-1 resize-none rounded-xl border border-[#D2E3F4] bg-[#F8FBFF] px-3 py-2 text-xs text-[#0F294A] placeholder:text-[#607D9E] focus:border-[#1D4E89] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#1D4E89] disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-[#1D4E89] px-3.5 text-xs font-semibold text-white transition hover:bg-[#163C6B] disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Kirim pesan"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </section>
      )}
    </>
  );
}
