import { create } from "zustand";
import { ScanResult, scanFiles } from "../lib/scanner";

export interface ScanHistoryItem {
  id: string;
  timestamp: number;
  fileCount: number;
  score: number;
  issueCount: number;
  result: ScanResult;
}

interface ScannerState {
  currentScan: ScanResult | null;
  isScanning: boolean;
  history: ScanHistoryItem[];
  startScan: (files: File[]) => Promise<void>;
  loadHistory: () => void;
  clearHistory: () => void;
}

export const useScanner = create<ScannerState>((set, get) => ({
  currentScan: null,
  isScanning: false,
  history: [],

  startScan: async (files: File[]) => {
    set({ isScanning: true });
    
    // Simulate slight delay for dramatic effect / progress bar
    await new Promise((resolve) => setTimeout(resolve, 800));

    const result = await scanFiles(files);
    
    const historyItem: ScanHistoryItem = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      fileCount: result.totalFiles,
      score: result.score,
      issueCount: result.issues.length,
      result
    };

    const newHistory = [historyItem, ...get().history].slice(0, 5);
    localStorage.setItem("finoptic_scan_history", JSON.stringify(newHistory));

    set({ currentScan: result, isScanning: false, history: newHistory });
  },

  loadHistory: () => {
    const stored = localStorage.getItem("finoptic_scan_history");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        set({ history: parsed });
        if (parsed.length > 0) {
          set({ currentScan: parsed[0].result });
        }
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  },

  clearHistory: () => {
    localStorage.removeItem("finoptic_scan_history");
    set({ history: [], currentScan: null });
  }
}));
