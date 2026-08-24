import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import { Badge } from "@/components/ui/badge";

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#6366f1'];

export function DnaDashboard({ stats }: { stats: any }) {
  if (!stats) return null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Core Career Strength Radar */}
        <Card className="col-span-1 md:col-span-2 shadow-sm border-slate-200">
          <CardHeader>
            <CardTitle className="text-lg font-bold text-slate-900">Career Strength Profile</CardTitle>
            <CardDescription>Multi-dimensional analysis across all connected sources</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={stats.radarData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 12 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name="Applicant" dataKey="A" stroke="#10b981" fill="#10b981" fillOpacity={0.4} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Technology Distribution Pie */}
        <Card className="shadow-sm border-slate-200">
          <CardHeader>
            <CardTitle className="text-lg font-bold text-slate-900">Tech Stack Mastery</CardTitle>
            <CardDescription>Proficiency levels</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.techExpertise}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="level"
                  nameKey="name"
                >
                  {stats.techExpertise.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="shadow-sm border-slate-200">
          <CardContent className="pt-6">
            <div className="text-3xl font-black text-slate-900">{stats.projectsCount}</div>
            <div className="text-sm font-semibold text-slate-500 uppercase mt-1">Verified Projects</div>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-slate-200">
          <CardContent className="pt-6">
            <div className="text-3xl font-black text-slate-900">{stats.githubCommits.toLocaleString()}</div>
            <div className="text-sm font-semibold text-slate-500 uppercase mt-1">GitHub Commits</div>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-slate-200">
          <CardContent className="pt-6">
            <div className="text-3xl font-black text-slate-900">{stats.papersPublished}</div>
            <div className="text-sm font-semibold text-slate-500 uppercase mt-1">Research Papers</div>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-slate-200">
          <CardContent className="pt-6">
            <div className="text-3xl font-black text-slate-900">{stats.hackathonsWon}</div>
            <div className="text-sm font-semibold text-slate-500 uppercase mt-1">Hackathons Won</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="shadow-sm border-slate-200">
          <CardHeader>
            <CardTitle className="text-md font-bold text-slate-900">Recognized Strengths</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {stats.strengths.map((s: string, i: number) => (
              <div key={i} className="flex items-center gap-2 text-sm text-emerald-700 bg-emerald-50 px-3 py-2 rounded-md font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span> {s}
              </div>
            ))}
          </CardContent>
        </Card>
        <Card className="shadow-sm border-slate-200">
          <CardHeader>
            <CardTitle className="text-md font-bold text-slate-900">Areas for Growth</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {stats.weaknesses.map((w: string, i: number) => (
              <div key={i} className="flex items-center gap-2 text-sm text-amber-700 bg-amber-50 px-3 py-2 rounded-md font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"></span> {w}
              </div>
            ))}
            {stats.suggestions.map((s: string, i: number) => (
              <div key={`s-${i}`} className="flex items-center gap-2 text-sm text-blue-700 bg-blue-50 px-3 py-2 rounded-md font-medium mt-2 border border-blue-100">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0"></span> {s}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
