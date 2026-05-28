import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck, LayoutDashboard, FileText, History } from "lucide-react";
import { useScanner, ScanHistoryItem } from "../hooks/use-scanner";
import { format } from "date-fns";

function HamburgerIcon({ open }: { open: boolean }) {
  return (
    <div className="relative w-5 h-4 flex flex-col justify-between" aria-hidden="true">
      <motion.span
        className="block h-0.5 w-full bg-foreground rounded-full origin-center"
        animate={open ? { rotate: 45, y: 7.5 } : { rotate: 0, y: 0 }}
        transition={{ duration: 0.22, ease: "easeInOut" }}
      />
      <motion.span
        className="block h-0.5 w-full bg-foreground rounded-full"
        animate={open ? { opacity: 0, scaleX: 0 } : { opacity: 1, scaleX: 1 }}
        transition={{ duration: 0.15, ease: "easeInOut" }}
      />
      <motion.span
        className="block h-0.5 w-full bg-foreground rounded-full origin-center"
        animate={open ? { rotate: -45, y: -7.5 } : { rotate: 0, y: 0 }}
        transition={{ duration: 0.22, ease: "easeInOut" }}
      />
    </div>
  );
}

function SidebarContents({
  location,
  history,
  activeScanId,
  onNavClick,
  onScanItemClick,
}: {
  location: string;
  history: ScanHistoryItem[];
  activeScanId: string | null;
  onNavClick?: () => void;
  onScanItemClick?: (scan: ScanHistoryItem) => void;
}) {
  return (
    <>
      {/* Brand */}
      <div className="p-6 flex flex-col gap-2 border-b border-border">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-8 w-8 text-primary flex-shrink-0" />
          <h1 className="text-xl font-bold tracking-tight">FinOptic Guard</h1>
        </div>
        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
          Air-gapped AI security scanning.<br />Zero telemetry.
        </p>
        <div className="mt-4 flex items-center justify-center gap-2 bg-primary/10 border border-primary/20 rounded-md py-1.5 px-3">
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse flex-shrink-0" />
          <span className="text-[10px] font-bold text-primary tracking-wider">LOCAL ONLY</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="p-4 flex-1 flex flex-col gap-2">
        <Link
          href="/"
          onClick={onNavClick}
          data-testid="nav-dashboard"
          className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
            location === "/"
              ? "bg-accent text-accent-foreground"
              : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
          }`}
        >
          <LayoutDashboard className="h-4 w-4 flex-shrink-0" />
          <span className="text-sm font-medium">Dashboard</span>
        </Link>

        <Link
          href="/report"
          onClick={onNavClick}
          data-testid="nav-report"
          className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
            location === "/report"
              ? "bg-accent text-accent-foreground"
              : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
          }`}
        >
          <FileText className="h-4 w-4 flex-shrink-0" />
          <span className="text-sm font-medium">Compliance Report</span>
        </Link>

        {/* Recent Scans */}
        <div className="mt-8">
          <div className="flex items-center gap-2 px-3 mb-2">
            <History className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Recent Scans
            </h2>
          </div>
          <div className="flex flex-col gap-1">
            {history.length === 0 ? (
              <div className="px-3 py-2 text-xs text-muted-foreground/50">No history yet</div>
            ) : (
              history.map((scan) => {
                const isActive = scan.id === activeScanId;
                return (
                  <button
                    key={scan.id}
                    type="button"
                    onClick={() => onScanItemClick?.(scan)}
                    data-testid={`history-item-${scan.id}`}
                    className={`w-full text-left px-3 py-2 rounded-md transition-colors cursor-pointer ${
                      isActive
                        ? "bg-primary/15 border border-primary/30 ring-1 ring-primary/20"
                        : "hover:bg-accent/50 border border-transparent"
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className={`text-xs ${isActive ? "text-foreground" : "text-muted-foreground"}`}>
                        {format(scan.timestamp, "MMM d, HH:mm")}
                      </span>
                      <span
                        className={`text-xs font-bold ${
                          scan.score >= 80
                            ? "text-primary"
                            : scan.score >= 50
                            ? "text-warning"
                            : "text-destructive"
                        }`}
                      >
                        {scan.score}/100
                      </span>
                    </div>
                    <div className="text-[10px] text-muted-foreground flex gap-2">
                      <span>{scan.fileCount} files</span>
                      <span>{scan.issueCount} issues</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </nav>
    </>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [location, navigate] = useLocation();
  const { history, activeScanId, restoreScan, loadHistory } = useScanner();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  // Close drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location]);

  // Prevent body scroll when drawer is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const handleScanItemClick = (scan: ScanHistoryItem) => {
    restoreScan(scan);
    navigate("/");
    setMobileOpen(false);
  };

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">

      {/* ── Desktop sidebar (md+) ─────────────────────────────────────── */}
      <aside className="hidden md:flex w-64 border-r border-border bg-card flex-col flex-shrink-0">
        <SidebarContents
          location={location}
          history={history}
          activeScanId={activeScanId}
          onScanItemClick={handleScanItemClick}
        />
      </aside>

      {/* ── Mobile overlay backdrop ───────────────────────────────────── */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="backdrop"
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* ── Mobile slide-out drawer ───────────────────────────────────── */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.aside
            key="drawer"
            className="fixed top-0 left-0 h-full w-72 z-50 bg-card border-r border-border flex flex-col md:hidden shadow-2xl"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 340, damping: 32 }}
          >
            <SidebarContents
              location={location}
              history={history}
              activeScanId={activeScanId}
              onNavClick={() => setMobileOpen(false)}
              onScanItemClick={handleScanItemClick}
            />
          </motion.aside>
        )}
      </AnimatePresence>

      {/* ── Main area ────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Mobile top header bar */}
        <header className="md:hidden flex items-center gap-3 px-4 h-14 border-b border-border bg-card flex-shrink-0">
          <button
            onClick={() => setMobileOpen((o) => !o)}
            data-testid="button-hamburger"
            className="p-2 rounded-md hover:bg-accent/50 transition-colors focus:outline-none"
            aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
          >
            <HamburgerIcon open={mobileOpen} />
          </button>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <span className="font-bold text-sm tracking-tight">FinOptic Guard</span>
          </div>
          <div className="ml-auto flex items-center gap-1.5 bg-primary/10 border border-primary/20 rounded px-2 py-1">
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            <span className="text-[9px] font-bold text-primary tracking-wider">LOCAL ONLY</span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto bg-background">
          {children}
        </main>
      </div>
    </div>
  );
}
