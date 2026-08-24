"""
Generates an IEEE-style publication-quality vector SVG diagram (Figure 2) 
for the FAOM Orchestrated Recruitment Workflow in TalxBird.
"""

import os
from pathlib import Path

def generate_svg():
    svg_content = """<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1850" viewBox="0 0 1200 1850">
  <defs>
    <style>
      .bg { fill: #FFFFFF; }
      .title { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 20px; font-weight: bold; fill: #1E293B; text-anchor: middle; }
      .subtitle { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 13px; font-style: italic; fill: #475569; text-anchor: middle; }
      .section-hdr { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 13px; font-weight: bold; letter-spacing: 0.5px; fill: #0F172A; }
      .node-txt { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 11px; fill: #1E293B; text-anchor: middle; }
      .node-bold { font-weight: bold; }
      .node-sub { font-size: 9.5px; fill: #475569; text-anchor: middle; }
      .code-txt { font-family: 'Courier New', Courier, monospace; font-size: 9.5px; fill: #334155; text-anchor: middle; }
      .badge-txt { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 10px; font-weight: bold; fill: #FFFFFF; text-anchor: middle; }
      .label-txt { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 10px; font-weight: 600; fill: #334155; }
      
      /* Connectors */
      .line-main { stroke: #475569; stroke-width: 1.75; fill: none; stroke-linejoin: round; }
      .line-dashed { stroke: #64748B; stroke-width: 1.5; stroke-dasharray: 4,3; fill: none; }
      .line-faom { stroke: #4F46E5; stroke-width: 2; fill: none; }
      
      /* Boxes */
      .box-applicant { fill: #F0F9FF; stroke: #0284C7; stroke-width: 1.5; rx: 6px; }
      .box-recruiter { fill: #F0FDF4; stroke: #16A34A; stroke-width: 1.5; rx: 6px; }
      .box-faom { fill: #EEF2FF; stroke: #4F46E5; stroke-width: 2; rx: 6px; }
      .box-infra { fill: #F8FAFC; stroke: #64748B; stroke-width: 1.5; rx: 6px; }
      .box-gate { fill: #FEF3C7; stroke: #D97706; stroke-width: 1.5; rx: 6px; }
      .box-action { fill: #FFFFFF; stroke: #94A3B8; stroke-width: 1.2; rx: 5px; }

      /* Decision Badges */
      .dec-continue { fill: #10B981; rx: 3px; }
      .dec-retry { fill: #F59E0B; rx: 3px; }
      .dec-sleep { fill: #64748B; rx: 3px; }
      .dec-reroute { fill: #8B5CF6; rx: 3px; }
      .dec-review { fill: #F43F5E; rx: 3px; }
      .dec-reject { fill: #DC2626; rx: 3px; }
    </style>

    <!-- Arrowhead markers -->
    <marker id="arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
    </marker>
    <marker id="arr-faom" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#4F46E5" />
    </marker>
    <marker id="arr-green" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#10B981" />
    </marker>
    <marker id="arr-amber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#F59E0B" />
    </marker>
    <marker id="arr-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#DC2626" />
    </marker>
  </defs>

  <!-- Background -->
  <rect class="bg" width="1200" height="1850" />
  
  <!-- Outer Frame -->
  <rect x="15" y="15" width="1170" height="1820" fill="none" stroke="#CBD5E1" stroke-width="1" rx="8" />

  <!-- Diagram Title -->
  <text x="600" y="45" class="title">Figure 2: End-to-End TalxBird Recruitment Workflow under FAOM Multi-Agent Orchestration</text>
  <text x="600" y="65" class="subtitle">Complete runtime lifecycle showing operational agent sequences, FAOM governance intercepts, state signals, and orchestration decisions</text>

  <!-- ========================================================================= -->
  <!-- COLUMN BACKGROUND CONTAINERS -->
  <!-- ========================================================================= -->
  
  <!-- Left Swimlane: Applicant Pipeline -->
  <rect x="40" y="90" width="340" height="1720" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1" rx="6" />
  <text x="210" y="115" class="section-hdr" text-anchor="middle" fill="#0284C7">APPLICANT PIPELINE</text>

  <!-- Center Swimlane: FAOM Governance & Orchestration Core -->
  <rect x="400" y="90" width="400" height="1720" fill="#FAF5FF" stroke="#F3E8FF" stroke-width="1" rx="6" />
  <text x="600" y="115" class="section-hdr" text-anchor="middle" fill="#4F46E5">FAOM ORCHESTRATION LAYER (Governance Engine)</text>

  <!-- Right Swimlane: Recruiter Pipeline & Platform Services -->
  <rect x="820" y="90" width="340" height="1720" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1" rx="6" />
  <text x="990" y="115" class="section-hdr" text-anchor="middle" fill="#16A34A">RECRUITER PIPELINE &amp; SERVICES</text>

  <!-- ========================================================================= -->
  <!-- STAGE 1: INITIATION & PORTFOLIO GENERATION -->
  <!-- ========================================================================= -->

  <!-- Recruiter Job Draft Creation -->
  <rect x="840" y="140" width="300" height="70" class="box-recruiter" />
  <text x="990" y="163" class="node-txt node-bold">Agent R1: Job Creation Copilot</text>
  <text x="990" y="178" class="code-txt">POST /api/v1/job-creation-agent/generate</text>
  <text x="990" y="193" class="node-sub">Generates structured JobDraft JSON schema</text>

  <!-- Applicant Resume Upload -->
  <rect x="60" y="140" width="300" height="70" class="box-applicant" />
  <text x="210" y="163" class="node-txt node-bold">Stage 1.1: Resume Upload &amp; Parsing</text>
  <text x="210" y="178" class="code-txt">POST /api/storage/upload-resume</text>
  <text x="210" y="193" class="node-sub">Stores in S3; extracts text via pypdf</text>

  <!-- Connector from Upload to Agent A1 -->
  <path d="M 210 210 L 210 240" class="line-main" marker-end="url(#arr)" />

  <!-- Agent A1: Portfolio Agent -->
  <rect x="60" y="240" width="300" height="70" class="box-applicant" />
  <text x="210" y="263" class="node-txt node-bold">Agent A1: Applicant Portfolio Agent</text>
  <text x="210" y="278" class="code-txt">applicant_portfolio_agent.py</text>
  <text x="210" y="293" class="node-sub">Computes SHA-256 source_hash of profile</text>

  <!-- Horizontal Intercept to FAOM Hash Dedup -->
  <path d="M 360 275 L 430 275" class="line-faom" marker-end="url(#arr-faom)" />

  <!-- FAOM Intercept 1: Hash Dedup Gate -->
  <rect x="430" y="245" width="340" height="60" class="box-faom" />
  <text x="600" y="266" class="node-txt node-bold">FAOM Intercept 1: Source Hash Dedup Gate</text>
  <text x="600" y="281" class="node-sub">Evaluates: source_hash == previous_source_hash</text>
  <text x="600" y="295" class="code-txt">Reads: applicant_portfolios.source_hash</text>

  <!-- FAOM Decision Branch: Sleep vs Continue -->
  <!-- Branch 1: Sleep -->
  <path d="M 770 275 L 785 275 L 785 330 L 750 330" class="line-main" marker-end="url(#arr)" />
  <rect x="630" y="318" width="120" height="24" class="dec-sleep" />
  <text x="690" y="334" class="badge-txt">FAOM: SLEEP</text>
  <text x="795" y="305" class="label-txt">If Hash Unchanged</text>
  <text x="795" y="318" class="node-sub">(Skip LLM call)</text>

  <!-- Branch 2: Continue (To AI Gateway) -->
  <path d="M 600 305 L 600 360" class="line-main" marker-end="url(#arr-green)" />
  <rect x="540" y="325" width="120" height="24" class="dec-continue" />
  <text x="600" y="341" class="badge-txt">FAOM: CONTINUE</text>

  <!-- ========================================================================= -->
  <!-- STAGE 2: AI GATEWAY & GOVERNANCE PIPELINE (Central Platform Infrastructure) -->
  <!-- ========================================================================= -->
  
  <rect x="430" y="360" width="340" height="110" class="box-faom" />
  <text x="600" y="382" class="node-txt node-bold">Agent P3: AI Budget Engine &amp; Gateway Interceptor</text>
  <text x="600" y="397" class="code-txt">ai/token_optimizer.py &amp; ai/budget_engine.py</text>
  <text x="600" y="413" class="node-sub">Evaluates: Wallet Balance, Feature Quota, Context Size</text>
  <text x="600" y="428" class="node-sub">Applies: Context Reduction Strategies 1–5 (if oversized)</text>
  <text x="600" y="443" class="node-sub">Generates: ExecutionContract &amp; Wallet Credit Reservation</text>

  <!-- Execution Pass back to Agent A1 -->
  <path d="M 430 415 L 210 415 L 210 330" class="line-main" marker-end="url(#arr)" />
  <text x="320" y="408" class="label-txt">Persists Portfolio v2 &amp; CareerDNA</text>

  <!-- ========================================================================= -->
  <!-- STAGE 3: JOB PUBLISHING & APPLICANT ORCHESTRATION -->
  <!-- ========================================================================= -->

  <!-- Recruiter Job Publish -->
  <path d="M 990 210 L 990 490" class="line-main" marker-end="url(#arr)" />
  <rect x="840" y="490" width="300" height="60" class="box-recruiter" />
  <text x="990" y="513" class="node-txt node-bold">Job Publish Event Trigger</text>
  <text x="990" y="528" class="code-txt">POST /api/jobs (status='published')</text>
  <text x="990" y="541" class="node-sub">Dispatches Celery: handle_new_job_event</text>

  <!-- Dispatch line across to Agent A3 -->
  <path d="M 840 520 L 360 520" class="line-faom" marker-end="url(#arr-faom)" />
  <text x="600" y="512" class="label-txt" text-anchor="middle">Triggers Applicant Orchestrator Pipeline</text>

  <!-- Agent A3: Applicant Orchestrator -->
  <rect x="60" y="490" width="300" height="70" class="box-applicant" />
  <text x="210" y="513" class="node-txt node-bold">Agent A3: Applicant Orchestrator</text>
  <text x="210" y="528" class="code-txt">services/agent_orchestrator.py</text>
  <text x="210" y="543" class="node-sub">Queries eligible candidates (career_agent.enabled=True)</text>

  <!-- Intercept to 8 Pre-Filter checks -->
  <path d="M 210 560 L 210 590" class="line-main" marker-end="url(#arr)" />

  <!-- FAOM Intercept 2: 8-Dimension Pre-Filter -->
  <rect x="60" y="590" width="300" height="85" class="box-gate" />
  <text x="210" y="612" class="node-txt node-bold">FAOM Intercept 2: 8 Pre-Filter Dimensions</text>
  <text x="210" y="627" class="node-sub">1. Duplicate App Check  2. Agent Active Flag</text>
  <text x="210" y="641" class="node-sub">3. Blocked Companies    4. Dept/Role Filter</text>
  <text x="210" y="655" class="node-sub">5. Location / Salary    6. Experience Level</text>

  <!-- Branch: Filter Fail -> SLEEP -->
  <path d="M 360 632 L 430 632" class="line-main" marker-end="url(#arr)" />
  <rect x="430" y="620" width="110" height="24" class="dec-sleep" />
  <text x="485" y="636" class="badge-txt">FAOM: SLEEP</text>
  <text x="550" y="635" class="node-sub">Logs CareerAgentActivity: SKIP</text>

  <!-- Branch: Filter Pass -> CONTINUE -->
  <path d="M 210 675 L 210 710" class="line-main" marker-end="url(#arr-green)" />
  <rect x="150" y="680" width="120" height="24" class="dec-continue" />
  <text x="210" y="696" class="badge-txt">FAOM: CONTINUE</text>

  <!-- ========================================================================= -->
  <!-- STAGE 4: AI MATCHING ENGINE & REASONING -->
  <!-- ========================================================================= -->

  <!-- Agent A4: AI Matching Engine -->
  <rect x="60" y="710" width="300" height="75" class="box-applicant" />
  <text x="210" y="732" class="node-txt node-bold">Agent A4: AI Matching Engine</text>
  <text x="210" y="747" class="code-txt">services/matching_engine.py</text>
  <text x="210" y="762" class="node-sub">Task: evaluate_job_for_user</text>

  <!-- Intercept to Job Engagement Check -->
  <path d="M 360 747 L 430 747" class="line-faom" marker-end="url(#arr-faom)" />

  <!-- FAOM Intercept 3: Hiring Intelligence Engagement Check -->
  <rect x="430" y="720" width="340" height="55" class="box-faom" />
  <text x="600" y="740" class="node-txt node-bold">FAOM Intercept 3: Job Engagement State Check</text>
  <text x="600" y="755" class="node-sub">Reads: Job.engagement_state via HiringIntelligenceEngine</text>

  <!-- Branch: Dormant/Closed -> RE-ROUTE -->
  <path d="M 770 747 L 800 747 L 800 795 L 750 795" class="line-main" marker-end="url(#arr)" />
  <rect x="630" y="783" width="120" height="24" class="dec-reroute" />
  <text x="690" y="799" class="badge-txt">FAOM: RE-ROUTE</text>
  <text x="810" y="765" class="label-txt">If Dormant/Paused/Closed</text>
  <text x="810" y="778" class="node-sub">(Logs SKIP_DORMANT; blocks AI)</text>

  <!-- Branch: Active -> Deterministic Score -->
  <path d="M 210 785 L 210 820" class="line-main" marker-end="url(#arr)" />

  <!-- Deterministic Score Computation Box -->
  <rect x="60" y="820" width="300" height="75" class="box-action" />
  <text x="210" y="842" class="node-txt node-bold">4-Factor Deterministic Match Scoring</text>
  <text x="210" y="857" class="code-txt">Score = 0.40*Exact + 0.30*Semantic + 0.15*Exp + 0.15*Domain</text>
  <text x="210" y="872" class="node-sub">Local Cosine Similarity via DynamicContextAssembler</text>

  <path d="M 210 895 L 210 930" class="line-main" marker-end="url(#arr)" />

  <!-- FAOM Intercept 4: Match Metadata Hash Check -->
  <rect x="60" y="930" width="300" height="60" class="box-gate" />
  <text x="210" y="951" class="node-txt node-bold">FAOM Intercept 4: Metadata Hash Check</text>
  <text x="210" y="966" class="node-sub">Evaluates: metadata_hash == current_match_hash</text>

  <!-- Hash Unchanged -> SLEEP -->
  <path d="M 360 960 L 430 960" class="line-main" marker-end="url(#arr)" />
  <rect x="430" y="948" width="110" height="24" class="dec-sleep" />
  <text x="485" y="964" class="badge-txt">FAOM: SLEEP</text>
  <text x="550" y="963" class="node-sub">Match up-to-date; skip LLM</text>

  <!-- Hash Changed -> AI Explanation via Gateway -->
  <path d="M 210 990 L 210 1025" class="line-main" marker-end="url(#arr)" />

  <rect x="60" y="1025" width="300" height="65" class="box-faom" />
  <text x="210" y="1046" class="node-txt node-bold">LLM Explanation Generation</text>
  <text x="210" y="1060" class="code-txt">AIGateway.generate_structured_json()</text>
  <text x="210" y="1074" class="node-sub">Schema: MATCH_EXPLANATION_SCHEMA</text>

  <!-- Fallback connection from LLM Fail -> FallbackEngine -->
  <path d="M 360 1057 L 430 1057" class="line-main" marker-end="url(#arr)" />
  <rect x="430" y="1045" width="130" height="24" class="dec-reroute" />
  <text x="495" y="1061" class="badge-txt">FAOM: RE-ROUTE</text>
  <text x="570" y="1060" class="node-sub">If LLM Times out -> FallbackEngine (confidence=0)</text>

  <!-- Threshold Evaluation Box -->
  <path d="M 210 1090 L 210 1125" class="line-main" marker-end="url(#arr)" />

  <rect x="60" y="1125" width="300" height="65" class="box-gate" />
  <text x="210" y="1146" class="node-txt node-bold">FAOM Threshold Gate</text>
  <text x="210" y="1161" class="node-sub">Check 1: final_score % &gt;= auto_apply_threshold</text>
  <text x="210" y="1175" class="node-sub">Check 2: confidence_score &gt;= 80</text>

  <!-- Branch: Threshold Fail -> SLEEP -->
  <path d="M 360 1157 L 430 1157" class="line-main" marker-end="url(#arr)" />
  <rect x="430" y="1145" width="110" height="24" class="dec-sleep" />
  <text x="485" y="1161" class="badge-txt">FAOM: SLEEP</text>
  <text x="550" y="1160" class="node-sub">Logs SKIP; no application</text>

  <!-- Branch: Threshold Pass -> CONTINUE -->
  <path d="M 210 1190 L 210 1225" class="line-main" marker-end="url(#arr-green)" />
  <rect x="150" y="1198" width="120" height="24" class="dec-continue" />
  <text x="210" y="1214" class="badge-txt">FAOM: CONTINUE</text>

  <!-- ========================================================================= -->
  <!-- STAGE 5: AUTONOMOUS APPLICATION ENGINE & RETRY POLICY -->
  <!-- ========================================================================= -->

  <!-- Agent A5: Autonomous Application Engine -->
  <rect x="60" y="1225" width="300" height="75" class="box-applicant" />
  <text x="210" y="1247" class="node-txt node-bold">Agent A5: Autonomous Application Engine</text>
  <text x="210" y="1262" class="code-txt">services/application_engine.py</text>
  <text x="210" y="1277" class="node-sub">Task: autonomous_apply (max_retries=5)</text>

  <path d="M 210 1300 L 210 1335" class="line-main" marker-end="url(#arr)" />

  <!-- Duplicate Guard & Validation Intercept -->
  <rect x="60" y="1335" width="300" height="60" class="box-gate" />
  <text x="210" y="1356" class="node-txt node-bold">FAOM Intercept 5: Duplicate &amp; Profile Guard</text>
  <text x="210" y="1371" class="node-sub">Evaluates: Application(job, user) exists | user.profile is None</text>

  <!-- Branch: Duplicate -> SLEEP -->
  <path d="M 360 1350 L 430 1350" class="line-main" marker-end="url(#arr)" />
  <rect x="430" y="1338" width="110" height="24" class="dec-sleep" />
  <text x="485" y="1354" class="badge-txt">FAOM: SLEEP</text>
  <text x="550" y="1353" class="node-sub">Duplicate detected; silent exit</text>

  <!-- Branch: Incomplete Profile -> REJECT -->
  <path d="M 360 1375 L 430 1375" class="line-main" marker-end="url(#arr-red)" />
  <rect x="430" y="1363" width="110" height="24" class="dec-reject" />
  <text x="485" y="1379" class="badge-txt">FAOM: REJECT</text>
  <text x="550" y="1378" class="node-sub">Profile incomplete; permanent fail</text>

  <!-- Validation Pass -> Application Persisted -->
  <path d="M 210 1395 L 210 1430" class="line-main" marker-end="url(#arr)" />

  <rect x="60" y="1430" width="300" height="65" class="box-applicant" />
  <text x="210" y="1451" class="node-txt node-bold">Application Submission</text>
  <text x="210" y="1466" class="code-txt">Application(status='applied'), Notification</text>
  <text x="210" y="1480" class="node-sub">Pushes WebSocket notification to applicant</text>

  <!-- Retry & Human Review Exception Loop -->
  <path d="M 360 1462 L 430 1462" class="line-main" marker-end="url(#arr)" />
  
  <rect x="430" y="1430" width="340" height="70" class="box-faom" />
  <text x="600" y="1451" class="node-txt node-bold">FAOM Retry &amp; Exception Handling Interceptor</text>
  <text x="600" y="1466" class="code-txt">ai/retry_policy.py &amp; application_engine.py L94</text>
  <text x="600" y="1481" class="node-sub">Evaluates: attempt_num vs max_attempts (5 retries)</text>

  <!-- Branch: Transient Error & attempt <= 5 -> RETRY -->
  <path d="M 600 1430 L 600 1410 L 380 1410 L 380 1262 L 360 1262" class="line-main" marker-end="url(#arr-amber)" />
  <rect x="450" y="1398" width="110" height="24" class="dec-retry" />
  <text x="505" y="1414" class="badge-txt">FAOM: RETRY</text>
  <text x="440" y="1390" class="node-sub">Exponential backoff: 2.0 * 2^n sec</text>

  <!-- Branch: All 5 Retries Exhausted -> HUMAN REVIEW -->
  <path d="M 770 1465 L 840 1465" class="line-main" marker-end="url(#arr-red)" />
  <rect x="840" y="1453" width="140" height="24" class="dec-review" />
  <text x="910" y="1469" class="badge-txt">FAOM: HUMAN REVIEW</text>
  <text x="990" y="1468" class="node-sub">Escalates to ApprovalRequest model</text>

  <!-- ========================================================================= -->
  <!-- STAGE 6: RECRUITER MONITORING & BULK SELECTION -->
  <!-- ========================================================================= -->

  <!-- Recruiter Activity Tracking -->
  <rect x="840" y="1530" width="300" height="75" class="box-recruiter" />
  <text x="990" y="1552" class="node-txt node-bold">Agent R2: Hiring Intelligence Engine</text>
  <text x="990" y="1567" class="code-txt">services/hiring_intelligence_engine.py</text>
  <text x="990" y="1582" class="node-sub">Tracks recruiter events; updates health score</text>

  <path d="M 990 1605 L 990 1640" class="line-main" marker-end="url(#arr)" />

  <!-- Recruiter Bulk Selection Agent -->
  <rect x="840" y="1640" width="300" height="85" class="box-recruiter" />
  <text x="990" y="1662" class="node-txt node-bold">Agent R3: Resume Selection Agent</text>
  <text x="990" y="1677" class="code-txt">POST /api/ai/select-resumes</text>
  <text x="990" y="1692" class="node-sub">Multi-factor scoring + Cosine Similarity</text>
  <text x="990" y="1706" class="node-sub">Shortlists top-N &amp; generates AIHiringSheet</text>

  <!-- Intercept from Agent R3 to FAOM Gateway -->
  <path d="M 840 1682 L 770 1682 L 770 470" class="line-faom" marker-end="url(#arr-faom)" />
  <text x="790" y="1050" class="label-txt" transform="rotate(-90 790 1050)">FAOM Token &amp; Model Routing Intercept</text>

  <!-- ========================================================================= -->
  <!-- TERMINATION & COMPLETION -->
  <!-- ========================================================================= -->

  <!-- Workflow Termination Box -->
  <rect x="60" y="1640" width="300" height="85" stroke="#10B981" stroke-width="2" fill="#ECFDF5" rx="6" />
  <text x="210" y="1667" class="node-txt node-bold" fill="#065F46">Workflow Completion / Settlement</text>
  <text x="210" y="1684" class="code-txt">status: 'applied' / 'shortlisted'</text>
  <text x="210" y="1700" class="node-sub">Settles Wallet Transaction Ledger</text>
  <text x="210" y="1714" class="node-sub">Logs ExecutionTelemetry &amp; Audit Trail</text>

  <path d="M 210 1495 L 210 1640" class="line-main" marker-end="url(#arr-green)" />

  <!-- Legend at Bottom -->
  <rect x="40" y="1775" width="1120" height="60" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1" rx="6" />
  <text x="60" y="1795" class="node-txt node-bold" text-anchor="start">FAOM Orchestration Decision Legend:</text>

  <rect x="60" y="1805" width="80" height="20" class="dec-continue" />
  <text x="100" y="1819" class="badge-txt">CONTINUE</text>
  
  <rect x="165" y="1805" width="70" height="20" class="dec-retry" />
  <text x="200" y="1819" class="badge-txt">RETRY</text>
  
  <rect x="255" y="1805" width="70" height="20" class="dec-sleep" />
  <text x="290" y="1819" class="badge-txt">SLEEP</text>
  
  <rect x="345" y="1805" width="80" height="20" class="dec-reroute" />
  <text x="385" y="1819" class="badge-txt">RE-ROUTE</text>
  
  <rect x="445" y="1805" width="110" height="20" class="dec-review" />
  <text x="500" y="1819" class="badge-txt">HUMAN REVIEW</text>
  
  <rect x="575" y="1805" width="70" height="20" class="dec-reject" />
  <text x="610" y="1819" class="badge-txt">REJECT</text>

  <text x="665" y="1819" class="node-sub" text-anchor="start">Solid line: Direct execution path | Dashed line: Background task | Purple line: FAOM Intercept</text>

</svg>
"""
    
    out_dir = Path(r"C:\Users\hitarth\OneDrive\Desktop\hitarth\backend\experiments\outputs")
    out_dir.mkdir(parents=True, exist_ok=True)
    out_file = out_dir / "faom_workflow_diagram.svg"
    with open(out_file, "w", encoding="utf-8") as f:
        f.write(svg_content)
    print(f"Generated SVG: {out_file}")

if __name__ == "__main__":
    generate_svg()
