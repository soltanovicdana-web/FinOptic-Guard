import { useState } from "react";
import { useScanner, Issue, Severity } from "../hooks/use-scanner";
import { AlertCircle, ChevronDown, ChevronUp, CheckCircle2, Copy, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { generateSafeMockCode } from "../lib/mock-code";

export function IssueList() {
  const { currentScan } = useScanner();
  const [filter, setFilter] = useState<Severity | "all">("all");
  const [expandedIssues, setExpandedIssues] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (id: string, code: string) => {
    navigator.clipboard.writeText(code).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  if (!currentScan) return null;

  const toggleExpand = (id: string) => {
    const next = new Set(expandedIssues);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpandedIssues(next);
  };

  const issues = currentScan.issues;
  const filteredIssues = filter === "all" ? issues : issues.filter(i => i.severity === filter);

  // Sort: Critical -> High -> Medium -> Low
  const severityWeight = { critical: 4, high: 3, medium: 2, low: 1 };
  const sortedIssues = [...filteredIssues].sort((a, b) => severityWeight[b.severity] - severityWeight[a.severity]);

  if (issues.length === 0) {
    return (
      <div className="mt-8 bg-card border border-primary/20 rounded-xl p-12 flex flex-col items-center justify-center text-center">
        <CheckCircle2 className="h-16 w-16 text-primary mb-4" />
        <h2 className="text-2xl font-bold text-primary mb-2">Zero Vulnerabilities Detected</h2>
        <p className="text-muted-foreground">Your codebase is clean and secure.</p>
      </div>
    );
  }

  const getBorderColor = (sev: Severity) => {
    switch(sev) {
      case "critical": return "border-l-destructive";
      case "high": return "border-l-destructive/80";
      case "medium": return "border-l-warning";
      case "low": return "border-l-muted-foreground";
    }
  };

  const getBadgeColor = (sev: Severity) => {
    switch(sev) {
      case "critical": return "bg-destructive/10 text-destructive border-destructive/20";
      case "high": return "bg-destructive/10 text-destructive border-destructive/20";
      case "medium": return "bg-warning/10 text-warning border-warning/20";
      case "low": return "bg-muted text-muted-foreground border-border";
    }
  };

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <AlertCircle className="h-5 w-5 text-destructive" />
          Detected Vulnerabilities
        </h2>
        
        <div className="flex gap-2">
          {(["all", "critical", "high", "medium", "low"] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              data-testid={`button-filter-${f}`}
              className={`px-3 py-1 text-xs font-semibold uppercase tracking-wider rounded-full border transition-colors ${
                filter === f 
                  ? "bg-foreground text-background border-foreground" 
                  : "bg-transparent text-muted-foreground border-border hover:border-muted-foreground"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <AnimatePresence>
          {sortedIssues.map((issue, idx) => {
            const id = `${issue.file}-${issue.line}-${issue.ruleName}`;
            const isExpanded = expandedIssues.has(id);
            return (
              <motion.div 
                key={id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2, delay: idx * 0.05 }}
                className={`bg-card border border-border border-l-4 rounded-lg overflow-hidden ${getBorderColor(issue.severity)}`}
              >
                <div 
                  className="p-4 flex items-center justify-between cursor-pointer hover:bg-accent/30 transition-colors"
                  onClick={() => toggleExpand(id)}
                >
                  <div className="flex items-center gap-4">
                    <span className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded border ${getBadgeColor(issue.severity)}`}>
                      {issue.severity}
                    </span>
                    <div>
                      <h4 className="text-sm font-semibold">{issue.ruleName}</h4>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        <span className="font-mono text-foreground/80">{issue.file}</span> : {issue.line}
                      </p>
                    </div>
                  </div>
                  {isExpanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                </div>

                {isExpanded && (() => {
                  const safeCode = generateSafeMockCode(issue);
                  const copyId = `${id}-safe`;
                  const isCopied = copiedId === copyId;
                  return (
                    <div className="px-4 pb-4 pt-2 border-t border-border bg-black/20">
                      {/* Detected snippet */}
                      <div className="mb-4">
                        <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold block mb-1.5">Detected Snippet</span>
                        <pre className="bg-background border border-border rounded p-3 overflow-x-auto text-xs font-mono text-destructive leading-relaxed">
                          <code>{issue.lineContent}</code>
                        </pre>
                      </div>

                      {/* Remediation guidance */}
                      <div className={safeCode ? "mb-4" : ""}>
                        <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold block mb-1.5">Remediation</span>
                        <p className="text-sm text-foreground/80 leading-relaxed">{issue.fix}</p>
                      </div>

                      {/* Safe mock code block */}
                      {safeCode && (
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[10px] text-primary uppercase tracking-widest font-semibold">
                              Generated Safe Code
                            </span>
                            <button
                              onClick={() => handleCopy(copyId, safeCode)}
                              className={`flex items-center gap-1.5 px-2 py-1 rounded text-[10px] font-semibold transition-all ${
                                isCopied
                                  ? "bg-primary/20 text-primary border border-primary/30"
                                  : "bg-secondary text-muted-foreground border border-border hover:border-muted-foreground hover:text-foreground"
                              }`}
                            >
                              {isCopied
                                ? <><Check className="h-3 w-3" /> Copied</>
                                : <><Copy className="h-3 w-3" /> Copy</>
                              }
                            </button>
                          </div>
                          <div className="relative">
                            <pre className="bg-background border border-primary/20 rounded p-3 overflow-x-auto text-xs font-mono text-primary leading-relaxed">
                              <code>{safeCode}</code>
                            </pre>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}