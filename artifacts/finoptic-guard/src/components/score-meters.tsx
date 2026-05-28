import { useScanner } from "../hooks/use-scanner";
import { RadialBarChart, RadialBar, PolarAngleAxis, ResponsiveContainer } from "recharts";

export function ScoreMeters() {
  const { currentScan } = useScanner();

  if (!currentScan) return null;

  const scoreColor = currentScan.score >= 80 ? "hsl(var(--primary))" : currentScan.score >= 50 ? "hsl(var(--warning))" : "hsl(var(--destructive))";

  const data = [
    { name: "Score", value: currentScan.score, fill: scoreColor }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
      <div className="md:col-span-1 bg-card border border-border rounded-xl p-6 flex flex-col items-center justify-center relative overflow-hidden">
        <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-widest mb-4">Security Score</h3>
        <div className="h-32 w-full relative flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart 
              cx="50%" 
              cy="50%" 
              innerRadius="70%" 
              outerRadius="100%" 
              barSize={10} 
              data={data} 
              startAngle={90} 
              endAngle={-270}
            >
              <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
              <RadialBar background={{ fill: 'hsl(var(--secondary))' }} dataKey="value" cornerRadius={10} />
            </RadialBarChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex items-center justify-center flex-col">
            <span className="text-4xl font-bold" style={{ color: scoreColor }}>{currentScan.score}</span>
            <span className="text-[10px] text-muted-foreground">%</span>
          </div>
        </div>
      </div>

      <div className="md:col-span-1 bg-card border border-border rounded-xl p-6 flex flex-col justify-center">
        <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-widest mb-2">Data Leak Risks</h3>
        <div className="flex items-baseline gap-2">
          <span className={`text-4xl font-bold ${currentScan.issues.length > 0 ? "text-destructive" : "text-primary"}`}>
            {currentScan.issues.length}
          </span>
          <span className="text-sm text-muted-foreground">detected</span>
        </div>
      </div>

      <div className="md:col-span-1 bg-card border border-border rounded-xl p-6 flex flex-col justify-center">
        <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-widest mb-2">Files Scanned</h3>
        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-bold text-foreground">
            {currentScan.totalFiles}
          </span>
        </div>
      </div>

      <div className="md:col-span-1 bg-card border border-border rounded-xl p-6 flex flex-col justify-center">
        <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-widest mb-2">Lines Analyzed</h3>
        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-bold text-foreground">
            {currentScan.totalLines.toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );
}