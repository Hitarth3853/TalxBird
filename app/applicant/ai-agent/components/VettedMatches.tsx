import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { CareerAgentService } from "../services";
import { Sparkles, MapPin, DollarSign, Briefcase, Eye, Bookmark, Send, ExternalLink, ShieldAlert, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { XaiDrawer } from "./XaiDrawer";

export function VettedMatches({ matches, setMatches }: { matches: any[], setMatches: any }) {
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [xaiOpen, setXaiOpen] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<any>(null);

  const handleApply = async (id: string) => {
    setLoadingAction(`apply-${id}`);
    try {
      const res = await CareerAgentService.applyToOpportunity(id);
      if (res.success !== false) { // Assuming success or truthy object
        toast.success("Application submitted manually");
        setMatches(matches.map(m => m.id === id ? { ...m, status: 'applied' } : m));
      }
    } catch(e) {}
    setLoadingAction(null);
  };

  const handleHide = async (id: string) => {
    setLoadingAction(`hide-${id}`);
    try {
      const res = await CareerAgentService.dismissOpportunity(id);
      if (res.success !== false) {
        toast.info("Match removed from recommendations");
        setMatches(matches.filter(m => m.id !== id));
      }
    } catch(e) {}
    setLoadingAction(null);
  };

  if (matches.length === 0) {
    return (
      <div className="py-12 text-center border-2 border-dashed border-slate-200 rounded-xl">
        <Sparkles className="w-8 h-8 text-slate-300 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-900">No active recommendations</h3>
        <p className="text-sm text-slate-500 mt-1">Your CareerAgent is scanning the network for matches.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {matches.map((match) => (
        <Card key={match.id} className="shadow-sm border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
          <div className="flex flex-col md:flex-row">
            {/* Match Score Ring Section */}
            <div className="md:w-48 bg-slate-50 p-6 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-slate-100">
              <div className="relative w-24 h-24 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="45" fill="none" stroke="#e2e8f0" strokeWidth="8" />
                  <circle cx="50" cy="50" r="45" fill="none" stroke={match.matchScore >= 90 ? "#10b981" : "#3b82f6"} strokeWidth="8" strokeDasharray={`${match.matchScore * 2.827} 282.7`} strokeLinecap="round" />
                </svg>
                <div className="absolute flex flex-col items-center justify-center">
                  <span className="text-2xl font-black text-slate-900">{match.matchScore}%</span>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Match</span>
                </div>
              </div>
              <Badge variant="outline" className={`mt-3 ${match.autoApplyEligible ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                {match.autoApplyEligible ? 'Auto-Apply Ready' : 'Manual Review'}
              </Badge>
            </div>

            {/* Details Section */}
            <div className="flex-1 p-6 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{match.title}</h3>
                    <Link href={`/companies/${match.companyId || 'not-found'}`} className="text-indigo-600 font-semibold hover:underline flex items-center gap-1">
                      {match.company} <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                  <span className="text-xs font-mono text-slate-400">{match.posted}</span>
                </div>
                
                {match.description && (
                  <p className="mt-3 text-sm text-slate-600 leading-relaxed line-clamp-2">
                    {match.description}
                  </p>
                )}
                
                <div className="flex flex-wrap gap-4 mt-3 text-sm text-slate-600 font-medium">
                  <div className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-slate-400" /> {match.location}</div>
                  <div className="flex items-center gap-1.5"><DollarSign className="w-4 h-4 text-slate-400" /> {match.salary}</div>
                  <div className="flex items-center gap-1.5"><Briefcase className="w-4 h-4 text-slate-400" /> {match.workMode}</div>
                </div>

                <div className="mt-4 flex flex-col gap-2">
                  <div className="text-sm">
                    <span className="font-bold text-slate-700 mr-2">Matched:</span>
                    {match.matchedSkills.map((s: string) => <span key={s} className="inline-block bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-xs mr-1.5 font-medium">{s}</span>)}
                  </div>
                  {match.missingSkills.length > 0 && (
                    <div className="text-sm">
                      <span className="font-bold text-slate-700 mr-2">Missing:</span>
                      {match.missingSkills.map((s: string) => <span key={s} className="inline-block bg-rose-50 text-rose-700 px-2 py-0.5 rounded text-xs mr-1.5 font-medium">{s}</span>)}
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 mt-6 pt-4 border-t border-slate-100">
                {match.status === 'applied' ? (
                  <Button disabled variant="outline" className="text-emerald-700 border-emerald-200 bg-emerald-50"><CheckCircle2 className="w-4 h-4 mr-2" /> Applied</Button>
                ) : (
                  <Button onClick={() => handleApply(match.id)} disabled={loadingAction === `apply-${match.id}`} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                    {loadingAction === `apply-${match.id}` ? 'Applying...' : <><Send className="w-4 h-4 mr-2" /> Apply Now</>}
                  </Button>
                )}
                
                <Button variant="outline" className="text-slate-700" onClick={() => { setSelectedMatch(match); setXaiOpen(true); }}>
                  <Sparkles className="w-4 h-4 mr-2 text-amber-500" /> AI Explanation
                </Button>
                
                <div className="flex-1"></div>
                <Button variant="ghost" size="sm" className="text-slate-500 hover:text-slate-900" onClick={() => handleHide(match.id)} disabled={loadingAction === `hide-${match.id}`}>
                  Hide
                </Button>
              </div>
            </div>
          </div>
        </Card>
      ))}
      <XaiDrawer open={xaiOpen} onOpenChange={setXaiOpen} match={selectedMatch} />
    </div>
  );
}
