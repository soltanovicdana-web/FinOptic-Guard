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

// ---------------------------------------------------------------------------
// 1. Hardcoded Secrets & API Keys
// ---------------------------------------------------------------------------
const SECRET_PATTERNS: { name: string; regex: RegExp; severity: Severity; fix: string }[] = [
  {
    name: "OpenAI API Key",
    // Covers classic sk-<48 alphanumeric> and new project keys sk-proj-...
    regex: /sk-(?:proj-)?[a-zA-Z0-9_-]{20,}/g,
    severity: "critical",
    fix: "Remove the key from source code. Store it in an environment variable (e.g. OPENAI_API_KEY) and read it with process.env.OPENAI_API_KEY or os.environ['OPENAI_API_KEY']. Never commit keys to version control.",
  },
  {
    name: "Anthropic API Key",
    // sk-ant-api03-... or sk-ant-<token>
    regex: /sk-ant-(?:api\d+-)?[a-zA-Z0-9_-]{20,}/g,
    severity: "critical",
    fix: "Remove the Anthropic key. Store it in ANTHROPIC_API_KEY env var. Use a secrets manager (Vault, AWS Secrets Manager) in production.",
  },
  {
    name: "AWS Access Key ID",
    regex: /AKIA[0-9A-Z]{16}/g,
    severity: "critical",
    fix: "Rotate this AWS key immediately via IAM. Use IAM roles or aws-vault instead of hardcoded credentials.",
  },
  {
    name: "AWS Secret Access Key",
    regex: /(?:aws_secret_access_key|AWS_SECRET_ACCESS_KEY|aws_secret)\s*[=:]\s*["']?([A-Za-z0-9/+=]{40})["']?/gi,
    severity: "critical",
    fix: "Rotate the AWS secret key immediately. Never hardcode AWS credentials — use IAM roles, instance profiles, or environment variables.",
  },
  {
    name: "Pinecone API Key",
    // UUID-style Pinecone key
    regex: /[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/g,
    severity: "high",
    fix: "Move the Pinecone API key to an environment variable (PINECONE_API_KEY). Regenerate the key if it was ever committed.",
  },
  {
    name: "Hardcoded Password",
    // password =, password:, PASSWORD= etc. followed by a non-empty value
    regex: /\bpassword\s*[=:]\s*["'][^"']{4,}["']/gi,
    severity: "critical",
    fix: "Never hardcode passwords. Use environment variables, a secrets manager, or a credential store. Hash stored passwords with bcrypt or argon2.",
  },
  {
    name: "Hardcoded Secret / Secret Key",
    // secret =, secret_key =, SECRET=, SECRET_KEY= etc.
    regex: /\bsecret(?:_key)?\s*[=:]\s*["'][^"']{4,}["']/gi,
    severity: "critical",
    fix: "Move the secret to an environment variable or secrets manager. Rotate the value if it has been exposed.",
  },
  {
    name: "JWT Secret",
    // JWT_SECRET =, jwtSecret =, jwt_secret: etc.
    regex: /\bjwt[_-]?secret\s*[=:]\s*["'][^"']{4,}["']/gi,
    severity: "critical",
    fix: "Generate a strong random JWT secret (≥256 bits) and store it in JWT_SECRET env var. Never commit it to source control.",
  },
  {
    name: "Hardcoded Auth Token / Bearer Token",
    // token =, auth_token =, bearer token assignment
    regex: /\b(?:auth[_-]?token|access[_-]?token|bearer[_-]?token)\s*[=:]\s*["'][a-zA-Z0-9._\-/+=]{16,}["']/gi,
    severity: "critical",
    fix: "Store access tokens in environment variables or a secrets manager. Rotate the token immediately if exposed.",
  },
  {
    name: "Generic API Key Assignment",
    regex: /\b(?:api[_-]?key|apikey)\s*[=:]\s*["'][a-zA-Z0-9._\-/+=]{16,}["']/gi,
    severity: "high",
    fix: "Move the API key to an environment variable and load it at runtime. Do not hardcode credentials in source files.",
  },
  {
    name: "Private Key Header (PEM)",
    regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/g,
    severity: "critical",
    fix: "Private keys must never be in source code. Store them in a secure key store or HSM. Revoke and regenerate this key immediately.",
  },
];

// ---------------------------------------------------------------------------
// 2. PII Passed to External AI APIs Without Masking
// ---------------------------------------------------------------------------
const PII_IN_FETCH_PATTERNS: { name: string; regex: RegExp; severity: Severity; fix: string }[] = [
  {
    name: "Email Sent to AI API",
    regex: /(?:fetch|axios)\s*\([^)]*(?:openai\.com|anthropic\.com|api\.cohere|generativelanguage\.google)/gi,
    severity: "high",
    fix: "Strip or pseudonymise email addresses before sending data to external AI APIs. Apply PII masking middleware.",
  },
  {
    name: "Password in Request Body",
    regex: /\b(?:body|data|payload)\s*[:=][\s\S]{0,120}?\bpassword\b/gi,
    severity: "critical",
    fix: "Never include raw passwords in API payloads sent to external services. Hash passwords server-side; never transmit them.",
  },
  {
    name: "Credit Card Number in API Call",
    regex: /\b(?:credit_card|creditCard|card_number|cardNumber|pan)\b[^;]{0,80}(?:fetch|axios|openai|anthropic)/gi,
    severity: "critical",
    fix: "Tokenise payment card data via a PCI-compliant vault (e.g. Stripe). Never transmit raw card numbers to AI APIs.",
  },
  {
    name: "Phone Number in API Call",
    regex: /\b(?:phone|phone_number|phoneNumber|mobile)\b[^;]{0,80}(?:fetch|axios|openai|anthropic)/gi,
    severity: "high",
    fix: "Mask or remove phone numbers before sending to external AI endpoints. Apply a PII scrubber in your middleware layer.",
  },
  {
    name: "Social Security Number (SSN)",
    // \b word boundary — properly escaped in regex literal
    regex: /\b\d{3}-\d{2}-\d{4}\b/g,
    severity: "critical",
    fix: "SSNs are highly regulated PII. Redact or tokenise before any processing. Storing raw SSNs requires strict compliance controls.",
  },
  {
    name: "Raw Email Address in Code",
    regex: /\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b/g,
    severity: "medium",
    fix: "Avoid hardcoding real email addresses in source code. Use placeholder values in tests; load real addresses from config at runtime.",
  },
];

// ---------------------------------------------------------------------------
// 3. Shadow / Unauthorised AI Library Imports
// ---------------------------------------------------------------------------
const SHADOW_AI_PACKAGES: { name: string; regex: RegExp; severity: Severity; fix: string }[] = [
  {
    name: "langchain — Shadow AI Framework",
    regex: /["']langchain["']/g,
    severity: "medium",
    fix: "LangChain versions have had multiple breaking changes and vulnerabilities. Evaluate approved alternatives. Ensure the version is explicitly pinned and audited.",
  },
  {
    name: "@langchain/core — Shadow AI Framework",
    regex: /["']@langchain\/[a-z-]+["']/g,
    severity: "medium",
    fix: "Scoped LangChain packages require the same security review. Use the organisation's approved AI gateway client instead.",
  },
  {
    name: "llama-index — Shadow AI Framework",
    regex: /["']llama[-_]?index["']/g,
    severity: "medium",
    fix: "llama-index is not on the approved library list. Use the internal AI gateway client or seek approval before introducing new AI dependencies.",
  },
  {
    name: "openai — Direct SDK (unvetted)",
    regex: /["']openai["']/g,
    severity: "low",
    fix: "Direct OpenAI SDK usage bypasses corporate rate limits, cost controls, and audit logging. Route requests through the internal AI gateway.",
  },
  {
    name: "@anthropic-ai/sdk — Direct SDK (unvetted)",
    regex: /["']@anthropic-ai\/sdk["']/g,
    severity: "low",
    fix: "Use the approved AI gateway instead of calling Anthropic directly to ensure audit trails and cost controls.",
  },
  {
    name: "replicate — Unauthorised AI Platform",
    regex: /["']replicate["']/g,
    severity: "medium",
    fix: "Replicate has not been vetted for data privacy. Do not send customer data to unapproved third-party inference platforms.",
  },
  {
    name: "cohere-ai — Unauthorised AI SDK",
    regex: /["']cohere-ai["']/g,
    severity: "medium",
    fix: "Cohere SDK is not on the approved list. Seek security sign-off before using external AI SDKs in production.",
  },
  {
    name: "@huggingface/inference — Unauthorised SDK",
    regex: /["']@huggingface\/inference["']/g,
    severity: "medium",
    fix: "HuggingFace Inference API is not approved for production PII processing. Use the internal AI gateway or an on-premise model server.",
  },
  {
    name: "together-ai — Unauthorised AI Platform",
    regex: /["']together-ai["']/g,
    severity: "medium",
    fix: "together.ai has not undergone a security review. Do not use unapproved AI inference platforms with customer data.",
  },
  {
    name: "mistralai — Direct SDK (unvetted)",
    regex: /["']@mistralai\/mistralai["']/g,
    severity: "low",
    fix: "Mistral SDK usage should go through the approved AI gateway to maintain audit logs and enforce access controls.",
  },
  {
    name: "groq-sdk — Unauthorised AI SDK",
    regex: /["']groq-sdk["']/g,
    severity: "medium",
    fix: "Groq SDK is not on the approved vendor list. Route AI inference through the internal gateway.",
  },
];

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------
function getScoreDeduction(severity: Severity): number {
  switch (severity) {
    case "critical": return 20;
    case "high":     return 10;
    case "medium":   return 5;
    case "low":      return 2;
    default:         return 0;
  }
}

// ---------------------------------------------------------------------------
// Main scanner
// ---------------------------------------------------------------------------
export async function scanFiles(files: File[]): Promise<ScanResult> {
  const issues: Issue[] = [];
  let totalLines = 0;

  for (const file of files) {
    const text = await file.text();
    // Split on \n (Unix), \r\n (Windows), or \r (old Mac)
    const lines = text.split(/\r?\n|\r/);
    totalLines += lines.length;

    lines.forEach((line, index) => {
      const lineContent = line.trim();
      if (!lineContent) return;

      const checkPatterns = (
        patterns: { name: string; regex: RegExp; severity: Severity; fix: string }[],
        category: "Secrets" | "PII" | "Shadow Libraries",
      ) => {
        for (const pattern of patterns) {
          // Clone the regex to avoid lastIndex state pollution across files/lines
          const re = new RegExp(pattern.regex.source, pattern.regex.flags);
          if (re.test(lineContent)) {
            issues.push({
              file: file.name,
              line: index + 1,
              lineContent: lineContent.length > 120
                ? lineContent.substring(0, 120) + "…"
                : lineContent,
              ruleName: pattern.name,
              severity: pattern.severity,
              fix: pattern.fix,
              category,
            });
          }
        }
      };

      checkPatterns(SECRET_PATTERNS, "Secrets");
      checkPatterns(PII_IN_FETCH_PATTERNS, "PII");
      checkPatterns(SHADOW_AI_PACKAGES, "Shadow Libraries");
    });
  }

  // Deduplicate: same file + line + rule (same line can match multiple char at different positions)
  const seen = new Set<string>();
  const deduped = issues.filter((issue) => {
    const key = `${issue.file}:${issue.line}:${issue.ruleName}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  let score = 100;
  for (const issue of deduped) {
    score -= getScoreDeduction(issue.severity);
  }
  score = Math.max(0, score);

  return {
    issues: deduped,
    score,
    totalFiles: files.length,
    totalLines,
  };
}
