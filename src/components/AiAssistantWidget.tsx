import {
  useState,
  useEffect,
  useRef,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  Sparkles,
  X,
  Send,
  Loader2,
  RotateCcw,
  MessageCircle,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import {
  BRAND_ASSETS,
  buildWhatsAppUrl,
  type PageRoute,
} from '../data/siteContent';
import { buildApiUrl } from '../lib/apiConfig';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface AiAssistantWidgetProps {
  onNavigate: (route: PageRoute, sectionId?: string) => void;
}

const QUICK_QUESTIONS = [
  'Quels services proposez-vous ?',
  'Comment obtenir un devis gratuit ?',
  'Travaillez-vous sur Sage et E-Tax ?',
];

const WELCOME_MESSAGE =
  "Bonjour ! Je suis l'assistant virtuel de TOG Consult. Posez-moi vos questions sur nos services (comptabilité Sage, paie, DSF, ONG, audit), nos outils ou nos modalités d'accompagnement à N'Djamena.";

function renderInlineBold(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-${idx}`} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={`${keyPrefix}-${idx}`}>{part}</span>;
  });
}

function renderFormattedReply(content: string): ReactNode {
  const blocks = content
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="flex flex-col gap-2">
      {blocks.map((block, bIdx) => {
        const lines = block
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
        const isList =
          lines.length > 0 &&
          lines.every((l) => l.startsWith('- ') || l.startsWith('* '));

        if (isList) {
          return (
            <ul key={bIdx} className="list-disc pl-4 flex flex-col gap-1">
              {lines.map((line, lIdx) => (
                <li key={lIdx} className="text-pretty">
                  {renderInlineBold(line.slice(2).trim(), `li-${bIdx}-${lIdx}`)}
                </li>
              ))}
            </ul>
          );
        }

        return (
          <p key={bIdx} className="text-pretty whitespace-pre-line">
            {renderInlineBold(block, `p-${bIdx}`)}
          </p>
        );
      })}
    </div>
  );
}

export function AiAssistantWidget({ onNavigate }: AiAssistantWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, messages, isLoading]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const sendQuestion = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const nextHistory = [...messages, userMsg].slice(-12);
    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setErrorMessage(null);
    setIsLoading(true);

    try {
      const response = await fetch(buildApiUrl('/api/assistant'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream, application/json',
        },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const contentType = response.headers.get('content-type') || '';

      if (!response.ok || !contentType.includes('text/event-stream')) {
        let payload: { reply?: string; error?: string } = {};
        try {
          payload = await response.json();
        } catch {
          payload = {};
        }

        if (!response.ok || !payload.reply) {
          setErrorMessage(
            payload.error ||
              "L'assistant est momentanément indisponible. Vous pouvez nous écrire sur WhatsApp ou via la page Contact.",
          );
          return;
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: payload.reply!,
          },
        ]);
        return;
      }

      if (!response.body) {
        setErrorMessage(
          "Impossible de lire la réponse en continu. Réessayez dans un instant.",
        );
        return;
      }

      const assistantId = `a-${Date.now()}`;
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';
      let messageAdded = false;

      const appendChunk = (chunkText: string) => {
        accumulated += chunkText;
        if (!messageAdded) {
          messageAdded = true;
          setMessages((prev) => [
            ...prev,
            { id: assistantId, role: 'assistant', content: accumulated },
          ]);
        } else {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, content: accumulated } : m,
            ),
          );
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split('\n\n');
        buffer = frames.pop() ?? '';

        for (const frame of frames) {
          const line = frame
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!line) continue;
          const jsonText = line.slice(6).trim();
          if (!jsonText) continue;

          let evt: { delta?: string; error?: string; done?: boolean } = {};
          try {
            evt = JSON.parse(jsonText);
          } catch {
            continue;
          }

          if (evt.error) {
            setErrorMessage(evt.error);
          } else if (evt.delta) {
            appendChunk(evt.delta);
          }
        }
      }

      if (!accumulated.trim()) {
        setErrorMessage((prev) =>
          prev ||
          "L'assistant n'a pas pu formuler de réponse. Reformulez votre question ou contactez-nous directement.",
        );
      }
    } catch {
      setErrorMessage(
        "Impossible de joindre l'assistant pour le moment. Vérifiez votre connexion ou contactez-nous directement.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(inputValue);
  };

  const handleReset = () => {
    setMessages([]);
    setErrorMessage(null);
    setInputValue('');
    inputRef.current?.focus();
  };

  return (
    <>
      {/* Chat Panel */}
      {isOpen && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label="Assistant IA TOG Consult"
          className="fixed bottom-24 right-4 sm:right-6 z-40 w-[calc(100vw-2rem)] sm:w-[390px] h-[min(540px,calc(100vh-8rem))] bg-white border border-[#E5E7EB] rounded-2xl shadow-[0_20px_50px_-12px_rgba(7,21,41,0.32)] flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-[#071529] via-[#0B1F3A] to-[#143159] text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#071529]/80 border border-white/15 p-1 shrink-0">
                <img
                  src={BRAND_ASSETS.logoMark}
                  alt="TOG Consult"
                  className="w-full h-full object-contain"
                />
              </span>
              <div className="flex flex-col min-w-0">
                <h2 className="font-title text-[15px] leading-5 font-semibold text-white truncate">
                  Assistant TOG Consult
                </h2>
                <span className="text-[12px] leading-4 text-[#DCE6F4] truncate">
                  Posez vos questions en direct
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  title="Nouvelle conversation"
                  aria-label="Réinitialiser la conversation"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#DCE6F4] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Fermer"
                aria-label="Fermer l'assistant"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#DCE6F4] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3 bg-[#FAFAFA]">
            {/* Welcome Bubble */}
            <div className="self-start max-w-[90%] bg-white border border-[#E5E7EB] rounded-2xl rounded-tl-sm px-4 py-3 text-[14px] leading-5 text-[#1F2937]">
              {WELCOME_MESSAGE}
            </div>

            {/* Starter Prompts */}
            {messages.length === 0 && !isLoading && (
              <div className="flex flex-col gap-2 pt-1">
                <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-[#6B7280] px-1">
                  Questions fréquentes
                </span>
                {QUICK_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendQuestion(q)}
                    className="text-left bg-white border border-[#E5E7EB] hover:border-[#0B1F3A] hover:bg-[#DCE6F4]/30 rounded-lg px-3.5 py-2 text-[13px] font-medium text-[#0B1F3A] transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {/* Conversation History */}
            {messages.map((msg) =>
              msg.role === 'user' ? (
                <div
                  key={msg.id}
                  className="self-end max-w-[85%] bg-[#0B1F3A] text-white rounded-2xl rounded-tr-sm px-4 py-2.5 text-[14px] leading-5 text-pretty"
                >
                  {msg.content}
                </div>
              ) : (
                <div
                  key={msg.id}
                  className="self-start max-w-[92%] bg-white border border-[#E5E7EB] rounded-2xl rounded-tl-sm px-4 py-3 text-[14px] leading-5 text-[#1F2937]"
                >
                  {renderFormattedReply(msg.content)}
                </div>
              ),
            )}

            {isLoading && messages[messages.length - 1]?.role !== 'assistant' && (
              <div className="self-start inline-flex items-center gap-2 bg-white border border-[#E5E7EB] rounded-2xl rounded-tl-sm px-4 py-2.5 text-[13px] text-[#4B5563]">
                <Loader2
                  className="w-4 h-4 animate-spin text-[#0B1F3A]"
                  aria-hidden="true"
                />
                <span>Réflexion en cours...</span>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-[#BA1A1A]/30 bg-[#BA1A1A]/5 px-3.5 py-2.5 text-[13px] leading-5 text-[#7F1D1D]"
              >
                <AlertCircle
                  className="w-4 h-4 shrink-0 mt-0.5 text-[#BA1A1A]"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Quick Escalation Links */}
          <div className="px-4 py-2 bg-[#F4F4F5] border-t border-[#E5E7EB] flex items-center justify-between gap-2 text-[12px] shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onNavigate('contact');
              }}
              className="inline-flex items-center gap-1 font-semibold text-[#0B1F3A] hover:underline cursor-pointer whitespace-nowrap"
            >
              <span>Demander un devis</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <a
              href={buildWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#128C7E] hover:underline whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Écrire sur WhatsApp</span>
            </a>
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-[#E5E7EB] flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              maxLength={1000}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Posez votre question..."
              aria-label="Votre question pour l'assistant TOG Consult"
              disabled={isLoading}
              className="flex-1 min-w-0 rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] px-3.5 py-2.5 text-[14px] text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isLoading || !inputValue.trim()}
              aria-label="Envoyer la question"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#0B1F3A] text-white hover:bg-[#143159] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      {/* Floating AI Assistant Launcher */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={
          isOpen
            ? "Fermer l'assistant IA TOG Consult"
            : "Ouvrir l'assistant IA TOG Consult"
        }
        className="fixed bottom-6 right-6 z-40 inline-flex items-center justify-center gap-2.5 h-14 px-4 sm:px-5 rounded-full bg-gradient-to-br from-[#071529] via-[#0B1F3A] to-[#143159] text-white border border-white/20 shadow-[0_8px_24px_-4px_rgba(11,31,58,0.4)] transition-transform duration-150 hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B1F3A] cursor-pointer"
      >
        {isOpen ? (
          <X className="w-5 h-5 shrink-0" aria-hidden="true" />
        ) : (
          <Sparkles className="w-5 h-5 shrink-0" aria-hidden="true" />
        )}
        <span className="hidden sm:inline font-label text-[14px] font-semibold whitespace-nowrap">
          {isOpen ? 'Fermer' : 'Assistant IA'}
        </span>
      </button>
    </>
  );
}
