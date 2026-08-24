import re

file_path = "app/applicant/page.tsx"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Add supportingLinks state
content = content.replace(
    'const [pitch, setPitch] = useState("")',
    'const [pitch, setPitch] = useState("")\n  const [supportingLinks, setSupportingLinks] = useState("")'
)

# 2. Add handleAcceptAction and handleRejectAction, and update handleAcceptInvite
new_handlers = """
  const handleAcceptAction = async (e: React.MouseEvent, invite: any) => {
    e.stopPropagation()
    if (!token) return
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      await fetch(`${API_URL}/projects/${invite.project_id}/accept-invite`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchInvitations()
    } catch (err) {}
  }

  const handleRejectAction = async (e: React.MouseEvent, invite: any) => {
    e.stopPropagation()
    if (!token) return
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      await fetch(`${API_URL}/projects/${invite.project_id}/reject-invite`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchInvitations()
    } catch (err) {}
  }

  const handleAcceptInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedInvite || !token) return
    setSubmittingInterest(true)
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      const response = await fetch(`${API_URL}/projects/${selectedInvite.project_id}/interest`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          hours_per_day: availableHours,
          start_date: new Date(startDate).toISOString(),
          pitch: pitch,
          supporting_links: supportingLinks ? supportingLinks.split(',').map(l => l.trim()) : []
        })
      })"""

# replace handleAcceptInvite block (from definition to body)
content = re.sub(
    r'const handleAcceptInvite = async \(e: React\.FormEvent\) => \{.*?body: JSON\.stringify\(\{.*?pitch: pitch.*?\}\).*?\}\)',
    new_handlers.strip(),
    content,
    flags=re.DOTALL
)

# 3. Update the buttons in the feed
old_buttons = """<div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                              {(invite.status === "INVITED" || invite.status === "VIEWED") ? (
                                <Button
                                  onClick={() => handleViewInvite(invite)}
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs h-9 px-4 rounded-xl cursor-pointer"
                                >
                                  Accept & Pitch
                                </Button>
                              ) : (
                                <span className={`text-[10px] px-2.5 py-1 rounded-full font-black uppercase tracking-wider border ${
                                  invite.status === "INTEREST_SUBMITTED" ? "bg-amber-500/10 text-amber-600 border-amber-500/20" :
                                  invite.status === "HIRED" ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" :
                                  "bg-slate-100 border-slate-200 text-slate-550"
                                }`}>
                                  {invite.status === "INTEREST_SUBMITTED" ? "Applied" : invite.status}
                                </span>
                              )}
                            </div>"""

new_buttons = """<div className="shrink-0 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                              {(invite.status === "INVITED" || invite.status === "VIEWED") ? (
                                <>
                                  <Button
                                    onClick={(e) => handleRejectAction(e, invite)}
                                    variant="outline"
                                    className="border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 font-bold text-xs h-9 px-4 rounded-xl cursor-pointer"
                                  >
                                    Reject
                                  </Button>
                                  <Button
                                    onClick={(e) => handleAcceptAction(e, invite)}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs h-9 px-4 rounded-xl cursor-pointer"
                                  >
                                    Accept
                                  </Button>
                                </>
                              ) : invite.status === "ACCEPTED" ? (
                                <Button
                                  onClick={(e) => { e.stopPropagation(); handleViewInvite(invite); }}
                                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs h-9 px-4 rounded-xl cursor-pointer"
                                >
                                  Submit Pitch
                                </Button>
                              ) : (
                                <span className={`text-[10px] px-2.5 py-1 rounded-full font-black uppercase tracking-wider border ${
                                  invite.status === "INTEREST_SUBMITTED" ? "bg-amber-500/10 text-amber-600 border-amber-500/20" :
                                  invite.status === "HIRED" ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" :
                                  "bg-slate-100 border-slate-200 text-slate-550"
                                }`}>
                                  {invite.status === "INTEREST_SUBMITTED" ? "Pending Review" : invite.status}
                                </span>
                              )}
                            </div>"""
content = content.replace(old_buttons, new_buttons)

# 4. Update the Pitch Modal to include Supporting Links
old_pitch = """                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">Your Project Pitch</label>
                        <Textarea 
                          value={pitch}
                          onChange={(e) => setPitch(e.target.value)}
                          placeholder="How would you approach this project? Why are you a good fit?"
                          className="text-sm bg-white border-slate-200 min-h-[120px] resize-none"
                          required
                        />
                      </div>"""

new_pitch = """                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">Your Project Pitch</label>
                        <Textarea 
                          value={pitch}
                          onChange={(e) => setPitch(e.target.value)}
                          placeholder="How would you approach this project? Why are you a good fit?"
                          className="text-sm bg-white border-slate-200 min-h-[120px] resize-none"
                          required
                        />
                      </div>
                      
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">Supporting Links (comma separated)</label>
                        <Input 
                          value={supportingLinks}
                          onChange={(e) => setSupportingLinks(e.target.value)}
                          placeholder="e.g. https://github.com/myprofile, https://myportfolio.com"
                          className="text-sm bg-white border-slate-200"
                        />
                      </div>"""
content = content.replace(old_pitch, new_pitch)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated app/applicant/page.tsx")
