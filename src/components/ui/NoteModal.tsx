"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "./Button";
import { IconButton } from "./IconButton";

interface NoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (content: string) => void | Promise<void>;
  initialContent?: string;
  title?: string;
}

export function NoteModal({ isOpen, onClose, onSave, initialContent = "", title = "یادداشت" }: NoteModalProps) {
  if (!isOpen) return null;
  return (
    <NoteModalContent
      key={initialContent}
      onClose={onClose}
      onSave={onSave}
      initialContent={initialContent}
      title={title}
    />
  );
}

function NoteModalContent({
  onClose,
  onSave,
  initialContent = "",
  title = "یادداشت",
}: Omit<NoteModalProps, "isOpen">) {
  const [content, setContent] = useState(initialContent);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => textareaRef.current?.focus(), 60);
    return () => clearTimeout(timer);
  }, []);

  const handleSave = async () => {
    if (!content.trim() || saving) return;
    setSaving(true);
    setError(null);
    try {
      await onSave(content);
      onClose();
    } catch {
      setError("ذخیره نشد. لطفاً دوباره تلاش کنید.");
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    if (saving) return;
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSave();
    } else if (e.key === "Escape") {
      e.preventDefault();
      handleClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-modal flex items-center justify-center p-4 bg-overlay backdrop-blur-xs animate-fade-in"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="bg-surface border border-divider rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-divider">
          <h3 className="text-base sm:text-lg font-bold text-primary">{title}</h3>
          <IconButton
            onClick={handleClose}
            className="text-secondary hover:text-primary"
            label="بستن"
            size="sm"
            disabled={saving}
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </IconButton>
        </div>

        <div className="p-4 space-y-4">
          {error && (
            <div className="p-3 bg-error-bg text-error text-xs sm:text-sm rounded-xl border border-error/30">
              {error}
            </div>
          )}

          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={8}
            className="input p-3.5 bg-surface-hover/70 resize-none text-sm sm:text-base leading-relaxed"
            placeholder="یادداشت خود را اینجا بنویسید..."
            disabled={saving}
            spellCheck={true}
          />

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-tertiary hidden sm:inline">
              ذخیره سریع با <kbd className="font-mono px-1 py-0.5 rounded bg-surface-hover border border-divider">Ctrl+Enter</kbd>
            </span>
            <div className="flex items-center gap-2 mr-auto">
              <Button variant="ghost" size="sm" onClick={handleClose} disabled={saving}>
                انصراف
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleSave}
                loading={saving}
                disabled={saving || !content.trim()}
              >
                {saving ? "در حال ذخیره..." : "ذخیره"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
