'use client';

import React, { useEffect, useId, useRef, useState } from 'react';

export interface RichTextEditorProps {
  label?: string;
  value: string;
  onChange: (html: string) => void;
  helperText?: string;
}

export function RichTextEditor({
  label = 'Text Content',
  value,
  onChange,
  helperText = 'Use the formatting buttons above — no coding needed.',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const labelId = useId();
  const [linkPromptOpen, setLinkPromptOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const savedSelectionRef = useRef<Range | null>(null);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (el.innerHTML !== value) {
      el.innerHTML = value;
    }
  }, [value]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    onChange(el.innerHTML);
  };

  const applyFormat = (command: string, commandValue?: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(command, false, commandValue);
    emitChange();
  };

  const openLinkPrompt = () => {
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      savedSelectionRef.current = selection.getRangeAt(0).cloneRange();
    }
    setLinkUrl('https://');
    setLinkPromptOpen(true);
  };

  const insertLink = () => {
    const trimmed = linkUrl.trim();
    if (
      !trimmed ||
      !(trimmed.startsWith('https://') || trimmed.startsWith('http://') || trimmed.startsWith('/'))
    ) {
      return;
    }
    const el = editorRef.current;
    if (el) {
      el.focus();
      const selection = window.getSelection();
      if (selection && savedSelectionRef.current) {
        selection.removeAllRanges();
        selection.addRange(savedSelectionRef.current);
      }
      document.execCommand('createLink', false, trimmed);
      emitChange();
    }
    setLinkPromptOpen(false);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain');
    document.execCommand('insertText', false, text);
    emitChange();
  };

  return (
    <div className="space-y-2">
      <div id={labelId} className="block text-xs font-bold text-ink">
        {label}
      </div>

      <div className="rounded-2xl border border-neutralTone/35 bg-canvas overflow-hidden focus-within:border-primary-dark">
        <div
          role="toolbar"
          aria-label="Text formatting"
          className="flex flex-wrap items-center gap-1 p-2 border-b border-neutralTone/20 bg-surface/65"
        >
          <button
            type="button"
            onClick={() => applyFormat('bold')}
            className="min-h-[36px] min-w-[36px] px-2.5 rounded-xl text-xs font-bold text-ink hover:bg-surfaceLight transition"
            title="Bold"
            aria-label="Bold"
          >
            B
          </button>
          <button
            type="button"
            onClick={() => applyFormat('italic')}
            className="min-h-[36px] min-w-[36px] px-2.5 rounded-xl text-xs italic font-semibold text-ink hover:bg-surfaceLight transition"
            title="Italic"
            aria-label="Italic"
          >
            I
          </button>
          <button
            type="button"
            onClick={() => applyFormat('formatBlock', 'h3')}
            className="min-h-[36px] px-2.5 rounded-xl text-xs font-semibold text-ink hover:bg-surfaceLight transition"
            title="Subheading"
          >
            Heading
          </button>
          <button
            type="button"
            onClick={() => applyFormat('formatBlock', 'p')}
            className="min-h-[36px] px-2.5 rounded-xl text-xs font-medium text-ink hover:bg-surfaceLight transition"
            title="Normal paragraph"
          >
            Paragraph
          </button>
          <button
            type="button"
            onClick={() => applyFormat('insertUnorderedList')}
            className="min-h-[36px] px-2.5 rounded-xl text-xs font-medium text-ink hover:bg-surfaceLight transition"
            title="Bullet List"
          >
            • List
          </button>
          <button
            type="button"
            onClick={openLinkPrompt}
            className="min-h-[36px] px-2.5 rounded-xl text-xs font-medium text-ink hover:bg-surfaceLight transition"
            title="Add Link"
          >
            Link
          </button>
        </div>

        {linkPromptOpen ? (
          <div className="flex flex-wrap items-center gap-2 p-2.5 bg-primary-light/70 border-b border-primary/30">
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://example.lu or /events"
              aria-label="Link address"
              className="flex-1 min-w-[180px] min-h-[38px] px-3 py-1.5 rounded-xl bg-surfaceLight border border-neutralTone/35 text-xs text-ink"
            />
            <button
              type="button"
              onClick={insertLink}
              className="btn-primary min-h-[38px] px-3.5 text-xs font-semibold"
            >
              Apply Link
            </button>
            <button
              type="button"
              onClick={() => setLinkPromptOpen(false)}
              className="btn-secondary min-h-[38px] px-3 text-xs font-semibold"
            >
              Cancel
            </button>
          </div>
        ) : null}

        <div
          ref={editorRef}
          role="textbox"
          aria-multiline="true"
          aria-labelledby={labelId}
          contentEditable
          suppressContentEditableWarning
          onInput={emitChange}
          onPaste={handlePaste}
          className="cms-prose min-h-[160px] max-h-[320px] overflow-y-auto p-4 text-sm text-ink focus:outline-none"
        />
      </div>

      <p className="text-[11px] text-muted">{helperText}</p>
    </div>
  );
}
