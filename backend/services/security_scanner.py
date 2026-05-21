import os
import re
import uuid
import logging
import datetime
from sqlalchemy.orm import Session
from models import ProjectFile, AnalysisReport

logger = logging.getLogger(__name__)

# Basic rule-based patterns for security scanning
SECURITY_RULES = [
    {
        "id": "SEC-001",
        "severity": "critical",
        "type": "hardcoded_secret",
        "pattern": r"(?i)(api_key|apikey|secret_key|secret|password|passwd|pwd|token|access_token)[\s]*=[\s]*[\'\"][a-zA-Z0-9_\-\+]{10,}[\'\"]",
        "issue": "Potential hardcoded secret or password.",
        "suggested_fix": "Use environment variables or a secure secret manager instead of hardcoding secrets."
    },
    {
        "id": "SEC-002",
        "severity": "high",
        "type": "unsafe_eval",
        "pattern": r"\beval\s*\(",
        "issue": "Usage of unsafe eval() detected.",
        "suggested_fix": "Avoid using eval(). Use safer alternatives like JSON.parse() or literal_eval()."
    },
    {
        "id": "SEC-003",
        "severity": "high",
        "type": "sql_injection",
        "pattern": r"(?i)SELECT\s+.*?\s+FROM\s+.*?\s+WHERE\s+.*?\s*=\s*[\'\"]?\s*\+\s*[a-zA-Z0-9_]+",
        "issue": "Potential SQL injection vulnerability via string concatenation.",
        "suggested_fix": "Use parameterized queries or ORM methods instead of string concatenation."
    },
    {
        "id": "SEC-004",
        "severity": "medium",
        "type": "cors_wildcard",
        "pattern": r"(?i)Access-Control-Allow-Origin[\s]*:[\s]*[\'\"]\*[\'\"]",
        "issue": "Insecure CORS policy using a wildcard (*).",
        "suggested_fix": "Restrict CORS policy to specific trusted domains."
    },
    {
        "id": "SEC-005",
        "severity": "critical",
        "type": "private_key",
        "pattern": r"-----BEGIN (RSA|OPENSSH|DSA|EC|PGP) PRIVATE KEY-----",
        "issue": "Exposed private key detected.",
        "suggested_fix": "Remove private keys from source code immediately and revoke them."
    },
    {
        "id": "SEC-006",
        "severity": "medium",
        "type": "debug_mode",
        "pattern": r"(?i)DEBUG[\s]*=[\s]*(True|true|1)",
        "issue": "Debug mode appears to be enabled.",
        "suggested_fix": "Ensure debug mode is disabled (False) in production environments."
    }
]

def run_security_scan(project_id: str, db: Session) -> dict:
    files = db.query(ProjectFile).filter(ProjectFile.project_id == project_id).all()
    if not files:
        raise ValueError("No files found for this project.")
        
    project_dir = os.path.join(os.path.dirname(__file__), "..", "storage", "projects", project_id)
    
    critical_issues = []
    medium_issues = []
    low_issues = []
    
    for f in files:
        full_path = os.path.join(project_dir, f.file_path)
        if not os.path.exists(full_path):
            continue
            
        try:
            with open(full_path, "r", encoding="utf-8") as file_obj:
                lines = file_obj.readlines()
                
            for i, line in enumerate(lines):
                # Skip overly long lines
                if len(line) > 500:
                    continue
                    
                for rule in SECURITY_RULES:
                    match = re.search(rule["pattern"], line)
                    if match:
                        issue_obj = {
                            "severity": rule["severity"],
                            "file_path": f.file_path,
                            "line": i + 1,
                            "issue": rule["issue"],
                            "evidence": line.strip()[:100],
                            "suggested_fix": rule["suggested_fix"]
                        }
                        
                        if rule["severity"] in ["critical", "high"]:
                            critical_issues.append(issue_obj)
                        elif rule["severity"] == "medium":
                            medium_issues.append(issue_obj)
                        else:
                            low_issues.append(issue_obj)
                            
        except UnicodeDecodeError:
            pass # Skip binary files
        except Exception as e:
            logger.error(f"Error scanning file {f.file_path}: {e}")
            
    # Calculate Risk
    risk_score = 0
    risk_score += len(critical_issues) * 20
    risk_score += len(medium_issues) * 10
    risk_score += len(low_issues) * 2
    risk_score = min(risk_score, 100)
    
    if risk_score >= 60 or len(critical_issues) > 0:
        overall_risk = "high"
    elif risk_score >= 30 or len(medium_issues) > 0:
        overall_risk = "medium"
    else:
        overall_risk = "low"
        
    summary = f"Security scan complete. Found {len(critical_issues)} critical, {len(medium_issues)} medium, and {len(low_issues)} low issues."
    
    # Save to AnalysisReport
    report_id = str(uuid.uuid4())
    report_data = {
        "overall_risk": overall_risk,
        "risk_score": risk_score,
        "summary": summary,
        "critical_issues": critical_issues,
        "medium_issues": medium_issues,
        "low_issues": low_issues
    }
    
    report = AnalysisReport(
        id=report_id,
        project_id=project_id,
        report_type="security_scan",
        created_at=datetime.datetime.utcnow(),
        overall_score=100 - risk_score,
        summary=summary,
        report_json=report_data
    )
    db.add(report)
    db.commit()
    
    return {**report_data, "report_id": report_id}
