import { Layout } from "../components/layout";
import { useScanner } from "../hooks/use-scanner";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Download, FileDown, ShieldAlert } from "lucide-react";
import jsPDF from "jspdf";
import { format } from "date-fns";

export default function ReportPage() {
  const { currentScan } = useScanner();

  if (!currentScan) {
    return (
      <Layout>
        <div className="p-8 max-w-6xl mx-auto flex flex-col items-center justify-center min-h-[50vh] text-center">
          <ShieldAlert className="h-16 w-16 text-muted-foreground mb-4 opacity-50" />
          <h2 className="text-2xl font-bold text-muted-foreground">No Active Scan Data</h2>
          <p className="text-muted-foreground mt-2">Run a scan on the dashboard to generate a report.</p>
        </div>
      </Layout>
    );
  }

  // Aggregate data for charts
  const fileIssueCount: Record<string, number> = {};
  const categoryCount: Record<string, number> = {};

  currentScan.issues.forEach(i => {
    fileIssueCount[i.file] = (fileIssueCount[i.file] || 0) + 1;
    categoryCount[i.category] = (categoryCount[i.category] || 0) + 1;
  });

  const barData = Object.entries(fileIssueCount)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const pieData = Object.entries(categoryCount).map(([name, value]) => ({ name, value }));
  const COLORS = ['hsl(var(--destructive))', 'hsl(var(--warning))', 'hsl(var(--primary))'];

  const handleExportPDF = () => {
    const doc = new jsPDF();
    
    // Header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(0, 0, 0);
    doc.text("FinOptic Guard - AI Security Compliance Report", 14, 22);
    
    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 100, 100);
    doc.text(`Date: ${format(new Date(), "PPpp")}`, 14, 32);
    doc.text(`Files Scanned: ${currentScan.totalFiles} | Lines Analyzed: ${currentScan.totalLines}`, 14, 38);
    doc.text(`Overall Security Score: ${currentScan.score}/100`, 14, 44);

    let y = 60;
    
    // Issues Table Header
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 0, 0);
    doc.text("Severity", 14, y);
    doc.text("File", 40, y);
    doc.text("Rule", 100, y);
    doc.line(14, y + 2, 196, y + 2);
    y += 10;

    // Issues rows
    doc.setFont("helvetica", "normal");
    currentScan.issues.forEach((issue) => {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      
      // Color coding severity
      if (issue.severity === "critical") doc.setTextColor(255, 0, 0);
      else if (issue.severity === "high") doc.setTextColor(200, 50, 0);
      else if (issue.severity === "medium") doc.setTextColor(200, 150, 0);
      else doc.setTextColor(100, 100, 100);
      
      doc.text(issue.severity.toUpperCase(), 14, y);
      
      doc.setTextColor(50, 50, 50);
      const fileText = issue.file.length > 25 ? issue.file.substring(0, 25) + "..." : issue.file;
      doc.text(`${fileText}:${issue.line}`, 40, y);
      
      const ruleText = issue.ruleName.length > 45 ? issue.ruleName.substring(0, 45) + "..." : issue.ruleName;
      doc.text(ruleText, 100, y);
      
      y += 8;
    });

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text("Generated locally by FinOptic Guard. No data was transmitted.", 14, 290);

    doc.save("finoptic-compliance-report.pdf");
  };

  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(currentScan, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href",     dataStr);
    downloadAnchorNode.setAttribute("download", "finoptic-scan.json");
    document.body.appendChild(downloadAnchorNode); // required for firefox
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  return (
    <Layout>
      <div className="p-8 max-w-6xl mx-auto">
        <header className="mb-8 flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Compliance Report</h1>
            <p className="text-muted-foreground">Detailed breakdown of security findings.</p>
          </div>
          <div className="flex flex-col gap-2 items-end">
            <button 
              onClick={handleExportPDF}
              data-testid="button-export-pdf"
              className="bg-primary text-primary-foreground hover:bg-primary/90 px-6 py-3 rounded-md font-bold flex items-center gap-2 transition-colors"
            >
              <FileDown className="h-5 w-5" /> Generate PDF Report
            </button>
            <button 
              onClick={handleExportJSON}
              data-testid="button-export-json"
              className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
            >
              <Download className="h-3 w-3" /> Download JSON Export
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-card border border-border rounded-xl p-6">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-widest mb-6">Top Files with Issues</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis type="number" stroke="hsl(var(--muted-foreground))" />
                  <YAxis dataKey="name" type="category" width={100} stroke="hsl(var(--muted-foreground))" tick={{fontSize: 12}} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: 'hsl(var(--foreground))' }}
                  />
                  <Bar dataKey="count" fill="hsl(var(--destructive))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl p-6">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-widest mb-6">Issues by Category</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: 'hsl(var(--foreground))' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}