"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  CapitalTransaction,
  DailyJournalEntry,
  PlaybookSetup,
  Trade,
  TradingAccount,
  TradingRule,
} from "@/lib/types";
import {
  createDefaultAccounts,
  DEFAULT_RULES,
} from "@/lib/demo-data";
import {
  DELTATRADE_PLAYBOOKS,
  getImportedDeltaTradeJournalEntries,
  getImportedDeltaTradeTrades,
} from "@/lib/imported-deltatrade";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { useAuth } from "./auth-context";
import { getIndianFY } from "@/lib/format";

interface WorkspaceState {
  trades: Trade[];
  accounts: TradingAccount[];
  capitalLedger: CapitalTransaction[];
  rules: TradingRule[];
  playbooks: PlaybookSetup[];
  journalEntries: DailyJournalEntry[];
  hasLoadedDemo: boolean;
}

export interface ToastItem {
  id: string;
  type: "success" | "error" | "info";
  message: string;
}

interface TradingContextValue {
  trades: Trade[];
  filteredTrades: Trade[];
  accounts: TradingAccount[];
  capitalLedger: CapitalTransaction[];
  rules: TradingRule[];
  playbooks: PlaybookSetup[];
  journalEntries: DailyJournalEntry[];
  selectedAccountId: string;
  setSelectedAccountId: (id: string) => void;
  selectedFY: string;
  setSelectedFY: (fy: string) => void;
  activeCapital: number;
  activeBaseStake: number;
  activeMaxDailyLoss: number;
  activeMaxTradesPerDay: number;
  theme: "dark" | "light";
  toggleTheme: () => void;
  isTradeModalOpen: boolean;
  editingTrade: Trade | null;
  openNewTradeModal: (prefillDate?: string) => void;
  openEditTradeModal: (trade: Trade) => void;
  closeTradeModal: () => void;
  prefillDate?: string;
  isCalcOpen: boolean;
  setCalcOpen: (open: boolean) => void;
  isImportOpen: boolean;
  setImportOpen: (open: boolean) => void;
  isShareOpen: boolean;
  setShareOpen: (open: boolean) => void;
  isCommandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  addTrade: (trade: Trade) => void;
  updateTrade: (trade: Trade) => void;
  deleteTrade: (id: string) => void;
  deleteTradesBulk: (ids: string[]) => void;
  importTrades: (newTrades: Trade[]) => void;
  saveRule: (rule: TradingRule) => void;
  deleteRule: (id: string) => void;
  savePlaybook: (pb: PlaybookSetup) => void;
  deletePlaybook: (id: string) => void;
  saveJournalEntry: (entry: DailyJournalEntry) => void;
  saveAccount: (acc: TradingAccount) => void;
  deleteAccount: (id: string) => void;
  addCapitalTx: (tx: CapitalTransaction) => void;
  deleteCapitalTx: (id: string) => void;
  loadDemoData: () => void;
  restoreDeltaTradeBackup: () => void;
  clearAllData: () => void;
  exportBackupJSON: () => void;
  toasts: ToastItem[];
  pushToast: (type: ToastItem["type"], message: string) => void;
  dismissToast: (id: string) => void;
}

const TradingContext = createContext<TradingContextValue | null>(null);
const THEME_KEY = "rtj_theme_v1";

function workspaceStorageKey(userId: string) {
  return `rtj_smc_workspace_v3_${userId}`;
}

function buildInitialWorkspace(userId: string, startingCapital: number): WorkspaceState {
  const accounts = createDefaultAccounts();
  if (accounts[0] && startingCapital > 0) {
    accounts[0].initialCapital = startingCapital;
  }
  return {
    trades: getImportedDeltaTradeTrades(userId),
    accounts,
    capitalLedger: [
      {
        id: "cap-dt-open",
        accountId: "acc-quotex",
        type: "DEPOSIT",
        amount: startingCapital || 50000,
        date: "2026-10-03",
        note: "Opening Quotex INR capital (DeltaTrade import)",
      },
    ],
    rules: DEFAULT_RULES,
    playbooks: DELTATRADE_PLAYBOOKS,
    journalEntries: getImportedDeltaTradeJournalEntries(),
    hasLoadedDemo: false,
  };
}

