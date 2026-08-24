"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw, Download, FileText } from "lucide-react";
import { ApplicantPortfolioDocument } from "@/components/ApplicantPortfolioDocument";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api-client";

export function ApplicantPortfolioView() {
  const [portfolio, setPortfolio] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchPortfolio();
  }, []);

  const fetchPortfolio = async () => {
    setLoading(true);
    try {
      const data = await apiClient.get("/v1/portfolios/me");
      if (data) {
        setPortfolio(data);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const regeneratePortfolio = async () => {
    setRegenerating(true);
    try {
      const data = await apiClient.post("/v1/portfolios/me/regenerate");
      if (data) {
        toast({ title: "Regeneration Queued", description: "Your AI Career Portfolio is being updated. You will be notified when it's ready." });
        
        // Poll backend to detect when the new portfolio is ready
        let retries = 5;
        const currentVersion = portfolio?.version || 0;
        
        const pollInterval = setInterval(async () => {
          if (retries <= 0) {
            clearInterval(pollInterval);
            setRegenerating(false);
            return;
          }
          retries--;
          
          try {
            const pollData = await apiClient.get("/v1/portfolios/me");
            if (pollData && (pollData.version > currentVersion || (!currentVersion && pollData))) {
              setPortfolio(pollData);
              clearInterval(pollInterval);
              setRegenerating(false);
              toast({ title: "Portfolio Ready", description: "Your AI Career Portfolio has been successfully generated." });
              return;
            }
          } catch (e) {}
        }, 1500);
        
        return; // keep regenerating state true while polling
      } else {
        toast({ title: "Error", description: "Failed to queue regeneration.", variant: "destructive" });
      }
    } catch (e) {
      console.error(e);
      toast({ title: "Error", description: "Network error occurred.", variant: "destructive" });
    }
    setRegenerating(false);
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Loading AI Career Portfolio...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h3 className="font-semibold text-slate-900">Your Professional Presentation</h3>
          <p className="text-sm text-slate-500">This is exactly what recruiters see when you apply using CareerAgent.</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={regeneratePortfolio} disabled={regenerating}>
            <RefreshCw className={`w-4 h-4 mr-2 ${regenerating ? 'animate-spin' : ''}`} />
            {regenerating ? 'Updating...' : 'Regenerate Now'}
          </Button>
          <Button className="bg-indigo-600 hover:bg-indigo-700">
            <Download className="w-4 h-4 mr-2" />
            Download PDF
          </Button>
        </div>
      </div>
      
      {portfolio ? (
        <ApplicantPortfolioDocument portfolio={portfolio} />
      ) : (
        <div className="bg-white p-12 text-center rounded-xl border border-slate-200">
          <FileText className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-900 mb-2">No Portfolio Generated Yet</h3>
          <p className="text-slate-500 mb-6">Complete your profile or upload a resume to generate your AI Career Portfolio.</p>
          <Button onClick={regeneratePortfolio} disabled={regenerating} className="bg-indigo-600 hover:bg-indigo-700">
            {regenerating ? 'Generating...' : 'Generate Now'}
          </Button>
        </div>
      )}
    </div>
  );
}
