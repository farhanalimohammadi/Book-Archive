"use client";

import { createContext, useContext, useState, useCallback, ReactNode } from "react";

interface StudyDrawerContextType {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
}

const StudyDrawerContext = createContext<StudyDrawerContextType | null>(null);

export function StudyDrawerProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((prev) => !prev), []);

  return (
    <StudyDrawerContext.Provider value={{ isOpen, open, close, toggle }}>
      {children}
    </StudyDrawerContext.Provider>
  );
}

export function useStudyDrawer() {
  const context = useContext(StudyDrawerContext);
  if (!context) {
    throw new Error("useStudyDrawer must be used within a StudyDrawerProvider");
  }
  return context;
}