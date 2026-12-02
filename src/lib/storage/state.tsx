"use client";

/**
 * Save State Management
 * Reactive save state system with cross-tab synchronization via BroadcastChannel
 */

import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export type SaveStateValue = "idle" | "saving" | "saved" | "failed";

export interface SaveStateContextType {
  state: SaveStateValue;
  lastSavedAt: number | null;
  error: string | null;
  setState: (state: SaveStateValue, error?: string) => void;
  clearError: () => void;
}

// BroadcastChannel for cross-tab synchronization
const SAVE_STATE_CHANNEL = "books-reader-save-state";
let broadcastChannel: BroadcastChannel | null = null;

function initBroadcastChannel(): BroadcastChannel | null {
  if (typeof window === "undefined") return null;
  if (broadcastChannel) return broadcastChannel;

  try {
    broadcastChannel = new BroadcastChannel(SAVE_STATE_CHANNEL);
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

// Global save state (for non-React code like api.ts)
let globalSaveState: SaveStateValue = "idle";
let globalLastSavedAt: number | null = null;
let globalError: string | null = null;
const globalListeners: Array<(state: SaveStateValue) => void> = [];

function notifyGlobalListeners(state: SaveStateValue) {
  globalListeners.forEach((listener) => listener(state));
}

export const saveState = {
  get state(): SaveStateValue {
    return globalSaveState;
  },
  get lastSavedAt(): number | null {
    return globalLastSavedAt;
  },
  get error(): string | null {
    return globalError;
  },
  set(state: SaveStateValue, error?: string) {
    globalSaveState = state;
    if (state === "saved") {
      globalLastSavedAt = Date.now();
      globalError = null;
      // Auto-clear "saved" after 2 seconds
      setTimeout(() => {
        globalSaveState = "idle";
        notifyGlobalListeners("idle");
      }, 2000);
    } else if (state === "failed") {
      globalError = error || "Unknown error";
    } else if (state === "saving") {
      globalError = null;
    } else if (state === "idle") {
      globalError = null;
    }
    notifyGlobalListeners(state);
  },
  subscribe(listener: (state: SaveStateValue) => void) {
    globalListeners.push(listener);
    return () => {
      const index = globalListeners.indexOf(listener);
      if (index >= 0) globalListeners.splice(index, 1);
    };
  },
};

const SaveStateContext = createContext<{
  state: SaveStateValue;
  lastSavedAt: number | null;
  error: string | null;
  setState: (state: SaveStateValue, error?: string) => void;
  clearError: () => void;
} | null>(null);

export function SaveStateProvider({ children }: { children: React.ReactNode }) {
  const [state, setStateValue] = useState<SaveStateValue>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const unsubscribe = saveState.subscribe((newState) => {
      setStateValue(newState);
      if (newState === "saved") {
        setLastSavedAt(saveState.lastSavedAt ?? Date.now());
        setError(null);
      } else if (newState === "failed") {
        setError(saveState.error || "Unknown error");
      } else {
        setError(null);
      }
    });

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
    return () => {
      unsubscribe();
      channel.removeEventListener("message", handleMessage);
      channel.close();
    };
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

export function useSaveState() {
  const context = useContext(SaveStateContext);
  if (!context) {
    throw new Error("useSaveState must be used within a SaveStateProvider");
  }
  return context;
}

// Hook for components that want to display save status
export function useSaveStatus() {
  const { state, lastSavedAt, error } = useSaveState();

  return {
    isSaving: state === "saving",
    isSaved: state === "saved",
    hasError: state === "failed",
    isIdle: state === "idle",
    lastSavedAt,
    error,
  };
}

// Helper to format last saved time for display
export function formatLastSaved(timestamp: number | null): string {
  if (!timestamp) return "";
  const diff = Date.now() - timestamp;
  if (diff < 1000) return "اکنون";
  if (diff < 60000) return `${Math.floor(diff / 1000)} ثانیه پیش`;
  if (diff < 3600000) return `${Math.floor(diff / 60000)} دقیقه پیش`;
  return new Date(timestamp).toLocaleTimeString("fa-IR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

