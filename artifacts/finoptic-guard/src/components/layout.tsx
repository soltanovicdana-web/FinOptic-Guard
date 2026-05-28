import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { ShieldCheck, LayoutDashboard, FileText, History } from "lucide-react";
import { useScanner } from "../hooks/use-scanner";
import { format } from "date-fns";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { history, loadHistory } = useScanner();

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card flex flex-col hidden md:flex">
        <div className="p-6 flex flex-col gap-2 border-b border-border">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-8 w-8 text-primary" />
            <h1 className="text-xl font-bold tracking-tight">FinOptic Guard</h1>
          </div>
          <p className="text-xs text-muted-foreground mt-1">Air-gapped AI security scanning.<br/>Zero telemetry.</p>
          <div className="mt-4 flex items-center justify-center gap-2 bg-primary/10 border border-primary/20 rounded-md py-1.5 px-3">
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="text-[10px] font-bold text-primary tracking-wider">LOCAL ONLY</span>
          </div>
        </div>

        <nav className="p-4 flex-1 flex flex-col gap-2">
          <Link href="/" className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${location === "/" ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"}`}>
            <LayoutDashboard className="h-4 w-4" />
            <span className="text-sm font-medium">Dashboard</span>
          </Link>
          <Link href="/report" className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${location === "/report" ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"}`}>
            <FileText className="h-4 w-4" />
            <span className="text-sm font-medium">Compliance Report</span>
          </Link>
          
          <div className="mt-8">
            <div className="flex items-center gap-2 px-3 mb-2">
              <History className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Recent Scans</h2>
            </div>
            <div className="flex flex-col gap-1">
              {history.length === 0 ? (
                <div className="px-3 py-2 text-xs text-muted-foreground/50">No history yet</div>
              ) : (
                history.map((scan) => (
                  <div key={scan.id} className="px-3 py-2 rounded-md hover:bg-accent/50 cursor-default">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs text-muted-foreground">{format(scan.timestamp, "MMM d, HH:mm")}</span>
                      <span className={`text-xs font-bold ${scan.score >= 80 ? "text-primary" : scan.score >= 50 ? "text-warning" : "text-destructive"}`}>
                        {scan.score}/100
                      </span>
                    </div>
                    <div className="text-[10px] text-muted-foreground flex gap-2">
                      <span>{scan.fileCount} files</span>
                      <span>{scan.issueCount} issues</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto bg-background">
        {children}
      </main>
    </div>
  );
}