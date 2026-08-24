import re

file_path = "app/recruiter/project-contributions/page.tsx"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Add states
state_insertion = """  const [submittingProject, setSubmittingProject] = useState(false)

  // Target Talent States
  const [createStep, setCreateStep] = useState<1 | 2>(1)
  const [estimatedCandidates, setEstimatedCandidates] = useState<number | null>(null)
  const [industry, setIndustry] = useState("")
  const [specialization, setSpecialization] = useState("")
  const [experienceLevel, setExperienceLevel] = useState("")
  const [workPreference, setWorkPreference] = useState("")
  const [workMode, setWorkMode] = useState("")
  const [availability, setAvailability] = useState("")
  
  const [skillsInput, setSkillsInput] = useState("")
  const [requiredSkills, setRequiredSkills] = useState<string[]>([])
  
  const addSkill = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && skillsInput.trim()) {
      e.preventDefault()
      if (!requiredSkills.includes(skillsInput.trim())) {
        setRequiredSkills([...requiredSkills, skillsInput.trim()])
      }
      setSkillsInput("")
    }
  }
  const removeSkill = (skill: string) => {
    setRequiredSkills(requiredSkills.filter(s => s !== skill))
  }
"""
if "const [createStep, setCreateStep]" not in content:
    content = content.replace("  const [submittingProject, setSubmittingProject] = useState(false)", state_insertion)

# 2. Modify handleCreateProject -> handleAnalyzeCandidates and handleDispatch
handle_create_original = """  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) {
      alert("Authentication token missing. Please log in again to use backend features.")
      return
    }
    setSubmittingProject(true)
    try {
      const response = await fetch(`${API_URL}/projects/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title,
          description,
          budget: Number(budget),
          duration_days: Number(durationDays),
          visibility_mode: visibilityMode,
          match_limit: Number(matchLimit),
          window_duration_hours: Number(windowDurationHours)
        })
      })
      if (response.ok) {
        setShowCreateModal(false)
        setTitle("")
        setDescription("")
        fetchProjects()
      } else {
        const errorData = await response.json()
        alert(`Failed to create gig: ${errorData.detail || 'Unknown error'}`)
      }
    } catch (err) {
      console.error(err)
      alert("An error occurred while creating the gig.")
    } finally {
      setSubmittingProject(false)
    }
  }"""

handle_create_new = """  const handleAnalyzeCandidates = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) {
      alert("Authentication token missing. Please log in again to use backend features.")
      return
    }
    setSubmittingProject(true)
    try {
      const target_requirements = {
        industry: industry || undefined,
        specialization: specialization || undefined,
        experience_level: experienceLevel || undefined,
        work_preference: workPreference || undefined,
        work_mode: workMode || undefined,
        availability: availability || undefined,
        required_skills: requiredSkills
      }
      
      const response = await fetch(`${API_URL}/projects/estimate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ target_requirements })
      })
      
      if (response.ok) {
        const data = await response.json()
        setEstimatedCandidates(data.eligible_count)
        setCreateStep(2)
      } else {
        const errorData = await response.json()
        alert(`Estimation failed: ${errorData.detail || 'Unknown error'}`)
      }
    } catch (err) {
      console.error(err)
      alert("An error occurred during candidate estimation.")
    } finally {
      setSubmittingProject(false)
    }
  }

  const handleDispatchProject = async () => {
    if (!token) return
    setSubmittingProject(true)
    try {
      const response = await fetch(`${API_URL}/projects/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title,
          description,
          budget: Number(budget),
          duration_days: Number(durationDays),
          visibility_mode: visibilityMode,
          match_limit: Number(matchLimit),
          window_duration_hours: Number(windowDurationHours),
          target_requirements: {
            industry: industry || undefined,
            specialization: specialization || undefined,
            experience_level: experienceLevel || undefined,
            work_preference: workPreference || undefined,
            work_mode: workMode || undefined,
            availability: availability || undefined,
            required_skills: requiredSkills
          }
        })
      })
      if (response.ok) {
        setShowCreateModal(false)
        setCreateStep(1)
        setEstimatedCandidates(null)
        setTitle("")
        setDescription("")
        setIndustry("")
        setSpecialization("")
        setExperienceLevel("")
        setWorkPreference("")
        setWorkMode("")
        setAvailability("")
        setRequiredSkills([])
        fetchProjects()
      } else {
        const errorData = await response.json()
        alert(`Failed to create gig: ${errorData.detail || 'Unknown error'}`)
      }
    } catch (err) {
      console.error(err)
      alert("An error occurred while creating the gig.")
    } finally {
      setSubmittingProject(false)
    }
  }"""