export function TradingProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [ws, setWs] = useState<WorkspaceState>({
    trades: [],
    accounts: [],
    capitalLedger: [],
    rules: DEFAULT_RULES,
    playbooks: DELTATRADE_PLAYBOOKS,
    journalEntries: [],
    hasLoadedDemo: false,
  });
  const [hydratedFor, setHydratedFor] = useState<string | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<string>("ALL");
  const [selectedFY, setSelectedFY] = useState<string>("ALL");
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  const [isTradeModalOpen, setTradeModalOpen] = useState(false);
  const [editingTrade, setEditingTrade] = useState<Trade | null>(null);
  const [prefillDate, setPrefillDate] = useState<string | undefined>(undefined);
  const [isCalcOpen, setCalcOpen] = useState(false);
  const [isImportOpen, setImportOpen] = useState(false);
  const [isShareOpen, setShareOpen] = useState(false);
  const [isCommandOpen, setCommandOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const saved = typeof window !== "undefined" ? window.localStorage.getItem(THEME_KEY) : null;
    const next: "dark" | "light" = saved === "light" ? "light" : "dark";
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      window.localStorage.setItem(THEME_KEY, next);
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const pushToast = useCallback((type: ToastItem["type"], message: string) => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((x) => x.id !== id));
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) {
        setHydratedFor(null);
        return;
      }

      if (isSupabaseConfigured) {
        const supabase = getSupabaseClient();
        if (supabase) {
          const { data } = await supabase
            .from("workspaces")
            .select("*")
            .eq("user_id", user.id)
            .maybeSingle();

          if (data && active) {
            const loadedTrades = (data.trades as Trade[]) ?? [];
            const validTrades = loadedTrades.filter((t) => typeof t.pair === "string");
            if (validTrades.length > 0 || loadedTrades.length === 0) {
              setWs({
                trades: validTrades,
                accounts: (data.accounts as TradingAccount[]) ?? createDefaultAccounts(),
                capitalLedger: (data.capital_ledger as CapitalTransaction[]) ?? [],
                rules: (data.rules as TradingRule[]) ?? DEFAULT_RULES,
                playbooks: (data.playbooks as PlaybookSetup[]) ?? DELTATRADE_PLAYBOOKS,
                journalEntries: (data.journal_entries as DailyJournalEntry[]) ?? [],
                hasLoadedDemo: false,
              });
              setHydratedFor(user.id);
              return;
            }
          }
        }
      }

      const raw = window.localStorage.getItem(workspaceStorageKey(user.id));
      if (raw && active) {
        try {
          const parsed = JSON.parse(raw) as WorkspaceState;
          setWs({
            trades: parsed.trades ?? [],
            accounts: parsed.accounts?.length ? parsed.accounts : createDefaultAccounts(),
            capitalLedger: parsed.capitalLedger ?? [],
            rules: parsed.rules?.length ? parsed.rules : DEFAULT_RULES,
            playbooks: parsed.playbooks ?? DELTATRADE_PLAYBOOKS,
            journalEntries: parsed.journalEntries ?? [],
            hasLoadedDemo: Boolean(parsed.hasLoadedDemo),
          });
          setHydratedFor(user.id);
          return;
        } catch {
          // seed fresh below
        }
      }

      const seed = buildInitialWorkspace(user.id, user.startingCapital);
      if (active) {
        setWs(seed);
        setHydratedFor(user.id);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!user || hydratedFor !== user.id) return;
    try {
      window.localStorage.setItem(workspaceStorageKey(user.id), JSON.stringify(ws));
    } catch {
      // ignore storage quota errors
    }

    if (isSupabaseConfigured) {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
        const supabase = getSupabaseClient();
        if (!supabase) return;
        await supabase.from("workspaces").upsert({
          user_id: user.id,
          trades: ws.trades,
          accounts: ws.accounts,
          capital_ledger: ws.capitalLedger,
          rules: ws.rules,
          playbooks: ws.playbooks,
          journal_entries: ws.journalEntries,
          updated_at: new Date().toISOString(),
        });
      }, 600);
    }
  }, [ws, user, hydratedFor]);

  const filteredTrades = useMemo(() => {
    return ws.trades
      .filter((t) => selectedAccountId === "ALL" || t.accountId === selectedAccountId)
      .filter((t) => selectedFY === "ALL" || getIndianFY(t.entryDate) === selectedFY)
      .sort((a, b) =>
        `${b.entryDate} ${b.entryTime}`.localeCompare(`${a.entryDate} ${a.entryTime}`)
      );
  }, [ws.trades, selectedAccountId, selectedFY]);

  const activeCapital = useMemo(() => {
    if (selectedAccountId === "ALL") {
      return (
        ws.accounts.reduce((acc, a) => acc + a.initialCapital, 0) ||
        user?.startingCapital ||
        50000
      );
    }
    return ws.accounts.find((a) => a.id === selectedAccountId)?.initialCapital || 50000;
  }, [ws.accounts, selectedAccountId, user?.startingCapital]);

  const activeBaseStake = useMemo(() => {
    if (selectedAccountId === "ALL") return user?.baseStake || 500;
    return ws.accounts.find((a) => a.id === selectedAccountId)?.baseStake || 500;
  }, [ws.accounts, selectedAccountId, user?.baseStake]);

  const activeMaxDailyLoss = useMemo(() => {
    if (selectedAccountId === "ALL") return user?.maxDailyLoss || 2500;
    return ws.accounts.find((a) => a.id === selectedAccountId)?.maxDailyLoss || 2500;
  }, [ws.accounts, selectedAccountId, user?.maxDailyLoss]);

  const activeMaxTradesPerDay = useMemo(() => {
    if (selectedAccountId === "ALL") return user?.maxTradesPerDay || 6;
    return ws.accounts.find((a) => a.id === selectedAccountId)?.maxTradesPerDay || 6;
  }, [ws.accounts, selectedAccountId, user?.maxTradesPerDay]);

  const openNewTradeModal = useCallback((date?: string) => {
    setEditingTrade(null);
    setPrefillDate(date);
    setTradeModalOpen(true);
  }, []);

  const openEditTradeModal = useCallback((trade: Trade) => {
    setEditingTrade(trade);
    setPrefillDate(undefined);
    setTradeModalOpen(true);
  }, []);

  const closeTradeModal = useCallback(() => {
    setTradeModalOpen(false);
    setEditingTrade(null);
    setPrefillDate(undefined);
  }, []);

  const addTrade = useCallback(
    (trade: Trade) => {
      setWs((prev) => ({ ...prev, trades: [trade, ...prev.trades] }));
      pushToast(
        "success",
        `Logged ${trade.pair} ${trade.direction} (${trade.netPnl >= 0 ? "+" : ""}₹${Math.round(trade.netPnl).toLocaleString("en-IN")})`
      );
    },
    [pushToast]
  );

  const updateTrade = useCallback(
    (trade: Trade) => {
      setWs((prev) => ({
        ...prev,
        trades: prev.trades.map((t) => (t.id === trade.id ? trade : t)),
      }));
      pushToast("success", `Updated ${trade.pair}`);
    },
    [pushToast]
  );

  const deleteTrade = useCallback(
    (id: string) => {
      setWs((prev) => ({ ...prev, trades: prev.trades.filter((t) => t.id !== id) }));
      pushToast("info", "Trade deleted");
    },
    [pushToast]
  );

  const deleteTradesBulk = useCallback(
    (ids: string[]) => {
      const set = new Set(ids);
      setWs((prev) => ({ ...prev, trades: prev.trades.filter((t) => !set.has(t.id)) }));
      pushToast("info", `Deleted ${ids.length} trade${ids.length === 1 ? "" : "s"}`);
    },
    [pushToast]
  );

  const importTrades = useCallback(
    (newTrades: Trade[]) => {
      setWs((prev) => ({ ...prev, trades: [...newTrades, ...prev.trades] }));
      pushToast("success", `Imported ${newTrades.length} trades`);
    },
    [pushToast]
  );

  const saveRule = useCallback((rule: TradingRule) => {
    setWs((prev) => {
      const exists = prev.rules.some((r) => r.id === rule.id);
      return {
        ...prev,
        rules: exists
          ? prev.rules.map((r) => (r.id === rule.id ? rule : r))
          : [...prev.rules, rule],
      };
    });
  }, []);

  const deleteRule = useCallback((id: string) => {
    setWs((prev) => ({ ...prev, rules: prev.rules.filter((r) => r.id !== id) }));
  }, []);

  const savePlaybook = useCallback(
    (pb: PlaybookSetup) => {
      setWs((prev) => {
        const exists = prev.playbooks.some((p) => p.id === pb.id);
        return {
          ...prev,
          playbooks: exists
            ? prev.playbooks.map((p) => (p.id === pb.id ? pb : p))
            : [pb, ...prev.playbooks],
        };
      });
      pushToast("success", `Saved playbook "${pb.name}"`);
    },
    [pushToast]
  );

  const deletePlaybook = useCallback(
    (id: string) => {
      setWs((prev) => ({ ...prev, playbooks: prev.playbooks.filter((p) => p.id !== id) }));
      pushToast("info", "Playbook removed");
    },
    [pushToast]
  );

  const saveJournalEntry = useCallback(
    (entry: DailyJournalEntry) => {
      setWs((prev) => {
        const exists = prev.journalEntries.some((j) => j.date === entry.date);
        return {
          ...prev,
          journalEntries: exists
            ? prev.journalEntries.map((j) => (j.date === entry.date ? entry : j))
            : [entry, ...prev.journalEntries],
        };
      });
      pushToast("success", `Saved journal for ${entry.date}`);
    },
    [pushToast]
  );

  const saveAccount = useCallback(
    (acc: TradingAccount) => {
      setWs((prev) => {
        const exists = prev.accounts.some((a) => a.id === acc.id);
        return {
          ...prev,
          accounts: exists
            ? prev.accounts.map((a) => (a.id === acc.id ? acc : a))
            : [...prev.accounts, acc],
        };
      });
      pushToast("success", `Saved account "${acc.name}"`);
    },
    [pushToast]
  );

  const deleteAccount = useCallback(
    (id: string) => {
      setWs((prev) => ({ ...prev, accounts: prev.accounts.filter((a) => a.id !== id) }));
      if (selectedAccountId === id) setSelectedAccountId("ALL");
      pushToast("info", "Account deleted");
    },
    [pushToast, selectedAccountId]
  );

  const addCapitalTx = useCallback(
    (tx: CapitalTransaction) => {
      setWs((prev) => ({ ...prev, capitalLedger: [tx, ...prev.capitalLedger] }));
      pushToast("success", `${tx.type === "DEPOSIT" ? "Deposit" : "Withdrawal"} recorded`);
    },
    [pushToast]
  );

  const deleteCapitalTx = useCallback((id: string) => {
    setWs((prev) => ({
      ...prev,
      capitalLedger: prev.capitalLedger.filter((c) => c.id !== id),
    }));
  }, []);

  const loadDemoData = useCallback(() => {
    if (!user) return;
    setWs(buildInitialWorkspace(user.id, user.startingCapital));
    setSelectedAccountId("ALL");
    setSelectedFY("ALL");
    pushToast("success", "Restored 56 DeltaTrade backup trades (+₹6,406)");
  }, [user, pushToast]);

  const restoreDeltaTradeBackup = loadDemoData;

  const clearAllData = useCallback(() => {
    setWs((prev) => ({
      ...prev,
      trades: [],
      journalEntries: [],
      capitalLedger: [],
      hasLoadedDemo: false,
    }));
    pushToast("info", "Cleared all trades and journal logs");
  }, [pushToast]);

  const exportBackupJSON = useCallback(() => {
    const blob = new Blob([JSON.stringify(ws, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rupeetrade-smc-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast("success", "JSON backup downloaded");
  }, [ws, pushToast]);

  return (
    <TradingContext.Provider
      value={{
        trades: ws.trades,
        filteredTrades,
        accounts: ws.accounts,
        capitalLedger: ws.capitalLedger,
        rules: ws.rules,
        playbooks: ws.playbooks,
        journalEntries: ws.journalEntries,
        selectedAccountId,
        setSelectedAccountId,
        selectedFY,
        setSelectedFY,
        activeCapital,
        activeBaseStake,
        activeMaxDailyLoss,
        activeMaxTradesPerDay,
        theme,
        toggleTheme,
        isTradeModalOpen,
        editingTrade,
        openNewTradeModal,
        openEditTradeModal,
        closeTradeModal,
        prefillDate,
        isCalcOpen,
        setCalcOpen,
        isImportOpen,
        setImportOpen,
        isShareOpen,
        setShareOpen,
        isCommandOpen,
        setCommandOpen,
        addTrade,
        updateTrade,
        deleteTrade,
        deleteTradesBulk,
        importTrades,
        saveRule,
        deleteRule,
        savePlaybook,
        deletePlaybook,
        saveJournalEntry,
        saveAccount,
        deleteAccount,
        addCapitalTx,
        deleteCapitalTx,
        loadDemoData,
        restoreDeltaTradeBackup,
        clearAllData,
        exportBackupJSON,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </TradingContext.Provider>
  );
}

export function useTrading() {
  const ctx = useContext(TradingContext);
  if (!ctx) throw new Error("useTrading must be used within TradingProvider");
  return ctx;
}
