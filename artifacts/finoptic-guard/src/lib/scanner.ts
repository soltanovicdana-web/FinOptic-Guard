export type Severity = "critical" | "high" | "medium" | "low";

export interface Issue {
  file: string;
  line: number;
  lineContent: string;
  ruleName: string;
  severity: Severity;
  fix: string;
  category: "Secrets" | "PII" | "Shadow Libraries";
}

export interface ScanResult {
  issues: Issue[];
  score: number;
  totalFiles: number;
  totalLines: number;
}

const SECRET_PATTERNS = [
  { name: "OpenAI API Key", regex: /sk-[a-zA-Z0-9]{20,}/g, severity: "critical" as Severity },
  { name: "Anthropic API Key", regex: /sk-ant-[a-zA-Z0-9-_]{20,}/g, severity: "critical" as Severity },
  { name: "Pinecone API Key", regex: /[a-z0-9]{8}-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{12}/g, severity: "high" as Severity },
  { name: "AWS Access Key", regex: /AKIA[0-9A-Z]{16}/g, severity: "critical" as Severity },
  { name: "AWS Secret Key", regex: /(?:aws_secret|AWS_SECRET)[_\\s]*[=:][_\\s]*["']?([A-Za-z0-9/+=]{40})["']?/gi, severity: "critical" as Severity },
  { name: "Generic API Key", regex: /(?:api_key|apikey|API_KEY)\\s*[=:]\\s*["']?([a-zA-Z0-9-_]{20,})["']?/gi, severity: "high" as Severity },
];

const PII_IN_FETCH_PATTERNS = [
  { name: "Email in fetch/axios to AI API", regex: /(?:fetch|axios)[^;]*(?:openai|anthropic|api\.openai)[^;]*['"]\\s*\\+\\s*(?:user\.email|email|userEmail)/gi, severity: "high" as Severity },
  { name: "Password in API request", regex: /(?:body|data|payload)[^;]*password[^;]*(?:fetch|axios|openai|anthropic)/gi, severity: "critical" as Severity },
  { name: "Credit card in API call", regex: /(?:credit_card|creditCard|card_number|cardNumber)[^;]*(?:fetch|axios|openai|anthropic)/gi, severity: "critical" as Severity },
  { name: "Phone number in API call", regex: /(?:phone|phoneNumber|phone_number)[^;]*(?:fetch|axios|openai|anthropic)/gi, severity: "high" as Severity },
  { name: "SSN pattern", regex: /\\b\\d{3}-\\d{2}-\\d{4}\\b/g, severity: "critical" as Severity },
  { name: "Raw email address", regex: /\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}\\b/g, severity: "medium" as Severity },
];

const SHADOW_AI_PACKAGES = [
  { name: "langchain (unauthorized)", regex: /["']langchain["']/g, severity: "medium" as Severity },
  { name: "llama-index (unauthorized)", regex: /["']llama[-_]?index["']/g, severity: "medium" as Severity },
  { name: "openai (direct, unvetted)", regex: /["']openai["']/g, severity: "low" as Severity },
  { name: "anthropic (direct, unvetted)", regex: /["']@anthropic-ai\/sdk["']/g, severity: "low" as Severity },
  { name: "replicate (unauthorized)", regex: /["']replicate["']/g, severity: "medium" as Severity },
  { name: "cohere-ai (unauthorized)", regex: /["']cohere-ai["']/g, severity: "medium" as Severity },
  { name: "huggingface (unauthorized)", regex: /["']@huggingface\/inference["']/g, severity: "medium" as Severity },
];

function getScoreDeduction(severity: Severity): number {
  switch (severity) {
    case "critical": return 20;
    case "high": return 10;
    case "medium": return 5;
    case "low": return 2;
    default: return 0;
  }
}

export async function scanFiles(files: File[]): Promise<ScanResult> {
  let issues: Issue[] = [];
  let totalLines = 0;

  for (const file of files) {
    const text = await file.text();
    const lines = text.split("\\n");
    totalLines += lines.length;

    lines.forEach((line, index) => {
      const lineContent = line.trim();
      if (!lineContent) return;
      
      const checkPatterns = (patterns: any[], category: "Secrets" | "PII" | "Shadow Libraries", fixMessage: string) => {
        for (const pattern of patterns) {
          if (pattern.regex.test(lineContent)) {
            issues.push({
              file: file.name,
              line: index + 1,
              lineContent: lineContent.length > 120 ? lineContent.substring(0, 120) + "..." : lineContent,
              ruleName: pattern.name,
              severity: pattern.severity,
              fix: fixMessage,
              category
            });
            // Reset regex state
            pattern.regex.lastIndex = 0;
          }
        }
      };

      checkPatterns(SECRET_PATTERNS, "Secrets", "Move secret to environment variables or a secure vault. Do not hardcode.");
      checkPatterns(PII_IN_FETCH_PATTERNS, "PII", "Mask or remove PII before sending data to external AI APIs.");
      checkPatterns(SHADOW_AI_PACKAGES, "Shadow Libraries", "Use the authorized internal AI gateway client instead of direct SDKs.");
    });
  }

  let score = 100;
  for (const issue of issues) {
    score -= getScoreDeduction(issue.severity);
  }
  score = Math.max(0, score);

  return {
    issues,
    score,
    totalFiles: files.length,
    totalLines
  };
}