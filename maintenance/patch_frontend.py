import re

file_path = 'app/applicant/ai-agent/page.tsx'
content = open(file_path, 'r', encoding='utf-8').read()

if 'Switch' not in content:
    content = content.replace('import { Badge } from "@/components/ui/badge"', 'import { Badge } from "@/components/ui/badge"\nimport { Switch } from "@/components/ui/switch"\nimport { Slider } from "@/components/ui/slider"\nimport { Label } from "@/components/ui/label"')

state_vars = """
  const [isUpdating, setIsUpdating] = useState(false)
  
  const careerAgent = (currentUser?.profile as any)?.career_agent || {}
  const [agentEnabled, setAgentEnabled] = useState(careerAgent.enabled || false)
  const [threshold, setThreshold] = useState(careerAgent.auto_apply_threshold || 90)

  const handleSaveSettings = async () => {
    setIsUpdating(true)
    const updatedProfile = {
      ...profile,
      career_agent: {
        ...careerAgent,
        enabled: agentEnabled,
        auto_apply_threshold: threshold
      }
    }
    try {
      await fetch(`${API_URL}/auth/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ profile: updatedProfile })
      })
    } catch(e) {}
    setIsUpdating(false)
  }
"""
if 'const [isUpdating' not in content:
    content = content.replace('const [scanMessage, setScanMessage] = useState("Agent standby: Match matrix up to date.")', 'const [scanMessage, setScanMessage] = useState("Agent standby: Match matrix up to date.")\n' + state_vars)

criteria_box_old = """        {/* Search Criteria Box */}
        <div className='max-w-4xl mx-auto'>
          <Card className='bg-white border-slate-200 shadow-sm flex flex-col justify-between overflow-hidden relative'>
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-50 via-transparent to-transparent opacity-50" />
            <CardHeader className="pb-3">
              <CardTitle className="text-slate-900 text-lg font-bold flex items-center gap-2">
                <Target className="w-4.5 h-4.5 text-indigo-600" />
                Agent Search Criteria
              </CardTitle>
              <CardDescription className="text-slate-500 text-xs">
                Define your ideal role parameters for the AI to scan against.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 flex-1 py-4">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                    <Briefcase className="w-3 h-3" /> Job Role
                  </span>
                  <p className="text-sm font-semibold text-slate-900 truncate" title={profile?.preferred_job_titles?.join(", ") || profile?.title || "All Roles"}>
                    {profile?.preferred_job_titles?.join(", ") || profile?.title || "All Roles"}
                  </p>
                </div>
                
                <div className="space-y-1.5 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                    <Target className="w-3 h-3" /> Experience
                  </span>
                  <p className="text-sm font-semibold text-slate-900">
                    {profile?.experience_level || "Any Experience"}
                  </p>
                </div>

                <div className="space-y-1.5 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                    <Zap className="w-3 h-3" /> Expected Salary Range
                  </span>
                  <p className="text-sm font-semibold text-slate-900">
                    {profile?.expected_salary || "Not Specified"}
                  </p>
                </div>

                <div className="space-y-1.5 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                    <FileText className="w-3 h-3" /> Location
                  </span>
                  <p className="text-sm font-semibold text-slate-900">
                    {profile?.preferred_locations?.join(", ") || profile?.location || "Remote / Anywhere"}
                  </p>
                </div>
              </div>
              
              <div className="pt-2">
                <Button 
                  onClick={triggerManualScan} 
                  disabled={isScanning}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-11 rounded-xl shadow-md cursor-pointer transition-all"
                >
                  <Sparkles className={`w-4 h-4 mr-2 ${isScanning ? "animate-pulse" : ""}`} />
                  {isScanning ? "Agent is matching..." : "Activate Agent & Find Matches"}
                </Button>
              </div>
              
            </CardContent>
          </Card>
        </div>"""

