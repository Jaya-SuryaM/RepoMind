from sqlalchemy.orm import Session
from sqlalchemy import desc
import models
import json

def generate_full_project_report(project_id: str, db: Session) -> str:
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise ValueError("Project not found")

    md = []
    md.append(f"# RepoMind Project Report: {project.name}")
    md.append("")

    # 1. Project Overview
    md.append("## Project Overview")
    md.append(f"- **Total Files:** {project.file_count}")
    md.append(f"- **Total Size:** {project.total_size / 1024:.2f} KB")
    if project.detected_languages:
        md.append(f"- **Languages:** {', '.join(project.detected_languages)}")
    md.append("")

    # 2. Code Review Summary
    md.append("## Code Review Summary")
    latest_cr = db.query(models.AnalysisReport).filter(
        models.AnalysisReport.project_id == project_id,
        models.AnalysisReport.report_type == "code_review"
    ).order_by(desc(models.AnalysisReport.created_at)).first()
    
    if latest_cr and latest_cr.report_json:
        rj = latest_cr.report_json
        score = rj.get('overall_score', 'N/A')
        md.append(f"**Overall Score:** {score}/100")
        md.append("")
        
        md.append("### Key Issues")
        critical = len(rj.get("critical_issues", []))
        medium = len(rj.get("medium_issues", []))
        low = len(rj.get("low_issues", []))
        md.append(f"- Critical: {critical}")
        md.append(f"- Medium: {medium}")
        md.append(f"- Low: {low}")
        
        if rj.get("suggestions"):
            md.append("\n### High-Level Suggestions")
            for sug in rj.get("suggestions", [])[:3]:
                md.append(f"- {sug}")
    else:
        md.append("No code review reports available.")
    md.append("")

    # 3. Security Scan Summary
    md.append("## Security Scan Summary")
    latest_sec = db.query(models.AnalysisReport).filter(
        models.AnalysisReport.project_id == project_id,
        models.AnalysisReport.report_type == "security_scan"
    ).order_by(desc(models.AnalysisReport.created_at)).first()
    
    if latest_sec and latest_sec.report_json:
        rj = latest_sec.report_json
        risk = rj.get("overall_risk", "Unknown")
        md.append(f"**Overall Risk:** {risk}")
        
        findings = rj.get("findings", [])
        if findings:
            md.append("\n### Vulnerabilities")
            for f in findings[:5]:
                md.append(f"- **{f.get('severity', 'UNKNOWN')}**: {f.get('title', 'Issue')} in `{f.get('file_path', 'unknown')}`")
    else:
        md.append("No security scan reports available.")
    md.append("")

    # 4. Generated Documentation
    md.append("## Generated Documentation")
    latest_doc = db.query(models.AnalysisReport).filter(
        models.AnalysisReport.project_id == project_id,
        models.AnalysisReport.report_type == "readme"
    ).order_by(desc(models.AnalysisReport.created_at)).first()
    
    if latest_doc and latest_doc.report_json and "readme_content" in latest_doc.report_json:
        md.append("A README has been generated for this project. Below is a brief excerpt:")
        content = latest_doc.report_json["readme_content"]
        lines = content.split('\n')
        excerpt = '\n'.join(lines[:10]) + ("\n..." if len(lines) > 10 else "")
        md.append("```markdown")
        md.append(excerpt)
        md.append("```")
    else:
        md.append("No generated documentation available.")
    md.append("")

    # 5. Development Tasks
    md.append("## Development Tasks")
    tasks = db.query(models.Task).filter(models.Task.project_id == project_id).all()
    if tasks:
        todo = sum(1 for t in tasks if t.status == 'todo')
        in_progress = sum(1 for t in tasks if t.status == 'in_progress')
        done = sum(1 for t in tasks if t.status == 'done')
        
        md.append(f"- **To Do:** {todo}")
        md.append(f"- **In Progress:** {in_progress}")
        md.append(f"- **Done:** {done}")
        
        critical_tasks = [t for t in tasks if t.priority == 'critical' and t.status != 'done']
        if critical_tasks:
            md.append("\n### Pending Critical Tasks")
            for t in critical_tasks[:3]:
                md.append(f"- {t.title}")
    else:
        md.append("No tasks generated for this project.")
    md.append("")

    # 6. Workflow Summary
    md.append("## Workflow Summary")
    latest_wf = db.query(models.WorkflowRun).filter(models.WorkflowRun.project_id == project_id).order_by(desc(models.WorkflowRun.started_at)).first()
    if latest_wf:
        md.append(f"**Latest Workflow:** {latest_wf.workflow_name}")
        md.append(f"**Status:** {latest_wf.status}")
        if latest_wf.error_message:
            md.append(f"\n**Error:** {latest_wf.error_message}")
    else:
        md.append("No agent workflows have been run for this project.")
    md.append("")

    # 7. Final Recommendations
    md.append("## Final Recommendations")
    md.append("Based on the current analysis, we recommend:")
    
    recs = []
    if latest_cr and rj.get('overall_score', 0) < 70:
        recs.append("- The code quality score is below average. Review critical architectural issues.")
    if latest_sec and rj.get("overall_risk") in ["High", "Critical"]:
        recs.append("- Address the high-risk security vulnerabilities immediately to prevent exploitation.")
    if tasks and sum(1 for t in tasks if t.priority == 'critical' and t.status != 'done') > 0:
        recs.append("- Prioritize resolving pending critical tasks in the task board.")
    if not latest_doc:
        recs.append("- Run the Documentation Generator to create a comprehensive README.")
        
    if not recs:
        recs.append("- The project appears to be in good health. Continue monitoring using regular automated analysis.")
        
    for r in recs:
        md.append(r)
        
    return "\n".join(md)
