import { useState, useRef } from "react";
import { UploadCloud, FileCode, FolderOpen, RotateCcw } from "lucide-react";
import { useScanner } from "../hooks/use-scanner";

export function DropZone() {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const { startScan, isScanning, currentScan, clearHistory } = useScanner();

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const processFiles = (files: FileList | null) => {
    if (!files) return;
    const allowedExtensions = [".py", ".js", ".ts", ".go", ".env", "package.json"];
    
    const validFiles = Array.from(files).filter(f => {
      const name = f.name.toLowerCase();
      return allowedExtensions.some(ext => name.endsWith(ext)) || name === "package.json" || name === ".env";
    });

    if (validFiles.length > 0) {
      startScan(validFiles);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    processFiles(e.dataTransfer.files);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    processFiles(e.target.files);
  };

  return (
    <div className="flex flex-col gap-4">
      <div 
        className={`relative border-2 border-dashed rounded-xl p-12 flex flex-col items-center justify-center text-center transition-all duration-300 ${
          isDragging 
            ? "border-primary bg-primary/5 shadow-[0_0_30px_rgba(0,255,136,0.1)]" 
            : "border-border bg-card hover:border-muted-foreground/30"
        } ${isScanning ? "opacity-50 pointer-events-none" : ""}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        data-testid="drop-zone"
      >
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background/20 pointer-events-none rounded-xl" />
        
        <UploadCloud className={`h-16 w-16 mb-4 ${isDragging ? "text-primary animate-bounce" : "text-muted-foreground"}`} />
        <h3 className="text-xl font-bold mb-2">Initialize Air-Gapped Scan</h3>
        <p className="text-sm text-muted-foreground max-w-md mb-6">
          Drag and drop code files or directories. All analysis occurs locally in your browser. 
          No data ever leaves this machine.
        </p>
        
        <div className="flex flex-wrap justify-center gap-3 relative z-10">
          <button 
            onClick={() => fileInputRef.current?.click()}
            data-testid="button-select-files"
            className="px-4 py-2 bg-secondary text-secondary-foreground hover:bg-secondary/80 rounded-md text-sm font-medium transition-colors flex items-center gap-2 border border-border"
          >
            <FileCode className="h-4 w-4" /> Select Files
          </button>
          <button 
            onClick={() => folderInputRef.current?.click()}
            data-testid="button-select-directory"
            className="px-4 py-2 bg-secondary text-secondary-foreground hover:bg-secondary/80 rounded-md text-sm font-medium transition-colors flex items-center gap-2 border border-border"
          >
            <FolderOpen className="h-4 w-4" /> Select Directory
          </button>
          {currentScan && (
            <button
              onClick={clearHistory}
              data-testid="button-clear-scan"
              className="px-4 py-2 bg-destructive/10 text-destructive hover:bg-destructive/20 rounded-md text-sm font-medium transition-colors flex items-center gap-2 border border-destructive/30"
            >
              <RotateCcw className="h-4 w-4" /> Reset Scan
            </button>
          )}
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {['.ts', '.js', '.py', '.go', '.env', 'package.json'].map(ext => (
            <span key={ext} className="px-2 py-1 bg-background border border-border rounded text-[10px] font-mono text-muted-foreground">
              {ext}
            </span>
          ))}
        </div>

        <input 
          type="file" 
          multiple 
          ref={fileInputRef} 
          className="hidden" 
          onChange={handleFileInput}
          accept=".py,.js,.ts,.go,.env,application/json"
        />
        <input 
          type="file" 
          // @ts-ignore - webkitdirectory is standard but often missing in TS types
          webkitdirectory="true" 
          directory="" 
          multiple 
          ref={folderInputRef} 
          className="hidden" 
          onChange={handleFileInput}
        />
      </div>

      {isScanning && (
        <div className="h-2 w-full bg-secondary rounded-full overflow-hidden relative">
          <div className="absolute top-0 bottom-0 left-0 w-1/3 bg-primary rounded-full animate-[scan_1.5s_ease-in-out_infinite]" />
        </div>
      )}
    </div>
  );
}