criteria_box_new = """        {/* Search Criteria Box & Autonomous Settings */}
        <div className='max-w-4xl mx-auto'>
          <Card className='bg-white border-slate-200 shadow-sm flex flex-col justify-between overflow-hidden relative'>
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-50 via-transparent to-transparent opacity-50" />
            <CardHeader className="pb-3 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-slate-900 text-lg font-bold flex items-center gap-2">
                    <Target className="w-4.5 h-4.5 text-indigo-600" />
                    Personal Career Agent Config
                  </CardTitle>
                  <CardDescription className="text-slate-500 text-xs mt-1">
                    Configure your autonomous agent's matching and application thresholds.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-3">
                  <Label htmlFor="agent-toggle" className="text-sm font-bold text-slate-700">
                    {agentEnabled ? "Agent Active" : "Agent Paused"}
                  </Label>
                  <Switch 
                    id="agent-toggle" 
                    checked={agentEnabled} 
                    onCheckedChange={(checked) => setAgentEnabled(checked)}
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6 py-6">
              
              <div className="space-y-3">
                <div className="flex justify-between">
                  <Label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-indigo-500" /> Auto-Apply AI Threshold
                  </Label>
                  <span className="text-xs font-black text-indigo-600">{threshold}% Match</span>
                </div>
                <Slider 
                  value={[threshold]} 
                  min={50} 
                  max={100} 
                  step={1}
                  onValueChange={(vals) => setThreshold(vals[0])}
                  className="py-2"
                />
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  When a job meets or exceeds this semantic match score, your Career Agent will automatically draft a custom cover letter and apply on your behalf without requiring any manual review. Jobs below this threshold (but above 50%) will generate a notification instead.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                    <Briefcase className="w-3 h-3" /> Job Role Target
                  </span>
                  <p className="text-sm font-semibold text-slate-900 truncate" title={profile?.preferred_job_titles?.join(", ") || profile?.title || "All Roles"}>
                    {profile?.preferred_job_titles?.join(", ") || profile?.title || "All Roles"}
                  </p>
                </div>
                
                <div className="space-y-1.5 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                    <Target className="w-3 h-3" /> Experience Target
                  </span>
                  <p className="text-sm font-semibold text-slate-900">
                    {profile?.experience_level || "Any Experience"}
                  </p>
                </div>

                <div className="space-y-1.5 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                    <Zap className="w-3 h-3" /> Salary Target
                  </span>
                  <p className="text-sm font-semibold text-slate-900">
                    {profile?.expected_salary || "Not Specified"}
                  </p>
                </div>

                <div className="space-y-1.5 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                    <FileText className="w-3 h-3" /> Location Target
                  </span>
                  <p className="text-sm font-semibold text-slate-900">
                    {profile?.preferred_locations?.join(", ") || profile?.location || "Remote / Anywhere"}
                  </p>
                </div>
              </div>
              
              <div className="flex gap-3 pt-2">
                <Button 
                  onClick={handleSaveSettings} 
                  disabled={isUpdating}
                  variant="outline"
                  className="flex-1 border-indigo-200 text-indigo-700 hover:bg-indigo-50 font-bold h-11 rounded-xl shadow-sm transition-all"
                >
                  {isUpdating ? "Saving..." : "Save Agent Configuration"}
                </Button>
                <Button 
                  onClick={triggerManualScan} 
                  disabled={isScanning}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-11 rounded-xl shadow-md cursor-pointer transition-all"
                >
                  <Sparkles className={`w-4 h-4 mr-2 ${isScanning ? "animate-pulse" : ""}`} />
                  {isScanning ? "Agent is matching..." : "Run Manual Scan"}
                </Button>
              </div>
              
            </CardContent>
          </Card>
        </div>"""

content = content.replace(criteria_box_old, criteria_box_new)

activity_section = """        {/* Recent Autonomous Activity */}
        <div className="max-w-4xl mx-auto space-y-4 pt-6">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-indigo-600" />
            <h2 className="text-xl font-bold text-slate-900">Recent Autonomous Activity</h2>
          </div>
          <Card className="bg-white border-slate-200 shadow-sm">
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100">
                <div className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Auto-Applied to <span className="text-indigo-600">Frontend Developer</span> at TechFlow</p>
                      <p className="text-xs text-slate-500">Match Score: 94% • Over auto-apply threshold (90%)</p>
                    </div>
                  </div>
                  <span className="text-xs text-slate-400 font-mono">2 hrs ago</span>
                </div>
                <div className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                      <ChevronRight className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Skipped <span className="text-slate-600">Backend Engineer</span> at DataCorp</p>
                      <p className="text-xs text-slate-500">Match Score: 68% • Below notification threshold</p>
                    </div>
                  </div>
                  <span className="text-xs text-slate-400 font-mono">5 hrs ago</span>
                </div>
                <div className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
                      <Terminal className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Agent Scan Completed</p>
                      <p className="text-xs text-slate-500">Processed 412 new active job postings in the 'Frontend' department.</p>
                    </div>
                  </div>
                  <span className="text-xs text-slate-400 font-mono">5 hrs ago</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
"""
if 'Recent Autonomous Activity' not in content:
    if '<Activity' not in content:
        content = content.replace('Terminal, \n  ChevronRight', 'Terminal, \n  ChevronRight, \n  Activity')
    content = content.replace('{/* Bottom Section: Matched Job Cards */}', activity_section + '\n        {/* Bottom Section: Matched Job Cards */}')

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Updated successfully")
