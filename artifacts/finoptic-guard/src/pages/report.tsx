import { Layout } from "../components/layout";
import { useScanner } from "../hooks/use-scanner";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";
import { Download, FileDown, ShieldAlert, Shield, AlertTriangle, Info, CheckCircle2, Lock } from "lucide-react";
import { motion } from "framer-motion";
import { jsPDF } from "jspdf";
import { format } from "date-fns";

const SEVERITY_COLORS: Record<string, string> = {
  critical: "#ff2d55",
  high:     "#f59e0b",
  medium:   "#3b82f6",
  low:      "#6b7280",
};

const CATEGORY_COLORS = ["#ff2d55", "#f59e0b", "#00e676"];

// ── Certificate Hero ────────────────────────────────────────────────────────
function CertificateHero({
  scanDate,
  score,
  fileCount,
  onExportPDF,
  onExportJSON,
}: {
  scanDate: number | null;
  score: number | null;
  fileCount: number | null;
  onExportPDF: (() => void) | null;
  onExportJSON: (() => void) | null;
}) {
  const ready = onExportPDF !== null;
  const scoreColor =
    score === null ? "#00e676"
    : score >= 80 ? "#00e676"
    : score >= 50 ? "#f59e0b"
    : "#ff2d55";

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="flex flex-col items-center text-center w-full max-w-2xl mx-auto"
    >
      {/* Certificate frame */}
      <div
        className="relative w-full rounded-2xl border bg-card p-10 mb-8 overflow-hidden"
        style={{ borderColor: `${scoreColor}30` }}
      >
        {/* Ambient glow */}
        <div
          className="absolute inset-0 opacity-5 pointer-events-none"
          style={{ background: `radial-gradient(ellipse at 50% 0%, ${scoreColor}, transparent 70%)` }}
        />

        {/* Issued by / reference number */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <Lock className="h-3 w-3" style={{ color: scoreColor }} />
          <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-muted-foreground">
            FinOptic Guard  —  Air-Gapped Security Certificate
          </span>
          <Lock className="h-3 w-3" style={{ color: scoreColor }} />
        </div>

        {/* Shield icon */}
        <div
          className="mx-auto w-20 h-20 rounded-full flex items-center justify-center mb-6"
          style={{ backgroundColor: `${scoreColor}15`, border: `1.5px solid ${scoreColor}40` }}
        >
          {ready ? (
            <CheckCircle2 className="h-10 w-10" style={{ color: scoreColor }} />
          ) : (
            <ShieldAlert className="h-10 w-10 opacity-40 text-muted-foreground" />
          )}
        </div>

        {/* Headline */}
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3">
          {ready ? "Your Local Compliance Certificate is Ready." : "No Scan Data Yet."}
        </h1>
        <p className="text-muted-foreground text-sm max-w-md mx-auto leading-relaxed">
          {ready
            ? "This report was generated entirely within your browser. No file contents, secrets, or telemetry were transmitted to any server."
            : "Run a scan on the Dashboard to generate your compliance certificate. All analysis happens locally — no data leaves this machine."}
        </p>

        {/* Scan metadata strip */}
        {ready && scanDate !== null && score !== null && fileCount !== null && (
          <div className="mt-8 flex flex-wrap justify-center gap-6">
            {[
              { label: "Scan Date", value: format(scanDate, "MMM d, yyyy  HH:mm") },
              { label: "Files Audited", value: String(fileCount) },
              { label: "Security Score", value: `${score} / 100`, color: scoreColor },
            ].map(({ label, value, color }) => (
              <div key={label} className="flex flex-col items-center gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">{label}</span>
                <span
                  className="text-lg font-bold tabular-nums"
                  style={color ? { color } : undefined}
                >
                  {value}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Separator */}
        <div className="mt-8 h-px w-full" style={{ background: `linear-gradient(to right, transparent, ${scoreColor}40, transparent)` }} />

        {/* CTA */}
        <div className="mt-8 flex flex-col items-center gap-3">
          <motion.button
            onClick={ready ? onExportPDF! : undefined}
            disabled={!ready}
            data-testid="button-export-pdf"
            whileHover={ready ? { scale: 1.03 } : {}}
            whileTap={ready ? { scale: 0.97 } : {}}
            className="relative flex items-center gap-3 px-10 py-4 rounded-xl font-bold text-base tracking-wide transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed"
            style={ready ? {
              backgroundColor: scoreColor,
              color: "#0a0a0f",
              boxShadow: `0 0 32px ${scoreColor}40, 0 4px 24px ${scoreColor}25`,
            } : { backgroundColor: "#1a1a28", color: "#64748b", border: "1px solid #1e2235" }}
          >
            <FileDown className="h-5 w-5 flex-shrink-0" />
            Download Official PDF
          </motion.button>

          {ready && onExportJSON && (
            <button
              onClick={onExportJSON}
              data-testid="button-export-json"
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <Download className="h-3 w-3" />
              Export raw JSON
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export default function ReportPage() {
  const { currentScan } = useScanner();

  if (!currentScan) {
    return (
      <Layout>
        <div className="min-h-screen flex flex-col items-center justify-center px-6 py-16 text-center">
          <CertificateHero scanDate={null} score={null} fileCount={null} onExportPDF={null} onExportJSON={null} />
        </div>
      </Layout>
    );
  }

  // ── Chart data ─────────────────────────────────────────────────────────────
  const fileIssueCount: Record<string, number> = {};
  const categoryCount: Record<string, number> = {};
  const severityCount: Record<string, number> = { critical: 0, high: 0, medium: 0, low: 0 };

  for (const issue of currentScan.issues) {
    fileIssueCount[issue.file] = (fileIssueCount[issue.file] || 0) + 1;
    categoryCount[issue.category] = (categoryCount[issue.category] || 0) + 1;
    severityCount[issue.severity] = (severityCount[issue.severity] || 0) + 1;
  }

  const barData = Object.entries(fileIssueCount)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const barMaxCount = barData.length > 0 ? Math.max(...barData.map(d => d.count)) : 1;
  const xAxisTicks = Array.from({ length: barMaxCount + 1 }, (_, i) => i);

  const pieData = Object.entries(categoryCount).map(([name, value]) => ({ name, value }));

  // ── PDF export ──────────────────────────────────────────────────────────────
  const handleExportPDF = () => {
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const PAGE_W  = 210;
    const PAGE_H  = 297;
    const MARGIN  = 14;
    const CONTENT_W = PAGE_W - MARGIN * 2;

    // ── Dark palette ──────────────────────────────────────────────────────────
    const C = {
      pageBg:       [10,  10,  20]  as [number,number,number], // near-black obsidian
      surface:      [19,  19,  32]  as [number,number,number], // card surface
      surfaceAlt:   [24,  24,  40]  as [number,number,number], // alternate row
      headerBar:    [8,   8,   16]  as [number,number,number], // top header
      tableHeader:  [14,  14,  26]  as [number,number,number], // column header row
      border:       [36,  38,  60]  as [number,number,number], // divider lines
      textPrimary:  [238, 240, 248] as [number,number,number], // crisp white
      textSecond:   [148, 163, 184] as [number,number,number], // slate-400
      textMuted:    [90,  100, 130] as [number,number,number], // muted slate
      green:        [0,   230, 118] as [number,number,number], // neon green
      colHeader:    [180, 190, 210] as [number,number,number], // table col labels
    };

    // ── Helper: paint dark background on current page ─────────────────────────
    const fillPageBg = () => {
      doc.setFillColor(...C.pageBg);
      doc.rect(0, 0, PAGE_W, PAGE_H, "F");
    };

    // ── Helper: footer ────────────────────────────────────────────────────────
    const addFooter = (pageNum: number, totalPages: number) => {
      doc.setDrawColor(...C.border);
      doc.line(MARGIN, PAGE_H - 10, PAGE_W - MARGIN, PAGE_H - 10);
      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...C.textMuted);
      doc.text(
        `Generated locally by FinOptic Guard  |  No data was transmitted  |  Page ${pageNum} of ${totalPages}`,
        MARGIN,
        PAGE_H - 5,
      );
    };

    // ── Helper: new page with dark bg ─────────────────────────────────────────
    const newPage = () => {
      doc.addPage();
      fillPageBg();
    };

    // ══ PAGE 1 ════════════════════════════════════════════════════════════════
    fillPageBg();

    // Header bar
    doc.setFillColor(...C.headerBar);
    doc.rect(0, 0, PAGE_W, 44, "F");

    // Neon green left accent stripe in header
    doc.setFillColor(...C.green);
    doc.rect(0, 0, 3, 44, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(...C.green);
    doc.text("FinOptic Guard", MARGIN + 2, 18);

    doc.setFontSize(9);
    doc.setTextColor(...C.textSecond);
    doc.text("AI Security & Data Privacy Compliance Report", MARGIN + 2, 27);
    doc.setTextColor(...C.textMuted);
    doc.text("Air-gapped  |  Zero Telemetry  |  100% Local Processing", MARGIN + 2, 34);

    // ── Scan metadata ──
    let y = 56;
    doc.setFontSize(8.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...C.textSecond);
    doc.text(`Report Generated : ${format(new Date(), "PPpp")}`, MARGIN, y);
    y += 6;
    doc.text(`Files Scanned   : ${currentScan.totalFiles}`, MARGIN, y);
    y += 6;
    doc.text(`Lines Analyzed  : ${currentScan.totalLines.toLocaleString()}`, MARGIN, y);
    y += 6;

    const scoreColor: [number, number, number] =
      currentScan.score >= 80 ? [0, 210, 100]
      : currentScan.score >= 50 ? [220, 150, 0]
      : [220, 45, 65];

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...scoreColor);
    doc.text(`Security Score  : ${currentScan.score} / 100`, MARGIN, y);
    y += 14;

    // ── Severity summary boxes ──
    const STATUSES = [
      { label: "Critical", key: "critical", color: [255, 45, 85]  as [number,number,number] },
      { label: "High",     key: "high",     color: [245, 158, 11] as [number,number,number] },
      { label: "Medium",   key: "medium",   color: [59, 130, 246] as [number,number,number] },
      { label: "Low",      key: "low",      color: [107, 114, 128] as [number,number,number] },
    ];
    const BOX_W = (CONTENT_W - 9) / 4;
    STATUSES.forEach(({ label, key, color }, i) => {
      const bx = MARGIN + i * (BOX_W + 3);
      // Dark card background
      doc.setFillColor(...C.surface);
      doc.roundedRect(bx, y, BOX_W, 20, 2, 2, "F");
      // Colored top accent bar
      doc.setFillColor(...color);
      doc.roundedRect(bx, y, BOX_W, 2.5, 1, 1, "F");
      // Count
      doc.setFontSize(15);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...color);
      doc.text(String(severityCount[key] ?? 0), bx + BOX_W / 2, y + 12, { align: "center" });
      // Label
      doc.setFontSize(6.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...C.textMuted);
      doc.text(label.toUpperCase(), bx + BOX_W / 2, y + 18, { align: "center" });
    });
    y += 30;

    // Divider
    doc.setDrawColor(...C.border);
    doc.line(MARGIN, y, PAGE_W - MARGIN, y);
    y += 10;

    // ── Findings Table ──
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.textPrimary);
    doc.text("Security Findings", MARGIN, y);
    y += 8;

    const COL = {
      sev:  { x: MARGIN,       w: 20 },
      file: { x: MARGIN + 20,  w: 44 },
      line: { x: MARGIN + 64,  w: 12 },
      rule: { x: MARGIN + 76,  w: 58 },
      cat:  { x: MARGIN + 134, w: 28 },
    };
    const ROW_H = 7;

    const drawTableHeader = (startY: number) => {
      doc.setFillColor(...C.tableHeader);
      doc.rect(MARGIN, startY, CONTENT_W, ROW_H, "F");
      doc.setFontSize(6.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...C.colHeader);
      doc.text("SEVERITY",  COL.sev.x  + 1, startY + 4.8);
      doc.text("FILE",      COL.file.x + 1, startY + 4.8);
      doc.text("LINE",      COL.line.x + 1, startY + 4.8);
      doc.text("RULE",      COL.rule.x + 1, startY + 4.8);
      doc.text("CATEGORY",  COL.cat.x  + 1, startY + 4.8);
      return startY + ROW_H + 1;
    };

    y = drawTableHeader(y);

    let pageNum = 1;

    if (currentScan.issues.length === 0) {
      doc.setFontSize(9);
      doc.setFont("helvetica", "italic");
      doc.setTextColor(...C.green);
      doc.text("No issues detected. Your code is clean.", MARGIN + 2, y + 6);
      y += 14;
    } else {
      currentScan.issues.forEach((issue, idx) => {
        if (y + ROW_H > PAGE_H - 18) {
          addFooter(pageNum, 0);
          newPage();
          pageNum++;
          y = 20;
          y = drawTableHeader(y);
        }

        // Alternating dark row backgrounds
        if (idx % 2 === 0) {
          doc.setFillColor(...C.surface);
        } else {
          doc.setFillColor(...C.surfaceAlt);
        }
        doc.rect(MARGIN, y, CONTENT_W, ROW_H, "F");

        // Severity left-stripe (colored accent)
        const sc = SEVERITY_COLORS[issue.severity] || "#999";
        const sr = parseInt(sc.slice(1, 3), 16);
        const sg = parseInt(sc.slice(3, 5), 16);
        const sb = parseInt(sc.slice(5, 7), 16);
        doc.setFillColor(sr, sg, sb);
        doc.rect(MARGIN, y, 2, ROW_H, "F");

        doc.setFontSize(6.5);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(sr, sg, sb);
        doc.text(issue.severity.toUpperCase(), COL.sev.x + 3, y + 4.8);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(...C.textPrimary);

        const fileLabel = issue.file.length > 24 ? "…" + issue.file.slice(-23) : issue.file;
        doc.text(fileLabel, COL.file.x + 1, y + 4.8);
        doc.text(String(issue.line), COL.line.x + 1, y + 4.8);

        doc.setTextColor(...C.textSecond);
        const ruleLabel = issue.ruleName.length > 38 ? issue.ruleName.slice(0, 37) + "…" : issue.ruleName;
        doc.text(ruleLabel, COL.rule.x + 1, y + 4.8);

        doc.setTextColor(...C.textMuted);
        doc.text(issue.category, COL.cat.x + 1, y + 4.8);

        y += ROW_H;
      });
    }

    // ── 30-unit gap between table and Remediation section ─────────────────────
    y += 30;

    // ── Remediation Summary ───────────────────────────────────────────────────
    if (y + 30 > PAGE_H - 18) {
      addFooter(pageNum, 0);
      newPage();
      pageNum++;
      y = 20;
    }

    doc.setDrawColor(...C.border);
    doc.line(MARGIN, y, PAGE_W - MARGIN, y);
    y += 10;

    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.textPrimary);
    doc.text("Remediation Summary", MARGIN, y);
    y += 10;

    const seen = new Set<string>();
    for (const issue of currentScan.issues) {
      if (seen.has(issue.ruleName)) continue;
      seen.add(issue.ruleName);

      if (y + 16 > PAGE_H - 18) {
        addFooter(pageNum, 0);
        newPage();
        pageNum++;
        y = 20;
      }

      doc.setFontSize(7.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...C.textPrimary);
      doc.text(`• ${issue.ruleName}`, MARGIN, y);
      y += 5.5;

      doc.setFont("helvetica", "normal");
      doc.setTextColor(...C.textSecond);
      const fixLines = doc.splitTextToSize(issue.fix, CONTENT_W - 6);
      for (const fl of fixLines) {
        if (y + 5 > PAGE_H - 18) {
          addFooter(pageNum, 0);
          newPage();
          pageNum++;
          y = 20;
        }
        doc.text(fl, MARGIN + 4, y);
        y += 4.5;
      }
      y += 4;
    }

    // ── Stamp footers on every page ───────────────────────────────────────────
    const totalPages = pageNum;
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      addFooter(p, totalPages);
    }

    doc.save(`finoptic-compliance-report-${format(new Date(), "yyyy-MM-dd")}.pdf`);
  };

  // ── JSON export ─────────────────────────────────────────────────────────────
  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(currentScan, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `finoptic-scan-${format(new Date(), "yyyy-MM-dd")}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const totalIssues = currentScan.issues.length;
  const critCount = currentScan.issues.filter(i => i.severity === "critical").length;
  const highCount = currentScan.issues.filter(i => i.severity === "high").length;

  return (
    <Layout>
      <div className="p-6 sm:p-8 max-w-6xl mx-auto">
        {/* Premium Certificate Hero */}
        <div className="mb-10">
          <CertificateHero
            scanDate={Date.now()}
            score={currentScan.score}
            fileCount={currentScan.totalFiles}
            onExportPDF={handleExportPDF}
            onExportJSON={handleExportJSON}
          />
        </div>

        {/* Section label */}
        <div className="flex items-center gap-3 mb-6">
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Detailed Findings</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Files Scanned",   value: currentScan.totalFiles,               icon: <Shield className="h-4 w-4" />,        color: "text-primary"     },
            { label: "Total Issues",    value: totalIssues,                           icon: <AlertTriangle className="h-4 w-4" />, color: "text-destructive" },
            { label: "Critical",        value: critCount,                             icon: <AlertTriangle className="h-4 w-4" />, color: "text-destructive" },
            { label: "High Severity",   value: highCount,                             icon: <Info className="h-4 w-4" />,          color: "text-warning"     },
          ].map(({ label, value, icon, color }) => (
            <div key={label} className="bg-card border border-border rounded-xl p-4 flex flex-col gap-1">
              <div className={`flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider`}>
                <span className={color}>{icon}</span>
                {label}
              </div>
              <div className={`text-3xl font-bold tabular-nums ${color}`}>{value}</div>
            </div>
          ))}
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Bar chart */}
          <div className="bg-card border border-border rounded-xl p-6">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-6">
              Top Files by Issue Count
            </h3>
            {barData.length === 0 ? (
              <div className="h-40 flex items-center justify-center text-muted-foreground text-sm">No issues found</div>
            ) : (
              <div style={{ height: Math.min(300, Math.max(90, barData.length * 48 + 36)) }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={barData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="hsl(var(--border))"
                      horizontal={false}
                      vertical={true}
                    />
                    <XAxis
                      type="number"
                      stroke="hsl(var(--muted-foreground))"
                      tick={{ fontSize: 11 }}
                      allowDecimals={false}
                      ticks={xAxisTicks}
                      domain={[0, barMaxCount]}
                    />
                    <YAxis
                      dataKey="name"
                      type="category"
                      width={175}
                      stroke="hsl(var(--muted-foreground))"
                      tick={{ fontSize: 10 }}
                      tickFormatter={(v: string) =>
                        v.length > 20 ? v.slice(0, 20) + "..." : v
                      }
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        borderColor: "hsl(var(--border))",
                        color: "hsl(var(--foreground))",
                        fontSize: 12,
                      }}
                      formatter={(value: number, _name: string, props: { payload?: { name?: string } }) => [
                        `${value} issue${value !== 1 ? "s" : ""}`,
                        props.payload?.name ?? "",
                      ]}
                    />
                    <Bar
                      dataKey="count"
                      fill="#ff2d55"
                      radius={[0, 4, 4, 0]}
                      label={false}
                      maxBarSize={36}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Pie chart */}
          <div className="bg-card border border-border rounded-xl p-6">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-6">
              Issues by Category
            </h3>
            {pieData.filter(d => d.value > 0).length === 0 ? (
              <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">No issues found</div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData.filter(d => d.value > 0)}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {pieData
                        .filter(d => d.value > 0)
                        .map((_, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]}
                          />
                        ))}
                    </Pie>
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        borderColor: "hsl(var(--border))",
                        color: "hsl(var(--foreground))",
                        fontSize: 12,
                      }}
                      formatter={(value: number, name: string) =>
                        value > 0 ? [`${value} issue${value !== 1 ? "s" : ""}`, name] : [null, null]
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Full Issues Table */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-border">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
              All Findings — {totalIssues} {totalIssues === 1 ? "issue" : "issues"}
            </h3>
          </div>
          {totalIssues === 0 ? (
            <div className="p-12 text-center">
              <Shield className="h-10 w-10 text-primary mx-auto mb-3 opacity-60" />
              <p className="text-primary font-semibold">No issues detected. Your code is clean.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider w-24">Severity</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">File</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider w-16">Line</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Rule</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider w-32">Category</th>
                  </tr>
                </thead>
                <tbody>
                  {currentScan.issues.map((issue, idx) => (
                    <tr
                      key={idx}
                      className="border-b border-border/50 hover:bg-muted/20 transition-colors"
                      data-testid={`row-issue-${idx}`}
                    >
                      <td className="px-4 py-3">
                        <span
                          className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider"
                          style={{
                            color: SEVERITY_COLORS[issue.severity],
                            backgroundColor: `${SEVERITY_COLORS[issue.severity]}18`,
                            border: `1px solid ${SEVERITY_COLORS[issue.severity]}40`,
                          }}
                        >
                          {issue.severity}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-foreground/80">{issue.file}</td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{issue.line}</td>
                      <td className="px-4 py-3 text-xs text-foreground">{issue.ruleName}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{issue.category}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
