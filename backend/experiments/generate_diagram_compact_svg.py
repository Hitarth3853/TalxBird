"""
Generates a compact, publication-quality vector SVG diagram (Figure 2) 
for the FAOM Orchestrated Recruitment Workflow in TalxBird.
Dimensions: 950x620px (Compact, clean IEEE single-figure format).
"""

import os
from pathlib import Path

def generate_compact_svg():
    svg_content = """<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<svg xmlns="http://www.w3.org/2000/svg" width="950" height="620" viewBox="0 0 950 620">
  <defs>
    <style>
      .bg { fill: #FFFFFF; }
      .title { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 16px; font-weight: bold; fill: #0F172A; text-anchor: middle; }
      .subtitle { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 11px; fill: #475569; text-anchor: middle; }
      .lane-hdr { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 12px; font-weight: bold; letter-spacing: 0.5px; fill: #0F172A; text-anchor: middle; }
      .node-txt { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 10.5px; fill: #1E293B; text-anchor: middle; }
      .node-bold { font-weight: bold; }
      .node-sub { font-size: 8.5px; fill: #475569; text-anchor: middle; }
      .badge-txt { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 9px; font-weight: bold; fill: #FFFFFF; text-anchor: middle; }
      .lbl-txt { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 8.5px; fill: #334155; text-anchor: middle; }
      
      /* Connectors */
      .line-main { stroke: #475569; stroke-width: 1.5; fill: none; stroke-linejoin: round; }
      .line-faom { stroke: #4F46E5; stroke-width: 1.75; fill: none; }
      .line-dotted { stroke: #64748B; stroke-width: 1.25; stroke-dasharray: 3,3; fill: none; }
      
      /* Boxes */
      .box-applicant { fill: #F0F9FF; stroke: #0284C7; stroke-width: 1.2; rx: 5px; }
      .box-recruiter { fill: #F0FDF4; stroke: #16A34A; stroke-width: 1.2; rx: 5px; }
      .box-faom { fill: #EEF2FF; stroke: #4F46E5; stroke-width: 1.5; rx: 5px; }
      .box-gate { fill: #FEF3C7; stroke: #D97706; stroke-width: 1.2; rx: 5px; }

      /* Decision Badges */
      .dec-continue { fill: #10B981; rx: 3px; }
      .dec-retry { fill: #F59E0B; rx: 3px; }
      .dec-sleep { fill: #64748B; rx: 3px; }
      .dec-reroute { fill: #8B5CF6; rx: 3px; }
      .dec-review { fill: #F43F5E; rx: 3px; }
      .dec-reject { fill: #DC2626; rx: 3px; }
    </style>

    <!-- Markers -->
    <marker id="arr" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
    </marker>
    <marker id="arr-faom" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#4F46E5" />
    </marker>
    <marker id="arr-green" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#10B981" />
    </marker>
  </defs>

  <!-- Background -->
  <rect class="bg" width="950" height="620" />
  <rect x="10" y="10" width="930" height="600" fill="none" stroke="#E2E8F0" stroke-width="1" rx="6" />

  <!-- Diagram Title -->
  <text x="475" y="32" class="title">Figure 2: TalxBird Recruitment Workflow under FAOM Orchestration</text>
  <text x="475" y="48" class="subtitle">Operational agents, FAOM governance intercepts, and decision routing</text>

  <!-- ========================================================================= -->
  <!-- 3 SWIMLANES -->
  <!-- ========================================================================= -->
  
  <!-- Left Lane: Applicant Pipeline -->
  <rect x="25" y="65" width="285" height="495" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1" rx="5" />
  <text x="167" y="85" class="lane-hdr" fill="#0284C7">APPLICANT PIPELINE</text>

  <!-- Center Lane: FAOM Engine -->
  <rect x="330" y="65" width="290" height="495" fill="#FAF5FF" stroke="#F3E8FF" stroke-width="1" rx="5" />
  <text x="475" y="85" class="lane-hdr" fill="#4F46E5">FAOM ORCHESTRATION ENGINE</text>

  <!-- Right Lane: Recruiter & Infrastructure -->
  <rect x="640" y="65" width="285" height="495" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1" rx="5" />
  <text x="782" y="85" class="lane-hdr" fill="#16A34A">RECRUITER &amp; INFRASTRUCTURE</text>

  <!-- ========================================================================= -->
  <!-- ROW 1: INITIATION -->
  <!-- ========================================================================= -->

  <!-- Resume Upload & Portfolio Agent -->
  <rect x="40" y="105" width="255" height="48" class="box-applicant" />
  <text x="167" y="124" class="node-txt node-bold">A1: Applicant Portfolio Agent</text>
  <text x="167" y="139" class="node-sub">Resume Parsing &amp; CareerDNA Generation</text>

  <!-- FAOM Gateway & Budget Engine -->
  <rect x="345" y="105" width="260" height="48" class="box-faom" />
  <text x="475" y="124" class="node-txt node-bold">P3: AI Budget Engine &amp; Gateway</text>
  <text x="475" y="139" class="node-sub">Token Optimization &amp; Wallet Ledger</text>

  <!-- Recruiter Job Copilot -->
  <rect x="655" y="105" width="255" height="48" class="box-recruiter" />
  <text x="782" y="124" class="node-txt node-bold">R1: Job Creation Copilot</text>
  <text x="782" y="139" class="node-sub">Natural Language to Job Draft JSON</text>

  <!-- Connectors Row 1 -->
  <path d="M 295 129 L 345 129" class="line-faom" marker-end="url(#arr-faom)" />
  <path d="M 655 129 L 605 129" class="line-faom" marker-end="url(#arr-faom)" />

  <!-- ========================================================================= -->
  <!-- ROW 2: PRE-FILTER & JOB EVENT -->
  <!-- ========================================================================= -->

  <!-- Agent A3: Applicant Orchestrator -->
  <rect x="40" y="185" width="255" height="48" class="box-applicant" />
  <text x="167" y="204" class="node-txt node-bold">A3: Applicant Orchestrator</text>
  <text x="167" y="219" class="node-sub">Job Event Listening &amp; Candidate Scanning</text>

  <!-- Job Publish Event -->
  <path d="M 782 153 L 782 209 L 295 209" class="line-main" marker-end="url(#arr)" />
  <text x="540" y="202" class="lbl-txt">Job Publish Event</text>

  <!-- FAOM Pre-Filter Intercept -->
  <rect x="345" y="185" width="260" height="48" class="box-gate" />
  <text x="475" y="204" class="node-txt node-bold">FAOM Gate 1: 8 Pre-Filter Rules</text>
  <text x="475" y="219" class="node-sub">Duplicate, Agent Active, Role, Dept, Salary</text>

  <path d="M 295 209 L 345 209" class="line-faom" marker-end="url(#arr-faom)" />

  <!-- Decision: SLEEP / CONTINUE -->
  <rect x="420" y="243" width="50" height="18" class="dec-sleep" />
  <text x="445" y="255" class="badge-txt">SLEEP</text>

  <rect x="480" y="243" width="60" height="18" class="dec-continue" />
  <text x="510" y="255" class="badge-txt">CONTINUE</text>

  <!-- ========================================================================= -->
  <!-- ROW 3: MATCHING & REASONING -->
  <!-- ========================================================================= -->

  <path d="M 167 233 L 167 285" class="line-main" marker-end="url(#arr)" />

  <!-- Agent A4: AI Matching Engine -->
  <rect x="40" y="285" width="255" height="52" class="box-applicant" />
  <text x="167" y="303" class="node-txt node-bold">A4: AI Matching Engine</text>
  <text x="167" y="316" class="node-sub">4-Factor Score (Exact, Semantic, Exp, Domain)</text>
  <text x="167" y="328" class="node-sub">+ AI Explanation Generation</text>

  <!-- FAOM Gate 2: Engagement & Hash Gate -->
  <rect x="345" y="285" width="260" height="52" class="box-gate" />
  <text x="475" y="303" class="node-txt node-bold">FAOM Gate 2: Job State &amp; Thresholds</text>
  <text x="475" y="316" class="node-sub">State (Dormant?) | Hash Dedup | Score Threshold</text>
  <text x="475" y="328" class="node-sub">Evaluates Score &gt;= Target &amp; Confidence &gt;= 80</text>

  <path d="M 295 311 L 345 311" class="line-faom" marker-end="url(#arr-faom)" />

  <!-- Decision Badges Row 3 -->
  <rect x="355" y="347" width="50" height="18" class="dec-sleep" />
  <text x="380" y="359" class="badge-txt">SLEEP</text>

  <rect x="415" y="347" width="60" height="18" class="dec-reroute" />
  <text x="445" y="359" class="badge-txt">RE-ROUTE</text>

  <rect x="485" y="347" width="50" height="18" class="dec-reject" />
  <text x="510" y="359" class="badge-txt">REJECT</text>

  <rect x="545" y="347" width="60" height="18" class="dec-continue" />
  <text x="575" y="359" class="badge-txt">CONTINUE</text>

  <!-- ========================================================================= -->
  <!-- ROW 4: AUTONOMOUS APPLICATION & RETRY -->
  <!-- ========================================================================= -->

  <path d="M 167 337 L 167 385" class="line-main" marker-end="url(#arr-green)" />

  <!-- Agent A5: Autonomous Application Engine -->
  <rect x="40" y="385" width="255" height="50" class="box-applicant" />
  <text x="167" y="404" class="node-txt node-bold">A5: Autonomous Application Engine</text>
  <text x="167" y="419" class="node-sub">Auto-Applies &amp; Pushes Notifications</text>

  <!-- FAOM Gate 3: Exception & Retry Policy -->
  <rect x="345" y="385" width="260" height="50" class="box-faom" />
  <text x="475" y="404" class="node-txt node-bold">FAOM Exception &amp; Retry Interceptor</text>
  <text x="475" y="419" class="node-sub">Attempt &lt;= 5 Retries (Exponential Backoff)</text>

  <path d="M 295 410 L 345 410" class="line-faom" marker-end="url(#arr-faom)" />

  <!-- Decision Badges Row 4 -->
  <rect x="410" y="445" width="50" height="18" class="dec-retry" />
  <text x="435" y="457" class="badge-txt">RETRY</text>

  <rect x="470" y="445" width="90" height="18" class="dec-review" />
  <text x="515" y="457" class="badge-txt">HUMAN REVIEW</text>

  <!-- Retry Loop Line -->
  <path d="M 435 445 L 435 440 L 167 440 A 1 1 0 0 1 167 435" class="line-dotted" />

  <!-- ========================================================================= -->
  <!-- ROW 5: RECRUITER SELECTION & SETTLEMENT -->
  <!-- ========================================================================= -->

  <!-- Agent R2: Hiring Intelligence -->
  <rect x="655" y="285" width="255" height="52" class="box-recruiter" />
  <text x="782" y="303" class="node-txt node-bold">R2: Hiring Intelligence Engine</text>
  <text x="782" y="318" class="node-sub">Recruiter Activity &amp; Health Score</text>

  <path d="M 782 337 L 782 385" class="line-main" marker-end="url(#arr)" />

  <!-- Agent R3: Resume Selection Agent -->
  <rect x="655" y="385" width="255" height="50" class="box-recruiter" />
  <text x="782" y="404" class="node-txt node-bold">R3: Resume Selection Agent</text>
  <text x="782" y="419" class="node-sub">Bulk Candidate Shortlisting &amp; Hiring Sheets</text>

  <path d="M 295 410 L 655 410" class="line-main" marker-end="url(#arr)" />

  <!-- Final Settlement Box -->
  <rect x="345" y="485" width="260" height="42" fill="#ECFDF5" stroke="#10B981" stroke-width="1.2" rx="5" />
  <text x="475" y="503" class="node-txt node-bold" fill="#065F46">Workflow Settlement &amp; Audit Log</text>
  <text x="475" y="516" class="node-sub">Application Persisted &amp; Ledger Settled</text>

  <path d="M 167 435 L 167 506 L 345 506" class="line-main" marker-end="url(#arr-green)" />
  <path d="M 782 435 L 782 506 L 605 506" class="line-main" marker-end="url(#arr)" />

  <!-- ========================================================================= -->
  <!-- LEGEND (Compact) -->
  <!-- ========================================================================= -->

  <rect x="25" y="570" width="900" height="35" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1" rx="4" />
  <text x="40" y="591" class="node-txt node-bold" text-anchor="start">FAOM Decisions:</text>

  <rect x="145" y="579" width="65" height="17" class="dec-continue" />
  <text x="177" y="591" class="badge-txt">CONTINUE</text>
  
  <rect x="220" y="579" width="55" height="17" class="dec-retry" />
  <text x="247" y="591" class="badge-txt">RETRY</text>
  
  <rect x="285" y="579" width="55" height="17" class="dec-sleep" />
  <text x="312" y="591" class="badge-txt">SLEEP</text>
  
  <rect x="350" y="579" width="65" height="17" class="dec-reroute" />
  <text x="382" y="591" class="badge-txt">RE-ROUTE</text>
  
  <rect x="425" y="579" width="90" height="17" class="dec-review" />
  <text x="470" y="591" class="badge-txt">HUMAN REVIEW</text>
  
  <rect x="525" y="579" width="55" height="17" class="dec-reject" />
  <text x="552" y="591" class="badge-txt">REJECT</text>

  <text x="600" y="591" class="lbl-txt" text-anchor="start">Solid: Direct Execution | Dotted: Retry Loop | Purple: FAOM Intercept</text>

</svg>
"""
    
    out_dir = Path(r"C:\Users\hitarth\OneDrive\Desktop\hitarth\backend\experiments\outputs")
    out_dir.mkdir(parents=True, exist_ok=True)
    out_file = out_dir / "faom_workflow_diagram_compact.svg"
    with open(out_file, "w", encoding="utf-8") as f:
        f.write(svg_content)
    print(f"Generated Compact SVG: {out_file}")

if __name__ == "__main__":
    generate_compact_svg()
