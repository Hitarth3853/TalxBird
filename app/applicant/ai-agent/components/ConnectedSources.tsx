import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { CareerAgentService } from "../services";
import { Github, Linkedin, Globe, GraduationCap, Code, Database, BookOpen, RefreshCw, Unplug, Plus } from "lucide-react";

const iconMap: any = {
  Github, Linkedin, Globe, GraduationCap, Code, Database, BookOpen
};

export function ConnectedSources({ sources, setSources }: { sources: any[], setSources: any }) {
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const handleToggle = async (id: string, currentlyConnected: boolean) => {
    setLoadingId(id);
    try {
      const res = await CareerAgentService.toggleConnectedSource(id, !currentlyConnected);
      if (res.success !== false) {
        toast.success(currentlyConnected ? "Disconnected successfully" : "Connected successfully");
        setSources(sources.map(s => s.id === id ? { ...s, connected: !currentlyConnected, lastSync: !currentlyConnected ? 'Just now' : null } : s));
      }
    } catch (e) {
      toast.error("Action failed.");
    }
    setLoadingId(null);
  };

  const handleRefresh = async (id: string) => {
    setLoadingId(`refresh-${id}`);
    try {
      const res = await CareerAgentService.refreshConnectedSource(id);
      if (res.success !== false) {
        toast.success("Source synced successfully");
        setSources(sources.map(s => s.id === id ? { ...s, lastSync: 'Just now' } : s));
      }
    } catch (e) {
      toast.error("Sync failed.");
    }
    setLoadingId(null);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {sources.map(source => {
        const Icon = iconMap[source.icon] || Globe;
        return (
          <Card key={source.id} className={`shadow-sm border-slate-200 transition-all ${source.connected ? 'border-emerald-200 bg-emerald-50/10' : 'opacity-80'}`}>
            <CardContent className="p-5 flex flex-col h-full justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${source.connected ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{source.name}</h3>
                  {source.connected ? (
                    <div className="text-xs text-slate-500 mt-1">
                      <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-1 animate-pulse"></span>
                      Connected
                    </div>
                  ) : (
                    <div className="text-xs text-slate-400 mt-1">Not connected</div>
                  )}
                </div>
              </div>
              
              {source.connected && source.details && (
                <div className="text-sm font-medium text-slate-700 bg-white rounded-md p-2 border border-slate-100">
                  {source.details}
                </div>
              )}

              <div className="flex items-center justify-between mt-2 pt-4 border-t border-slate-100">
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                  {source.connected ? `Synced ${source.lastSync}` : 'Offline'}
                </span>
                
                <div className="flex items-center gap-2">
                  {source.connected ? (
                    <>
                      <Button variant="outline" size="icon" className="h-7 w-7 rounded-full text-slate-500 hover:text-slate-900" onClick={() => handleRefresh(source.id)} disabled={loadingId === `refresh-${source.id}`}>
                        <RefreshCw className={`w-3 h-3 ${loadingId === `refresh-${source.id}` ? 'animate-spin' : ''}`} />
                      </Button>
                      <Button variant="outline" size="icon" className="h-7 w-7 rounded-full text-rose-500 hover:text-rose-700 hover:bg-rose-50 border-rose-200" onClick={() => handleToggle(source.id, true)} disabled={loadingId === source.id}>
                        {loadingId === source.id ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Unplug className="w-3 h-3" />}
                      </Button>
                    </>
                  ) : (
                    <Button variant="default" size="sm" className="h-7 text-xs bg-slate-900 rounded-full" onClick={() => handleToggle(source.id, false)} disabled={loadingId === source.id}>
                      {loadingId === source.id ? <RefreshCw className="w-3 h-3 animate-spin mr-1" /> : <Plus className="w-3 h-3 mr-1" />}
                      Connect
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
