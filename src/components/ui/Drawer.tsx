"use client";

import { useEffect, useRef, ReactNode } from "react";
import { createPortal } from "react-dom";
import { IconButton } from "./IconButton";

type DrawerPosition = "left" | "right" | "bottom";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  position?: DrawerPosition;
  title?: string;
  className?: string;
  mobileFullWidth?: boolean;
}

export function Drawer({
  open,
  onClose,
  children,
  position = "right",
  title,
  className = "",
  mobileFullWidth = true,
}: DrawerProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    if (open) {
      document.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) {
      onClose();
    }
  };

  const drawerContent = (
    <div
      ref={overlayRef}
      className={`fixed inset-0 z-modal-backdrop bg-overlay transition-opacity duration-normal ${open ? "opacity-100" : "opacity-0 pointer-events-none"}`}
      onClick={handleOverlayClick}
      aria-hidden="true"
    >
      <div
        ref={contentRef}
        className={`
          fixed z-modal flex flex-col bg-surface shadow-xl transition-all duration-normal ease-out
          ${position === "right" ? "right-0 top-0 h-full w-full sm:w-[360px] max-w-[92vw]" : ""}
          ${position === "left" ? "left-0 top-0 h-full w-full sm:w-[360px] max-w-[92vw]" : ""}
          ${position === "bottom" ? "bottom-0 left-0 right-0 h-[60vh] max-h-[85vh]" : ""}
          ${mobileFullWidth && position === "bottom" ? "w-full" : ""}
          ${open ? "translate-x-0 translate-y-0 opacity-100" : position === "right" ? "translate-x-full" : position === "left" ? "-translate-x-full" : "translate-y-full"}
          ${className}
        `}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? "drawer-title" : undefined}
      >
        {(title || position === "bottom") && (
          <header className="flex items-center justify-between p-4 border-b border-divider sticky top-0 bg-surface/95 backdrop-blur-sm z-sticky">
            {title && <h2 id="drawer-title" className="text-lg font-semibold text-primary">{title}</h2>}
            <IconButton label="بستن" onClick={onClose}>
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </IconButton>
          </header>
        )}
        <div className="flex-1 overflow-y-auto p-4">
          {children}
        </div>
      </div>
    </div>
  );

  if (typeof window === "undefined") {
    return null;
  }

  return createPortal(drawerContent, document.body);
}