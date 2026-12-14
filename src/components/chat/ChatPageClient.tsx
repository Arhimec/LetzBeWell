'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { apiRequest } from '@/lib/api-client';
import { LetzBeWellEmblem } from '@/components/brand/LetzBeWellLogo';
import {
  LUXEMBOURG_HELPLINES,
  STARTER_PROMPTS,
  type ChatHistoryMessage,
  type ChatRecommendedLink,
  type ChatReplyDTO,
  type ChatReplyMode,
} from '@/modules/chat-assistant/domain/entities';

interface UiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode?: ChatReplyMode;
  recommendedLinks?: ChatRecommendedLink[];
  suggestions?: string[];
}

export interface ChatPageClientProps {
  initialProvider: 'gemini' | 'builtin';
  stats: {
    programCount: number;
    openEventCount: number;
    resourceCount: number;
  };
}

/**
 * Safe inline **bold** renderer using pure React nodes (zero dangerouslySetInnerHTML).
 */
function renderInlineBold(line: string): React.ReactNode {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderFormattedText(content: string): React.ReactNode {
  const paragraphs = content.split(/\n\n+/);
  return (
    <div className="space-y-2.5 text-sm sm:text-[15px] leading-relaxed">
      {paragraphs.map((para, pIdx) => {
        const lines = para.split('\n').filter((l) => l.trim().length > 0);
        const isBulletBlock = lines.every((l) => /^[•\-*]\s+/.test(l.trim()));
        if (isBulletBlock && lines.length > 0) {
          return (
            <ul key={pIdx} className="space-y-1.5 pl-4 list-disc">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{renderInlineBold(line.trim().replace(/^[•\-*]\s+/, ''))}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={pIdx} className="whitespace-pre-line">
            {lines.map((line, lIdx) => (
              <React.Fragment key={lIdx}>
                {lIdx > 0 ? <br /> : null}
                {renderInlineBold(line)}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

function buildWelcomeMessage(stats: ChatPageClientProps['stats']): UiChatMessage {
  return {
    id: 'welcome',
    role: 'assistant',
    mode: 'builtin',
    content: [
      `Hello and welcome! I’m the **LëtzBeWell Assistant**.`,
      `I can help you explore our **${stats.programCount} wellbeing programs**, **${stats.openEventCount} open upcoming events**, and **${stats.resourceCount} educational resources** in Luxembourg — or walk you through a quick, calming breathing exercise anytime.`,
      'Pick a question below or type anything you’d like to ask!',
    ].join('\n\n'),
    suggestions: STARTER_PROMPTS.slice(0, 4),
  };
}

export function ChatPageClient({ initialProvider, stats }: ChatPageClientProps) {
  const [messages, setMessages] = useState<UiChatMessage[]>(() => [buildWelcomeMessage(stats)]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (messages.length > 1) {
      transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages, sending]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;

    setError(null);
    const userMsg: UiChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const historyPayload: ChatHistoryMessage[] = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const data = await apiRequest<{ reply: ChatReplyDTO }>('/api/chat', {
        method: 'POST',
        body: {
          message: trimmed,
          history: historyPayload,
        },
      });

      const assistantMsg: UiChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.reply.message,
        mode: data.reply.mode,
        recommendedLinks: data.reply.recommendedLinks,
        suggestions: data.reply.suggestions,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach the assistant right now. Please try again in a moment.'
      );
    } finally {
      setSending(false);
      composerRef.current?.focus();
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const handleReset = () => {
    setMessages([buildWelcomeMessage(stats)]);
    setInput('');
    setError(null);
    composerRef.current?.focus();
  };

  return (
    <div className="space-y-6 sm:space-y-8 min-w-0">
      {/* Warm Header Banner */}
      <section className="bg-surface rounded-[22px] p-5 sm:p-9 border border-neutralTone/20 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary-light border border-secondary/30 text-secondary-dark text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-secondary shrink-0" aria-hidden="true" />
            <span>
              {initialProvider === 'gemini'
                ? 'LëtzBeWell AI Guide • Powered by Gemini'
                : 'LëtzBeWell Interactive Guide'}
            </span>
          </div>
          <h1 className="font-headline text-3xl sm:text-4xl lg:text-[42px] font-bold text-ink leading-tight">
            Ask Us Anything
          </h1>
          <p className="text-sm sm:text-base text-muted leading-relaxed">
            Find the right wellbeing workshop for kids, parents, or workplaces, check upcoming open
            events, browse educational resources, or try a quick mindfulness exercise.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start lg:self-center shrink-0">
          <div className="w-14 h-14 rounded-full bg-surfaceLight border border-neutralTone/20 p-1.5 shadow-xs shrink-0">
            <LetzBeWellEmblem />
          </div>
          <button
            type="button"
            onClick={handleReset}
            disabled={sending || messages.length <= 1}
            className="btn-outlined min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap"
          >
            New Chat
          </button>
        </div>
      </section>

      {/* Main Layout: Chat Transcript + Helpful Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Conversation Panel */}
        <section
          aria-label="LetzBeWell Assistant Conversation"
          className="lg:col-span-8 bg-surfaceLight rounded-[22px] border border-neutralTone/20 shadow-xs flex flex-col overflow-hidden min-w-0"
        >
          {/* Transcript */}
          <div
            aria-live="polite"
            className="p-4 sm:p-6 space-y-4 max-h-[560px] min-h-[340px] overflow-y-auto"
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isSafety = msg.mode === 'safety';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-2.5 ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[92%] sm:max-w-[84%] rounded-[20px] px-4 py-3.5 sm:px-5 sm:py-4 ${
                      isUser
                        ? 'bg-ink text-canvas rounded-br-md'
                        : isSafety
                          ? 'bg-tertiary-light border border-tertiary/45 text-ink rounded-bl-md'
                          : 'bg-canvas border border-neutralTone/20 text-ink rounded-bl-md'
                    }`}
                  >
                    {!isUser ? (
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-secondary-dark">
                          {isSafety ? 'Immediate Support Resources' : 'LëtzBeWell Assistant'}
                        </span>
                      </div>
                    ) : null}

                    {isUser ? (
                      <p className="text-sm sm:text-[15px] leading-relaxed whitespace-pre-line">
                        {msg.content}
                      </p>
                    ) : (
                      renderFormattedText(msg.content)
                    )}
                  </div>

                  {/* Recommended Internal Links */}
                  {!isUser && msg.recommendedLinks && msg.recommendedLinks.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-[92%] sm:max-w-[84%]">
                      {msg.recommendedLinks.map((link) => (
                        <Link
                          key={link.href}
                          href={link.href}
                          className="rounded-2xl bg-surface/80 hover:bg-primary-light border border-neutralTone/20 hover:border-primary/40 px-3.5 py-2.5 transition group"
                        >
                          <span className="block text-xs sm:text-sm font-bold text-ink group-hover:text-primary-dark">
                            {link.label} →
                          </span>
                          <span className="block text-[11px] text-muted mt-0.5 line-clamp-2">
                            {link.description}
                          </span>
                        </Link>
                      ))}
                    </div>
                  ) : null}

                  {/* Quick Follow-Up Suggestions on Latest Assistant Message */}
                  {!isUser &&
                  msg.id === messages[messages.length - 1]?.id &&
                  msg.suggestions &&
                  msg.suggestions.length > 0 &&
                  !sending ? (
                    <div className="flex flex-wrap gap-2 max-w-full pt-0.5">
                      {msg.suggestions.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => void sendMessage(prompt)}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-surface hover:bg-primary-light border border-neutralTone/25 text-xs font-semibold text-ink text-left transition cursor-pointer"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}

            {sending ? (
              <div className="flex items-start">
                <div className="rounded-[20px] rounded-bl-md bg-canvas border border-neutralTone/20 px-4 py-3 text-xs sm:text-sm text-muted flex items-center gap-2">
                  <span className="inline-flex gap-1" aria-hidden="true">
                    <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce [animation-delay:120ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-tertiary animate-bounce [animation-delay:240ms]" />
                  </span>
                  <span>Thinking…</span>
                </div>
              </div>
            ) : null}

            <div ref={transcriptEndRef} />
          </div>

          {/* Error Banner */}
          {error ? (
            <div
              role="alert"
              className="mx-4 sm:mx-6 mb-3 rounded-2xl bg-tertiary-light border border-tertiary/40 px-4 py-2.5 text-xs font-semibold text-tertiary-dark"
            >
              {error}
            </div>
          ) : null}

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="border-t border-neutralTone/20 bg-surface/50 p-3.5 sm:p-4 space-y-2"
          >
            <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5">
              <label htmlFor="chat-composer" className="sr-only">
                Ask the LëtzBeWell Assistant a question
              </label>
              <textarea
                ref={composerRef}
                id="chat-composer"
                rows={2}
                maxLength={1200}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={sending}
                placeholder="Ask about kids workshops, upcoming events, resources, or a quick calming exercise…"
                className="flex-1 min-h-[52px] max-h-[140px] px-4 py-3 rounded-2xl bg-surfaceLight border border-neutralTone/35 text-sm text-ink placeholder:text-muted/80 focus:outline-2 focus:outline-primary-dark resize-none"
              />
              <button
                type="submit"
                disabled={sending || input.trim().length === 0}
                className="btn-primary min-h-[48px] px-6 py-3 text-sm font-semibold shrink-0"
              >
                {sending ? 'Sending…' : 'Send'}
              </button>
            </div>
            <div className="flex items-center justify-between text-[11px] text-muted px-1">
              <span>Press Enter to send • Conversations stay private in your browser</span>
              <span>{input.length}/1200</span>
            </div>
          </form>
        </section>

        {/* Right Helpful Sidebar: Starter Topics + Non-Clinical Safety Notice */}
        <aside className="lg:col-span-4 space-y-4 min-w-0">
          <div className="bg-surfaceLight rounded-[22px] p-5 border border-neutralTone/20 shadow-xs space-y-3">
            <h2 className="font-headline text-base font-bold text-ink">Popular Questions</h2>
            <div className="flex flex-col gap-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => void sendMessage(prompt)}
                  className="min-h-[42px] px-3.5 py-2 rounded-2xl bg-canvas hover:bg-primary-light border border-neutralTone/20 text-left text-xs font-medium text-ink transition cursor-pointer disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-primary-light/70 rounded-[22px] p-5 border border-primary/35 space-y-3">
            <h2 className="font-headline text-sm font-bold text-primary-dark">
              Wellbeing &amp; Safety Notice
            </h2>
            <p className="text-xs text-ink/85 leading-relaxed">
              This assistant shares educational information about LëtzBeWell and everyday wellbeing
              prompts. It is <strong>not</strong> a medical, clinical, or emergency service.
            </p>
            <div className="space-y-1.5 pt-1 border-t border-primary/25">
              <p className="text-[11px] font-bold uppercase tracking-wider text-primary-dark">
                Immediate Support in Luxembourg
              </p>
              {LUXEMBOURG_HELPLINES.map((line) => (
                <div key={line.number} className="text-xs text-ink/90">
                  <strong>{line.name}:</strong>{' '}
                  <a
                    href={`tel:${line.number.replace(/\s+/g, '')}`}
                    className="font-bold text-primary-dark underline"
                  >
                    {line.number}
                  </a>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
