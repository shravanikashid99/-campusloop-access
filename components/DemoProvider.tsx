"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type DemoRole = "reporter" | "staff";

interface DemoContextValue {
  role: DemoRole;
  setRole: (role: DemoRole) => void;
  reporterId: string;
}

const REPORTER_STORAGE_KEY = "campus_loop_reporter_id";
const ROLE_STORAGE_KEY = "campus_loop_role";

const DemoContext = createContext<DemoContextValue | null>(null);

function generateReporterId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `rep-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `rep-${Math.random().toString(36).slice(2, 10)}`;
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<DemoRole>("reporter");
  const [reporterId, setReporterId] = useState<string>("");

  useEffect(() => {
    try {
      const savedReporterId = window.localStorage.getItem(REPORTER_STORAGE_KEY);
      if (savedReporterId && savedReporterId.length >= 4) {
        setReporterId(savedReporterId);
      } else {
        const created = generateReporterId();
        window.localStorage.setItem(REPORTER_STORAGE_KEY, created);
        setReporterId(created);
      }

      const savedRole = window.localStorage.getItem(ROLE_STORAGE_KEY);
      if (savedRole === "reporter" || savedRole === "staff") {
        setRoleState(savedRole);
      }
    } catch {
      setReporterId(generateReporterId());
    }
  }, []);

  const setRole = (nextRole: DemoRole) => {
    setRoleState(nextRole);
    try {
      window.localStorage.setItem(ROLE_STORAGE_KEY, nextRole);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  };

  return (
    <DemoContext.Provider value={{ role, setRole, reporterId }}>
      {children}
    </DemoContext.Provider>
  );
}

export function useDemo(): DemoContextValue {
  const ctx = useContext(DemoContext);
  if (!ctx) {
    throw new Error("useDemo must be used inside DemoProvider");
  }
  return ctx;
}
