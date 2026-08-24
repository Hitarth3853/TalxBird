import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { MultiSelect } from "@/components/ui/multi-select";
import { CareerAgentService } from "../services";
import { Save, RotateCcw, BrainCircuit } from "lucide-react";

const ROLE_OPTIONS = [
  { value: "frontend", label: "Frontend Engineer" },
  { value: "backend", label: "Backend Engineer" },
  { value: "fullstack", label: "Full Stack Engineer" },
  { value: "devops", label: "DevOps Engineer" },
  { value: "data", label: "Data Scientist" },
  { value: "product", label: "Product Manager" },
  { value: "design", label: "UI/UX Designer" },
];

const DEPT_OPTIONS = [
  { value: "engineering", label: "Engineering" },
  { value: "design", label: "Design" },
  { value: "product", label: "Product" },
  { value: "data", label: "Data & Analytics" },
];

const MODE_OPTIONS = [
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
  { value: "onsite", label: "On-site" },
];

export function AgentConfiguration({ initialConfig }: { initialConfig?: any }) {
  const [enabled, setEnabled] = useState(true);
  const [threshold, setThreshold] = useState([90]);
  const [roles, setRoles] = useState<string[]>([]);
  const [depts, setDepts] = useState<string[]>([]);
  const [modes, setModes] = useState<string[]>(["remote"]);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await CareerAgentService.saveConfig({ enabled, threshold, roles, depts, modes });
      if (res.success !== false) toast.success("Configuration saved and synced with CareerAgent DNA");
    } catch(e) {
      toast.error("Failed to save config.");
    }
    setSaving(false);
  };

  const handleReset = () => {
    setEnabled(true);
    setThreshold([90]);
    setRoles([]);
    setDepts([]);
    setModes(["remote"]);
    toast.info("Reset to default recommended configuration");
  };

  return (
    <Card className="shadow-sm border-slate-200">
      <CardHeader className="bg-slate-50/50 border-b border-slate-100 rounded-t-xl">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <BrainCircuit className="w-5 h-5 text-indigo-600" /> Control Center
            </CardTitle>
            <CardDescription>Configure how your autonomous agent operates on your behalf</CardDescription>
          </div>
          <div className="flex items-center gap-3">
            <Label htmlFor="agent-toggle" className="text-sm font-semibold text-slate-700">
              {enabled ? 'Agent Active' : 'Agent Paused'}
            </Label>
            <Switch id="agent-toggle" checked={enabled} onCheckedChange={setEnabled} className="data-[state=checked]:bg-emerald-500" />
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-8 pt-6">
        <div className={`space-y-6 ${!enabled ? 'opacity-50 pointer-events-none' : ''}`}>
          
          <div className="space-y-3">
            <div className="flex justify-between items-end">
              <Label className="text-sm font-bold text-slate-900">Auto-Apply Confidence Threshold</Label>
              <span className="text-2xl font-black text-indigo-600">{threshold[0]}%</span>
            </div>
            <Slider 
              value={threshold} 
              onValueChange={setThreshold} 
              max={100} 
              min={50} 
              step={1} 
              className="py-4"
            />
            <p className="text-xs text-slate-500 font-medium">
              Your agent will automatically apply to roles where the AI match score is equal to or greater than this threshold.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label className="text-sm font-bold text-slate-900">Preferred Roles</Label>
              <MultiSelect options={ROLE_OPTIONS} selected={roles} onChange={setRoles} placeholder="Select target roles..." />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-bold text-slate-900">Preferred Departments</Label>
              <MultiSelect options={DEPT_OPTIONS} selected={depts} onChange={setDepts} placeholder="Select departments..." />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-bold text-slate-900">Work Mode</Label>
              <MultiSelect options={MODE_OPTIONS} selected={modes} onChange={setModes} placeholder="Remote, Hybrid..." />
            </div>
          </div>
          
        </div>
      </CardContent>
      <CardFooter className="bg-slate-50 border-t border-slate-100 rounded-b-xl flex justify-between pt-6">
        <Button variant="ghost" className="text-slate-500 hover:text-slate-900" onClick={handleReset}>
          <RotateCcw className="w-4 h-4 mr-2" /> Reset
        </Button>
        <Button onClick={handleSave} disabled={saving} className="bg-slate-900 hover:bg-slate-800 text-white shadow-md">
          {saving ? <RotateCcw className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
          Save Configuration
        </Button>
      </CardFooter>
    </Card>
  );
}
