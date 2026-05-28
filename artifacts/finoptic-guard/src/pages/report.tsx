import { Layout } from "../components/layout";
import { useScanner } from "../hooks/use-scanner";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";
import { Download, FileDown, ShieldAlert, Shield, AlertTriangle, Info } from "lucide-react";
import { jsPDF } from "jspdf";
import { format } from "date-fns";

const SEVERITY_COLORS: Record<string, string> = {
  critical: "#ff2d55",
  high:     "#f59e0b",
  medium:   "#3b82f6",
  low:      "#6b7280",
};

const CATEGORY_COLORS = ["#ff2d55", "#f59e0b", "#00e676"];

export default function ReportPage() {
  const { currentScan } = useScanner();

  if (!currentScan) {
    return (
      <Layout>
        <div className="p-8 max-w-6xl mx-auto flex flex-col items-center justify-center min-h-[60vh] text-center">
          <ShieldAlert className="h-16 w-16 text-muted-foreground mb-4 opacity-30" />
          <h2 className="text-2xl font-bold mb-2">No Scan Data</h2>
          <p className="text-muted-foreground">Run a scan on the Dashboard to generate a compliance report.</p>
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

  const pieData = Object.entries(categoryCount).map(([name, value]) => ({ name, value }));

  // ── PDF export ──────────────────────────────────────────────────────────────
  const handleExportPDF = () => {
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const PAGE_W = 210;
    const PAGE_H = 297;
    const MARGIN = 14;
    const CONTENT_W = PAGE_W - MARGIN * 2;

    // ── Helper: add footer on every page ──
    const addFooter = (pageNum: number, totalPages: number) => {
      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(140, 140, 140);
      doc.text(
        `Generated locally by FinOptic Guard  |  No data was transmitted  |  Page ${pageNum} of ${totalPages}`,
        MARGIN,
        PAGE_H - 6,
      );
      doc.line(MARGIN, PAGE_H - 10, PAGE_W - MARGIN, PAGE_H - 10);
    };

    // ── Page 1: Header + Summary ──
    // Dark header bar
    doc.setFillColor(10, 10, 15);
    doc.rect(0, 0, PAGE_W, 40, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(0, 230, 118);   // neon green
    doc.text("FinOptic Guard", MARGIN, 17);

    doc.setFontSize(9);
    doc.setTextColor(180, 180, 180);
    doc.text("AI Security & Data Privacy Compliance Report", MARGIN, 25);
    doc.setTextColor(100, 100, 120);
    doc.text("Air-gapped  |  Zero Telemetry  |  100% Local Processing", MARGIN, 32);

    // Scan metadata
    let y = 52;
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(80, 80, 80);
    doc.text(`Report Generated : ${format(new Date(), "PPpp")}`, MARGIN, y);
    y += 6;
    doc.text(`Files Scanned   : ${currentScan.totalFiles}`, MARGIN, y);
    y += 6;
    doc.text(`Lines Analyzed  : ${currentScan.totalLines.toLocaleString()}`, MARGIN, y);
    y += 6;

    // Security Score badge
    const scoreColor: [number, number, number] =
      currentScan.score >= 80 ? [0, 200, 100]
      : currentScan.score >= 50 ? [220, 150, 0]
      : [220, 40, 60];
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...scoreColor);
    doc.text(`Security Score  : ${currentScan.score} / 100`, MARGIN, y);
    y += 12;

    // Severity summary boxes
    const STATUSES = [
      { label: "Critical", key: "critical", color: [255, 45, 85] as [number,number,number] },
      { label: "High",     key: "high",     color: [245, 158, 11] as [number,number,number] },
      { label: "Medium",   key: "medium",   color: [59, 130, 246] as [number,number,number] },
      { label: "Low",      key: "low",      color: [107, 114, 128] as [number,number,number] },
    ];
    const BOX_W = (CONTENT_W - 9) / 4;
    STATUSES.forEach(({ label, key, color }, i) => {
      const bx = MARGIN + i * (BOX_W + 3);
      doc.setFillColor(245, 245, 248);
      doc.roundedRect(bx, y, BOX_W, 18, 2, 2, "F");
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...color);
      doc.text(String(severityCount[key] ?? 0), bx + BOX_W / 2, y + 10, { align: "center" });
      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 100, 100);
      doc.text(label, bx + BOX_W / 2, y + 16, { align: "center" });
    });
    y += 28;

    // Section divider
    doc.setDrawColor(220, 220, 230);
    doc.line(MARGIN, y, PAGE_W - MARGIN, y);
    y += 8;

    // ── Findings Table ──
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(20, 20, 30);
    doc.text("Security Findings", MARGIN, y);
    y += 8;

    // Table header row
    const COL = {
      sev:  { x: MARGIN,      w: 20 },
      file: { x: MARGIN + 20, w: 42 },
      line: { x: MARGIN + 62, w: 12 },
      rule: { x: MARGIN + 74, w: 60 },
      cat:  { x: MARGIN + 134, w: 28 },
    };
    const ROW_H = 7;

    const drawTableHeader = (startY: number) => {
      doc.setFillColor(20, 20, 30);
      doc.rect(MARGIN, startY, CONTENT_W, ROW_H, "F");
      doc.setFontSize(7);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(200, 200, 210);
      doc.text("SEVERITY",  COL.sev.x  + 1, startY + 5);
      doc.text("FILE",      COL.file.x + 1, startY + 5);
      doc.text("LINE",      COL.line.x + 1, startY + 5);
      doc.text("RULE",      COL.rule.x + 1, startY + 5);
      doc.text("CATEGORY",  COL.cat.x  + 1, startY + 5);
      return startY + ROW_H + 1;
    };

    y = drawTableHeader(y);

    let pageNum = 1;
    // We'll add pages as needed; track them
    const pages = [pageNum];

    if (currentScan.issues.length === 0) {
      doc.setFontSize(9);
      doc.setFont("helvetica", "italic");
      doc.setTextColor(100, 180, 100);
      doc.text("No issues detected. Your code is clean.", MARGIN + 2, y + 6);
      y += 14;
    } else {
      currentScan.issues.forEach((issue, idx) => {
        // Check if we need a new page (leave room for footer)
        if (y + ROW_H > PAGE_H - 18) {
          addFooter(pageNum, 0); // placeholder total
          doc.addPage();
          pageNum++;
          pages.push(pageNum);
          y = 20;
          y = drawTableHeader(y);
        }

        // Alternating row background
        if (idx % 2 === 0) {
          doc.setFillColor(248, 248, 252);
          doc.rect(MARGIN, y, CONTENT_W, ROW_H, "F");
        }

        // Severity left-stripe
        const sc = SEVERITY_COLORS[issue.severity] || "#999";
        const [sr, sg, sb] = [
          parseInt(sc.slice(1, 3), 16),
          parseInt(sc.slice(3, 5), 16),
          parseInt(sc.slice(5, 7), 16),
        ];
        doc.setFillColor(sr, sg, sb);
        doc.rect(MARGIN, y, 2, ROW_H, "F");

        doc.setFontSize(6.5);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(sr, sg, sb);
        doc.text(issue.severity.toUpperCase(), COL.sev.x + 3, y + 4.5);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(40, 40, 50);

        const fileLabel = issue.file.length > 22 ? "…" + issue.file.slice(-21) : issue.file;
        doc.text(fileLabel, COL.file.x + 1, y + 4.5);
        doc.text(String(issue.line), COL.line.x + 1, y + 4.5);

        const ruleLabel = issue.ruleName.length > 38 ? issue.ruleName.slice(0, 37) + "…" : issue.ruleName;
        doc.text(ruleLabel, COL.rule.x + 1, y + 4.5);
        doc.text(issue.category, COL.cat.x + 1, y + 4.5);

        y += ROW_H;
      });
    }

    y += 10;

    // ── Remediation Guidance Section ──
    if (y + 30 > PAGE_H - 18) {
      addFooter(pageNum, 0);
      doc.addPage();
      pageNum++;
      pages.push(pageNum);
      y = 20;
    }

    doc.setDrawColor(220, 220, 230);
    doc.line(MARGIN, y, PAGE_W - MARGIN, y);
    y += 8;

    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(20, 20, 30);
    doc.text("Remediation Summary", MARGIN, y);
    y += 8;

    // Show unique fix messages per rule (deduplicated)
    const seen = new Set<string>();
    for (const issue of currentScan.issues) {
      if (seen.has(issue.ruleName)) continue;
      seen.add(issue.ruleName);

      if (y + 16 > PAGE_H - 18) {
        addFooter(pageNum, 0);
        doc.addPage();
        pageNum++;
        pages.push(pageNum);
        y = 20;
      }

      doc.setFontSize(7.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(30, 30, 40);
      doc.text(`• ${issue.ruleName}`, MARGIN, y);
      y += 5;

      doc.setFont("helvetica", "normal");
      doc.setTextColor(80, 80, 90);
      const fixLines = doc.splitTextToSize(issue.fix, CONTENT_W - 6);
      for (const fl of fixLines) {
        if (y + 5 > PAGE_H - 18) {
          addFooter(pageNum, 0);
          doc.addPage();
          pageNum++;
          pages.push(pageNum);
          y = 20;
        }
        doc.text(fl, MARGIN + 4, y);
        y += 4.5;
      }
      y += 3;
    }

    // ── Add footer to all pages with correct total ──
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
      <div className="p-8 max-w-6xl mx-auto">
        {/* Header */}
        <header className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-1">Compliance Report</h1>
            <p className="text-muted-foreground text-sm">
              Detailed breakdown of all security findings from the latest scan.
            </p>
          </div>
          <div className="flex flex-col gap-2 items-stretch sm:items-end">
            <button
              onClick={handleExportPDF}
              data-testid="button-export-pdf"
              className="bg-primary text-primary-foreground hover:bg-primary/80 px-6 py-3 rounded-md font-bold flex items-center gap-2 transition-all duration-150 active:scale-95 shadow-lg shadow-primary/20"
            >
              <FileDown className="h-5 w-5" />
              Generate Certified Compliance Report (PDF)
            </button>
            <button
              onClick={handleExportJSON}
              data-testid="button-export-json"
              className="text-xs text-muted-foreground hover:text-foreground flex items-center justify-end gap-1.5 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Download JSON Export
            </button>
          </div>
        </header>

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
              <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">No issues found</div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                    <XAxis type="number" stroke="hsl(var(--muted-foreground))" tick={{ fontSize: 11 }} allowDecimals={false} />
                    <YAxis
                      dataKey="name"
                      type="category"
                      width={90}
                      stroke="hsl(var(--muted-foreground))"
                      tick={{ fontSize: 10 }}
                      tickFormatter={(v: string) => v.length > 14 ? "…" + v.slice(-13) : v}
                    />
                    <Tooltip
                      contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", color: "hsl(var(--foreground))", fontSize: 12 }}
                    />
                    <Bar dataKey="count" fill="#ff2d55" radius={[0, 4, 4, 0]} label={false} />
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
            {pieData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">No issues found</div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {pieData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} />
                      ))}
                    </Pie>
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", color: "hsl(var(--foreground))", fontSize: 12 }}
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
