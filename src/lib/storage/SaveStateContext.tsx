"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export type SaveStateValue = "idle" | "saving" | "saved" | "failed";

export interface SaveStateContextType {
  state: SaveStateValue;
  lastSavedAt: number | null;
  error: string | null;
  setState: (state: SaveStateValue, error?: string) => void;
  clearError: () => void;
}

const SaveStateContext = createContext<SaveStateContextType | null>(null);

// BroadcastChannel for cross-tab synchronization
const SAVE_STATE_CHANNEL = "books-reader-save-state";
let broadcastChannel: BroadcastChannel | null = null;

function initBroadcastChannel(): BroadcastChannel | null {
  if (typeof window === "undefined") return null;
  if (broadcastChannel) return broadcastChannel;

  try {
    broadcastChannel = new BroadcastChannel("books-reader-save-state");
    return broadcastChannel;
  } catch (e) {
    console.warn("[SaveState] BroadcastChannel not available:", e);
    return null;
  }
}

function broadcastState(state: SaveStateValue, error?: string): void {
  if (typeof window === "undefined") return;
  try {
    const channel = new BroadcastChannel("books-reader-save-state");
    channel.postMessage({ state, error, timestamp: Date.now() });
    channel.close();
  } catch (e) {
    // Ignore broadcast errors
  }
}

export function SaveStateProvider({ children }: { children: ReactNode }) {
  const [state, setStateValue] = useState<SaveStateValue>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const channel = new BroadcastChannel("books-reader-save-state");

    const handleMessage = (event: MessageEvent) => {
      const { state: newState, error: msgError, timestamp } = event.data;
      if (typeof newState === "string" && ["idle", "saving", "saved", "failed"].includes(newState)) {
        setStateValue(newState as SaveStateValue);
        if (newState === "saved") {
          setLastSavedAt(typeof timestamp === "number" ? timestamp : Date.now());
        } else if (newState === "failed") {
          setError(msgError || "Unknown error");
        } else if (newState === "saving") {
          setError(null);
        }
      }
    };

    channel.addEventListener("message", handleMessage);
    return () => channel.removeEventListener("message", handleMessage);
  }, []);

  const setState = (newState: SaveStateValue, error?: string) => {
    setStateValue(newState);
    if (newState === "saved") {
      setLastSavedAt(Date.now());
      setError(null);
      // Auto-clear "saved" after 2 seconds
      setTimeout(() => {
        setStateValue("idle");
      }, 2000);
    } else if (newState === "failed") {
      setError(error || "Unknown error");
    } else if (newState === "saving") {
      setError(null);
    } else if (newState === "idle") {
      setError(null);
    }
    broadcastState(newState, error);
  };

  const clearError = () => setError(null);

  return (
    <SaveStateContext.Provider value={{ state, lastSavedAt, error, setState, clearError }}>
      {children}
    </SaveStateContext.Provider>
  );
}

export function useSaveState(): SaveStateContextType {
  const context = useContext(SaveStateContext);
  if (!context) {
    throw new Error("useSaveState must be used within a SaveStateProvider");
  }
  return context;
}