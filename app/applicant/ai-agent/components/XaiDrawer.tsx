import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { BrainCircuit, CheckCircle2, XCircle, FileText, Github, Target } from "lucide-react";

export function XaiDrawer({ open, onOpenChange, match }: { open: boolean, onOpenChange: (o: boolean) => void, match: any }) {
  if (!match) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-xl p-0 overflow-hidden flex flex-col bg-slate-50">
        <div className="p-6 bg-white border-b border-slate-100 flex-shrink-0">
          <SheetHeader>
            <div className="flex items-center gap-3 text-indigo-600 mb-2">
              <BrainCircuit className="w-6 h-6" />
              <SheetTitle className="text-xl">AI Reasoning Breakdown</SheetTitle>
            </div>
            <SheetDescription>
              Understand why your CareerAgent DNA matched with {match.company}
            </SheetDescription>
          </SheetHeader>
          
          <div className="mt-6 flex items-center gap-4">
            <div className="flex-1">
              <div className="flex justify-between mb-2">
                <span className="font-bold text-slate-700 text-sm">Overall Confidence</span>
                <span className="font-black text-slate-900">{match.confidence}%</span>
              </div>
              <Progress value={match.confidence} className="h-2" />
            </div>
          </div>
        </div>

        <ScrollArea className="flex-1 p-6">
          <div className="space-y-8 pb-12">
            
            <div className="space-y-3">
              <h4 className="font-bold text-slate-900 flex items-center gap-2"><FileText className="w-4 h-4 text-slate-400"/> Primary Explanation</h4>
              <p className="text-sm text-slate-600 leading-relaxed bg-indigo-50/50 p-4 rounded-lg border border-indigo-100/50">
                {match.explanation}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-3">
                <h4 className="font-bold text-emerald-700 flex items-center gap-2"><CheckCircle2 className="w-4 h-4"/> Matched Skills</h4>
                <div className="flex flex-wrap gap-2">
                  {match.matchedSkills?.map((s: string) => <Badge key={s} variant="secondary" className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">{s}</Badge>)}
                </div>
              </div>
              <div className="space-y-3">
                <h4 className="font-bold text-rose-700 flex items-center gap-2"><XCircle className="w-4 h-4"/> Missing Skills</h4>
                <div className="flex flex-wrap gap-2">
                  {match.missingSkills?.map((s: string) => <Badge key={s} variant="secondary" className="bg-rose-100 text-rose-700 hover:bg-rose-100">{s}</Badge>)}
                  {match.missingSkills?.length === 0 && <span className="text-sm text-slate-500">None detected</span>}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-bold text-slate-900 flex items-center gap-2"><Github className="w-4 h-4 text-slate-400"/> Supporting Evidence (Connected Sources)</h4>
              <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm space-y-3 text-sm">
                <div className="flex items-start gap-3">
                  <span className="text-indigo-600 font-bold w-20 shrink-0">GitHub</span>
                  <span className="text-slate-600">Found 3 highly starred repositories using React and TypeScript.</span>
                </div>
                <div className="flex items-start gap-3">
                  <span className="text-indigo-600 font-bold w-20 shrink-0">LeetCode</span>
                  <span className="text-slate-600">Problem-solving speed and accuracy aligns with Senior requirements.</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-bold text-slate-900 flex items-center gap-2"><Target className="w-4 h-4 text-slate-400"/> Suggested Improvements</h4>
              <ul className="text-sm text-slate-600 list-disc list-inside space-y-1 pl-1">
                <li>Acquire experience or a certification in {match.missingSkills?.[0] || 'Cloud Architecture'}.</li>
                <li>Highlight open-source contributions in your next manual application.</li>
              </ul>
            </div>

          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  )
}
