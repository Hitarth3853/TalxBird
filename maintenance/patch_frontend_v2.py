import re

file_path = 'app/applicant/ai-agent/page.tsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add new state for activity and summary
if 'const [activities' not in content:
    state_injection = """
  const [activities, setActivities] = useState([])
  const [summary, setSummary] = useState(null)
  const [preferredRoles, setPreferredRoles] = useState(careerAgent.preferred_roles?.join(", ") || "")
  const [preferredDepts, setPreferredDepts] = useState(careerAgent.preferred_departments?.join(", ") || "")

  useEffect(() => {
    const fetchAgentData = async () => {
      try {
        const [actRes, sumRes] = await Promise.all([
          fetch(`${API_URL}/agent/activity`, { headers: { Authorization: `Bearer ${token}` } }),
          fetch(`${API_URL}/agent/summary`, { headers: { Authorization: `Bearer ${token}` } })
        ])
        if (actRes.ok) setActivities(await actRes.json())
        if (sumRes.ok) setSummary(await sumRes.json())
      } catch(e) {}
    }
    if (token) fetchAgentData()
  }, [token])
"""
    content = content.replace('const [threshold, setThreshold] = useState(careerAgent.auto_apply_threshold || 90)', 'const [threshold, setThreshold] = useState(careerAgent.auto_apply_threshold || 90)\n' + state_injection)

# 2. Update handleSaveSettings to include preferred_roles and preferred_departments
if 'preferred_roles: preferredRoles' not in content:
    old_save = '''      career_agent: {
        ...careerAgent,
        enabled: agentEnabled,
        auto_apply_threshold: threshold
      }'''
    new_save = '''      career_agent: {
        ...careerAgent,
        enabled: agentEnabled,
        auto_apply_threshold: threshold,
        preferred_roles: preferredRoles.split(",").map(r => r.trim()).filter(Boolean),
        preferred_departments: preferredDepts.split(",").map(d => d.trim()).filter(Boolean)
      }'''
    content = content.replace(old_save, new_save)

# 3. Add Input fields for Roles and Departments to the UI
# We need to import Input
if 'import { Input }' not in content:
    content = content.replace('import { Label } from "@/components/ui/label"', 'import { Label } from "@/components/ui/label"\nimport { Input } from "@/components/ui/input"')

old_ui_grid = '''              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                    <Briefcase className="w-3 h-3" /> Job Role Target
                  </span>
                  <p className="text-sm font-semibold text-slate-900 truncate" title={profile?.preferred_job_titles?.join(", ") || profile?.title || "All Roles"}>
                    {profile?.preferred_job_titles?.join(", ") || profile?.title || "All Roles"}
                  </p>
                </div>'''

new_ui_grid = '''              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                  <Label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                    <Briefcase className="w-3 h-3" /> Preferred Roles (Comma separated)
                  </Label>
                  <Input 
                    value={preferredRoles} 
                    onChange={e => setPreferredRoles(e.target.value)} 
                    placeholder="e.g. Frontend Developer, React Engineer" 
                    className="h-8 text-sm"
                  />
                </div>
                
                <div className="space-y-1.5 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                  <Label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                    <Briefcase className="w-3 h-3" /> Preferred Departments (Comma separated)
                  </Label>
                  <Input 
                    value={preferredDepts} 
                    onChange={e => setPreferredDepts(e.target.value)} 
                    placeholder="e.g. Engineering, Design" 
                    className="h-8 text-sm"
                  />
                </div>'''

content = content.replace(old_ui_grid, new_ui_grid)

# 4. Replace static activity feed with dynamic feed and Summary widget
old_feed = '''        {/* Recent Autonomous Activity */}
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
        </div>'''

new_feed = '''        {/* Daily Summary */}
        {summary && (
          <div className="max-w-4xl mx-auto pt-6">
            <Card className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md border-0">
              <CardContent className="p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2"><Sparkles className="w-5 h-5"/> Daily Agent Summary</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                  <div className="bg-white/10 rounded-xl p-3">
                    <div className="text-3xl font-black">{summary.scanned}</div>
                    <div className="text-xs font-medium text-indigo-100 uppercase mt-1">Jobs Scanned</div>
                  </div>
                  <div className="bg-white/10 rounded-xl p-3">
                    <div className="text-3xl font-black">{summary.skipped}</div>
                    <div className="text-xs font-medium text-indigo-100 uppercase mt-1">Skipped</div>
                  </div>
                  <div className="bg-white/10 rounded-xl p-3">
                    <div className="text-3xl font-black">{summary.matched}</div>
                    <div className="text-xs font-medium text-indigo-100 uppercase mt-1">Matches Found</div>
                  </div>
                  <div className="bg-white/10 rounded-xl p-3">
                    <div className="text-3xl font-black">{summary.applied}</div>
                    <div className="text-xs font-medium text-indigo-100 uppercase mt-1">Auto-Applied</div>
                  </div>
                </div>
                {summary.top_skip_reason && (
                  <p className="text-sm mt-4 text-indigo-100 text-center">
                    Top reason for skipping opportunities today: <strong>{summary.top_skip_reason}</strong>
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Recent Autonomous Activity */}
        <div className="max-w-4xl mx-auto space-y-4 pt-6">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-indigo-600" />
            <h2 className="text-xl font-bold text-slate-900">Recent Autonomous Activity</h2>
          </div>
          <Card className="bg-white border-slate-200 shadow-sm">
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100">
                {activities.length === 0 ? (
                   <div className="p-8 text-center text-slate-500 text-sm">No recent activity. Your agent is standing by.</div>
                ) : activities.map((act: any) => (
                  <div key={act.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${act.action_type === 'APPLY' ? 'bg-emerald-100 text-emerald-600' : act.action_type === 'MATCH' ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-500'}`}>
                        {act.action_type === 'APPLY' ? <CheckCircle2 className="w-4 h-4" /> : act.action_type === 'MATCH' ? <Sparkles className="w-4 h-4"/> : <ChevronRight className="w-4 h-4" />}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{act.title}</p>
                        <p className="text-xs text-slate-500">
                          {act.details?.reason || act.details?.explanation || (act.details?.score ? `Match Score: ${act.details.score}%` : act.details?.message)}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-slate-400 font-mono whitespace-nowrap">
                      {new Date(act.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>'''

content = content.replace(old_feed, new_feed)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Frontend patched with dynamic endpoints")
