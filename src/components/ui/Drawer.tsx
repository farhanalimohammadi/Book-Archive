"use client";

import { useEffect, useRef, useSyncExternalStore, ReactNode } from "react";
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

const emptySubscribe = () => () => {};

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
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) {
      onClose();
    }
  };

  if (!isClient) {
    return null;
  }

  const positionClasses =
    position === "right"
      ? "right-0 top-0 h-full w-full sm:w-[390px] max-w-[94vw] border-l border-divider"
      : position === "left"
      ? "left-0 top-0 h-full w-full sm:w-[390px] max-w-[94vw] border-r border-divider"
      : `bottom-0 left-0 right-0 h-[78vh] max-h-[88vh] rounded-t-2xl border-t border-divider ${
          mobileFullWidth ? "w-full" : ""
        }`;

  const closedTransform =
    position === "right"
      ? "translate-x-full"
      : position === "left"
      ? "-translate-x-full"
      : "translate-y-full";

  const drawerContent = (
    <div
      ref={overlayRef}
      className={`fixed inset-0 z-modal-backdrop bg-overlay backdrop-blur-[2px] transition-opacity duration-normal ${
        open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
      }`}
      onClick={handleOverlayClick}
      aria-hidden={!open}
    >
      <div
        ref={contentRef}
        className={`
          fixed z-modal flex flex-col bg-surface shadow-xl transition-transform duration-normal ease-out
          ${positionClasses}
          ${open ? "translate-x-0 translate-y-0" : closedTransform}
          ${className}
        `}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? "drawer-title" : undefined}
      >
        {position === "bottom" && (
          <div className="pt-2.5 pb-1 flex justify-center shrink-0" aria-hidden="true">
            <div className="w-10 h-1 rounded-full bg-divider-strong" />
          </div>
        )}

        {(title || position === "bottom") && (
          <header className="flex items-center justify-between px-4 py-3 border-b border-divider shrink-0 bg-surface/95 backdrop-blur-sm">
            {title ? (
              <h2 id="drawer-title" className="text-base sm:text-lg font-bold text-primary">
                {title}
              </h2>
            ) : (
              <span className="text-sm font-semibold text-primary">پانل مطالعه</span>
            )}
            <IconButton label="بستن" onClick={onClose} size="sm">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </IconButton>
          </header>
        )}

        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {children}
        </div>
      </div>
    </div>
  );

  return createPortal(drawerContent, document.body);
}
