"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "./Button";

interface NoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (content: string) => void;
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
    const timer = setTimeout(() => textareaRef.current?.focus(), 100);
    return () => clearTimeout(timer);
  }, []);

  const handleSave = async () => {
    if (!content.trim()) return;
    setSaving(true);
    try {
      await onSave(content);
      onClose();
    } catch (e) {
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
      handleClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay animate-fade-in">
      <div className="bg-surface rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-divider">
          <h3 className="text-lg font-semibold text-primary">{title}</h3>
          <button
            onClick={handleClose}
            className="icon-btn text-secondary hover:text-primary"
            aria-label="بستن"
            disabled={saving}
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-4 space-y-4">
          {error && (
            <div className="p-3 bg-error-bg text-error text-sm rounded-lg">
              {error}
            </div>
          )}

          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={10}
            className="w-full prose prose-sm p-4 bg-surface-hover border border-divider rounded-lg focus:ring-2 focus:ring-accent focus:border-accent resize-none text-primary placeholder:text-tertiary"
            placeholder="یادداشت خود را اینجا بنویسید..."
            disabled={saving}
            spellCheck={true}
          />

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={handleClose} disabled={saving}>
              انصراف
            </Button>
            <Button variant="primary" size="sm" onClick={handleSave} disabled={saving || !content.trim()}>
              {saving ? "در حال ذخیره..." : "ذخیره"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}