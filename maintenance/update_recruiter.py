import re

file_path = "app/recruiter/project-contributions/page.tsx"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update Project Card in the list (lines ~650-663)
old_card_stats = """<div className="grid grid-cols-3 gap-1.5 mt-3 border-t border-border/60 pt-2.5 text-center">
                        <div className="bg-secondary/35 rounded py-1 px-1">
                          <p className="text-[10px] text-muted-foreground font-semibold uppercase">Invited</p>
                          <p className="text-sm font-bold text-foreground">{proj.invited_count}</p>
                        </div>
                        <div className="bg-secondary/35 rounded py-1 px-1">
                          <p className="text-[10px] text-muted-foreground font-semibold uppercase">Pitches</p>
                          <p className="text-sm font-bold text-blue-500">{proj.interested_count}</p>
                        </div>
                        <div className="bg-secondary/35 rounded py-1 px-1">
                          <p className="text-[10px] text-muted-foreground font-semibold uppercase font-bold">Fit</p>
                          <p className="text-sm font-bold text-emerald-600">AI Active</p>
                        </div>
                      </div>"""

new_card_stats = """<div className="grid grid-cols-3 gap-1.5 mt-3 border-t border-border/60 pt-2.5 text-center">
                        <div className="bg-secondary/35 rounded py-1 px-1">
                          <p className="text-[10px] text-muted-foreground font-semibold uppercase">Pending</p>
                          <p className="text-sm font-bold text-foreground">{proj.analytics?.pending_response || 0}</p>
                        </div>
                        <div className="bg-secondary/35 rounded py-1 px-1">
                          <p className="text-[10px] text-muted-foreground font-semibold uppercase">Pitches</p>
                          <p className="text-sm font-bold text-blue-500">{proj.analytics?.pitch_submitted || 0}</p>
                        </div>
                        <div className="bg-secondary/35 rounded py-1 px-1">
                          <p className="text-[10px] text-muted-foreground font-semibold uppercase font-bold">Fit</p>
                          <p className="text-sm font-bold text-emerald-600">AI Active</p>
                        </div>
                      </div>"""
content = content.replace(old_card_stats, new_card_stats)

# 2. Update Details Panel header stats (lines ~719-740)
# Looking at the original file it seems it has:
# <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 border-t border-border pt-4">
# Let's replace the whole block.
old_details_stats_pattern = r'<div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 border-t border-border pt-4">.*?</div>\s*</div>\s*</CardContent>'
new_details_stats = """<div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mt-6 border-t border-border pt-4">
                      <div>
                        <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Invited</p>
                        <p className="text-2xl font-black text-foreground mt-1">{selectedProject.analytics?.total_invited || 0}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Pending</p>
                        <p className="text-2xl font-black text-foreground mt-1">{selectedProject.analytics?.pending_response || 0}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Accepted</p>
                        <p className="text-2xl font-black text-emerald-600 mt-1">{selectedProject.analytics?.accepted || 0}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Rejected</p>
                        <p className="text-2xl font-black text-red-500 mt-1">{selectedProject.analytics?.rejected || 0}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Pitches</p>
                        <p className="text-2xl font-black text-blue-500 mt-1">{selectedProject.analytics?.pitch_submitted || 0}</p>
                      </div>
                    </div>
                  </div>
                </CardContent>"""
content = re.sub(old_details_stats_pattern, new_details_stats, content, flags=re.DOTALL)


# 3. Update candidate pitch to show supporting_links
old_candidate_pitch = """                              {/* Candidate Pitch */}
                              <div className="bg-secondary/45 border border-border/80 p-4 rounded-xl space-y-1.5">
                                <span className="text-xs text-primary font-bold uppercase tracking-wider flex items-center gap-1">
                                  <MessageSquare className="w-3.5 h-3.5" />
                                  Candidate Pitch
                                </span>
                                <p className="text-sm text-foreground leading-relaxed italic">
                                  "{cand.pitch}"
                                </p>
                              </div>"""

new_candidate_pitch = """                              {/* Candidate Pitch */}
                              <div className="bg-secondary/45 border border-border/80 p-4 rounded-xl space-y-1.5">
                                <span className="text-xs text-primary font-bold uppercase tracking-wider flex items-center gap-1">
                                  <MessageSquare className="w-3.5 h-3.5" />
                                  Candidate Pitch
                                </span>
                                <p className="text-sm text-foreground leading-relaxed italic">
                                  "{cand.pitch}"
                                </p>
                                {cand.supporting_links && cand.supporting_links.length > 0 && (
                                  <div className="mt-3 pt-3 border-t border-border/50">
                                    <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider mb-1.5 block">Supporting Links</span>
                                    <div className="flex flex-col gap-1">
                                      {cand.supporting_links.map((link: string, idx: number) => (
                                        <a key={idx} href={link.startsWith('http') ? link : `https://${link}`} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-500 hover:underline flex items-center gap-1">
                                          <Link2 className="w-3 h-3" />
                                          {link}
                                        </a>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>"""
content = content.replace(old_candidate_pitch, new_candidate_pitch)

# Also need to add Link2 import if not exists, but lucide-react should already have some imports. Let's just use it and add import if needed.
if "Link2" not in content and "lucide-react" in content:
    content = content.replace("MessageSquare,", "MessageSquare, Link2,")

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated app/recruiter/project-contributions/page.tsx")