if "handleAnalyzeCandidates" not in content:
    content = content.replace(handle_create_original, handle_create_new)


# 3. Replace Modal UI
modal_start_marker = """      {/* Create Project Modal */}
      {showCreateModal && ("""
modal_end_marker = """      {/* Edit Project Modal */}"""

import re
modal_regex = re.compile(r"\{\/\* Create Project Modal \*\/}.*?(?=\{\/\* Edit Project Modal \*\/})", re.DOTALL)

modal_new = """{/* Create Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto pt-24 pb-12">
          <div className="relative bg-card border border-border w-full max-w-2xl rounded-2xl shadow-2xl p-6 md:p-8 animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => {
                setShowCreateModal(false)
                setCreateStep(1)
              }}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
            >
              <X className="w-5 h-5" />
            </button>
            
            {createStep === 1 ? (
              <div className="space-y-4">
                <div>
                  <span className="text-xs text-primary font-bold uppercase tracking-wider">Gig Sourcing Campaign</span>
                  <h3 className="text-xl md:text-2xl font-bold text-foreground mt-1">Post a Project Gig</h3>
                  <p className="text-xs text-muted-foreground mt-1">Set candidate criteria and trigger the first AI wave immediately.</p>
                </div>

                <form onSubmit={handleAnalyzeCandidates} className="space-y-6 pt-3 border-t border-border">
                  
                  {/* Basic Info */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-semibold text-foreground flex items-center gap-2"><Briefcase className="w-4 h-4 text-primary" /> Basic Information</h4>
                    <div className="space-y-2">
                      <Label className="text-xs font-bold text-muted-foreground uppercase">Project Title</Label>
                      <Input required placeholder="e.g. Design Landing Page Mockups" value={title} onChange={(e) => setTitle(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-bold text-muted-foreground uppercase">Project Description</Label>
                      <Textarea required placeholder="Describe the problem to solve..." value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-muted-foreground uppercase">Project Budget ($)</Label>
                        <Input type="number" required min="50" step="5" value={budget} onChange={(e) => setBudget(Number(e.target.value))} />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-muted-foreground uppercase">Duration (Days)</Label>
                        <Input type="number" required min="1" max="90" value={durationDays} onChange={(e) => setDurationDays(Number(e.target.value))} />
                      </div>
                    </div>
                  </div>

                  {/* Target Talent */}
                  <div className="space-y-4 pt-4 border-t border-border">
                    <h4 className="text-sm font-semibold text-foreground flex items-center gap-2"><Users className="w-4 h-4 text-primary" /> Target Talent</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-muted-foreground uppercase">Industry (Optional)</Label>
                        <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background" value={industry} onChange={(e) => setIndustry(e.target.value)}>
                          <option value="">Any Industry</option>
                          <option value="Engineering">Engineering</option>
                          <option value="Healthcare">Healthcare</option>
                          <option value="Finance">Finance</option>
                          <option value="Marketing">Marketing</option>
                          <option value="Education">Education</option>
                          <option value="Legal">Legal</option>
                          <option value="Manufacturing">Manufacturing</option>
                          <option value="IT">IT / Technology</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-muted-foreground uppercase">Specialization</Label>
                        <Input placeholder="e.g. Mechanical Engineering" value={specialization} onChange={(e) => setSpecialization(e.target.value)} />
                      </div>
                    </div>
                  </div>

                  {/* Candidate Requirements */}
                  <div className="space-y-4 pt-4 border-t border-border">
                    <h4 className="text-sm font-semibold text-foreground flex items-center gap-2"><Award className="w-4 h-4 text-primary" /> Candidate Requirements</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-muted-foreground uppercase">Experience Level</Label>
                        <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background" value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value)}>
                          <option value="">Any Experience</option>
                          <option value="Student">Student</option>
                          <option value="Entry Level">Fresher / Entry Level</option>
                          <option value="Junior">Junior</option>
                          <option value="Mid-Level">Mid-Level</option>
                          <option value="Senior">Senior</option>
                          <option value="Expert">Expert</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-muted-foreground uppercase">Work Preference</Label>
                        <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background" value={workPreference} onChange={(e) => setWorkPreference(e.target.value)}>
                          <option value="">Any Preference</option>
                          <option value="Freelance">Freelance</option>
                          <option value="Internship">Internship</option>
                          <option value="Part-time">Part-time</option>
                          <option value="Contract">Contract</option>
                          <option value="Full-time">Full-time</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-muted-foreground uppercase">Work Mode</Label>
                        <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background" value={workMode} onChange={(e) => setWorkMode(e.target.value)}>
                          <option value="">Any Mode</option>
                          <option value="Remote">Remote</option>
                          <option value="Hybrid">Hybrid</option>
                          <option value="On-site">On-site</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-muted-foreground uppercase">Availability</Label>
                        <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background" value={availability} onChange={(e) => setAvailability(e.target.value)}>
                          <option value="">Any</option>
                          <option value="Immediate">Immediate</option>
                          <option value="1 Week">1 Week</option>
                          <option value="2 Weeks">2 Weeks</option>
                          <option value="1 Month">1 Month</option>
                        </select>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label className="text-xs font-bold text-muted-foreground uppercase">Required Skills (Press Enter to add)</Label>
                      <Input placeholder="e.g. React, Python" value={skillsInput} onChange={(e) => setSkillsInput(e.target.value)} onKeyDown={addSkill} />
                      {requiredSkills.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {requiredSkills.map(skill => (
                            <span key={skill} className="bg-primary/10 text-primary text-xs px-2 py-1 rounded-md flex items-center gap-1 font-medium">
                              {skill}
                              <button type="button" onClick={() => removeSkill(skill)} className="hover:text-red-500"><X className="w-3 h-3" /></button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* AI & Dispatch Config */}
                  <div className="space-y-4 pt-4 border-t border-border">
                    <h4 className="text-sm font-semibold text-foreground flex items-center gap-2"><Bot className="w-4 h-4 text-primary" /> AI Sourcing Configuration</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-muted-foreground uppercase">Wave Window (Hrs)</Label>
                        <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background" value={windowDurationHours} onChange={(e) => setWindowDurationHours(Number(e.target.value))}>
                          <option value="12">12 Hours</option>
                          <option value="24">24 Hours</option>
                          <option value="48">48 Hours</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-muted-foreground uppercase">AI Match Limit per Wave</Label>
                        <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background" value={matchLimit} onChange={(e) => setMatchLimit(Number(e.target.value))}>
                          <option value="5">5 Invites</option>
                          <option value="10">10 Invites</option>
                          <option value="25">25 Invites (Pro)</option>
                          <option value="50">50 Invites (Premium)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-6 border-t border-border">
                    <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>Cancel</Button>
                    <Button type="submit" disabled={submittingProject} className="bg-primary hover:bg-primary/95 text-white font-semibold">
                      {submittingProject ? "Analyzing..." : "Analyze Candidates"}
                    </Button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="space-y-6 text-center py-6">
                <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                  <Bot className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-2xl font-bold text-foreground">AI Estimation Complete</h3>
                
                <div className="bg-secondary/50 rounded-xl p-6 border border-border inline-block min-w-[280px]">
                  <p className="text-sm text-muted-foreground font-medium uppercase tracking-wider mb-2">Eligible Candidate Pool</p>
                  <p className="text-5xl font-black text-primary">{estimatedCandidates}</p>
                  <p className="text-xs text-muted-foreground mt-3 leading-relaxed">
                    Professionals match your deterministic filters.<br/>
                    The AI Matching Engine will now evaluate these {estimatedCandidates} candidates<br/>
                    and dispatch invitations to the top {matchLimit}.
                  </p>
                </div>

                <div className="flex justify-center gap-3 pt-6">
                  <Button type="button" variant="outline" onClick={() => setCreateStep(1)}>Go Back</Button>
                  <Button type="button" onClick={handleDispatchProject} disabled={submittingProject} className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold">
                    {submittingProject ? "Dispatching..." : "Dispatch Campaign"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

"""
if "handleAnalyzeCandidates" not in content:
    pass # we already checked this logic block
content = modal_regex.sub(modal_new, content)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("UI Patched Successfully")
