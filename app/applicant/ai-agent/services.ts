import { apiClient } from "@/lib/api-client"

export const CareerAgentService = {
  // Agent Control & State
  getLifecycleState: async (agentType: string = 'ApplicantCareerAgent') => {
    try {
      return await apiClient.get(`/v1/agent-lifecycle/state?agent_type=${agentType}`);
    } catch (e) {
      console.error("Failed to fetch agent state", e);
      return null;
    }
  },

  sendControlCommand: async (command: 'enable' | 'disable' | 'pause' | 'resume', agentType: string = 'ApplicantCareerAgent') => {
    try {
      return await apiClient.post(`/v1/agent-lifecycle/control`, { agent_type: agentType, command });
    } catch (e) {
      console.error("Failed to send control command", e);
      return { status: 'error' };
    }
  },

  // Dashboards & Stats
  getDashboardSummary: async (agentType: string = 'ApplicantCareerAgent') => {
    try {
      return await apiClient.get(`/v1/agent-lifecycle/dashboard-summary?agent_type=${agentType}`);
    } catch (e) {
      console.error("Failed to fetch dashboard summary", e);
      return null;
    }
  },

  getAgentStats: async (agentType: string = 'ApplicantCareerAgent') => {
    try {
      return await apiClient.get(`/v1/agent-lifecycle/agent-stats?agent_type=${agentType}`);
    } catch (e) {
      console.error("Failed to fetch agent stats", e);
      return null;
    }
  },

  // Timeline & History
  getTimeline: async (agentType: string = 'ApplicantCareerAgent') => {
    try {
      return await apiClient.get(`/v1/agent-lifecycle/timeline?agent_type=${agentType}`);
    } catch (e) {
      console.error("Failed to fetch timeline", e);
      return [];
    }
  },

  getEventHistory: async (agentType: string = 'ApplicantCareerAgent', limit: number = 10) => {
    try {
      return await apiClient.get(`/v1/agent-lifecycle/history?agent_type=${agentType}&limit=${limit}`);
    } catch (e) {
      console.error("Failed to fetch event history", e);
      return [];
    }
  },

  getInsights: async () => {
    try {
      return await apiClient.get(`/v1/agent-lifecycle/insights`);
    } catch (e) {
      console.error("Failed to fetch insights", e);
      return null;
    }
  },

  // Opportunities & Feeds
  getOpportunityFeed: async (agentType: string = 'ApplicantCareerAgent') => {
    try {
      return await apiClient.get(`/v1/agent-lifecycle/opportunity-feed?agent_type=${agentType}`);
    } catch (e) {
      console.error("Failed to fetch opportunity feed", e);
      return [];
    }
  },

  getMatches: async (userId: string) => {
    try {
      if (!userId) return [];
      return await apiClient.get(`/ai/matches/user/${userId}`);
    } catch (e) {
      console.error("Failed to fetch AI matches", e);
      return [];
    }
  },

  // Actions & Approvals
  getPendingApprovals: async (agentType: string = 'ApplicantCareerAgent') => {
    try {
      return await apiClient.get(`/v1/agent-lifecycle/pending-approvals?agent_type=${agentType}`);
    } catch (e) {
      console.error("Failed to fetch pending approvals", e);
      return [];
    }
  },

  handleAction: async (actionId: string, actionType: string, payload: any = {}) => {
    try {
      // In a real system, this might hit a specific approval endpoint, but we map it to control/actions for now
      return await apiClient.post(`/v1/agent-lifecycle/action`, { action_id: actionId, action_type: actionType, ...payload });
    } catch (e) {
      console.error("Failed to handle action", e);
      return { success: false };
    }
  },

  getNotifications: async (agentType: string = 'ApplicantCareerAgent') => {
    try {
      return await apiClient.get(`/v1/agent-lifecycle/notifications?agent_type=${agentType}`);
    } catch (e) {
      console.error("Failed to fetch notifications", e);
      return [];
    }
  },

  // Application & Job interactions
  applyToOpportunity: async (jobId: string) => {
    try {
      return await apiClient.post(`/applications`, { job_id: jobId });
    } catch (e) {
      console.error("Failed to apply to opportunity", e);
      return { success: false };
    }
  },

  dismissOpportunity: async (jobId: string) => {
    try {
      return await apiClient.post(`/v1/agent-lifecycle/action/dismiss`, { job_id: jobId });
    } catch (e) {
      console.error("Failed to dismiss opportunity", e);
      return { success: false };
    }
  },

  // Fallbacks for missing endpoints, querying standard APIs
  getRecentApplications: async (userId?: string) => {
    try {
      if (!userId) return [];
      return await apiClient.get(`/applications/applicant/${userId}`);
    } catch (e) {
      console.error("Failed to fetch recent applications", e);
      return [];
    }
  },
  
  getConnectedSources: async () => {
    try {
      return await apiClient.get(`/v1/agent-lifecycle/connected-sources`);
    } catch (e) {
      console.error("Failed to fetch connected sources", e);
      return [];
    }
  },

  toggleConnectedSource: async (id: string, connected: boolean) => {
    try {
      return await apiClient.post(`/v1/agent-lifecycle/connected-sources/${id}/toggle`, { connected });
    } catch (e) {
      console.error("Failed to toggle source", e);
      return { success: false };
    }
  },

  refreshConnectedSource: async (id: string) => {
    try {
      return await apiClient.post(`/v1/agent-lifecycle/connected-sources/${id}/refresh`, {});
    } catch (e) {
      console.error("Failed to refresh source", e);
      return { success: false };
    }
  },
  
  saveConfig: async (config: any) => {
    try {
      return await apiClient.put(`/v1/agent-lifecycle/config`, config);
    } catch (e) {
      console.error("Failed to save config", e);
      return { success: false };
    }
  },
  
  getApplicationDetails: async (id: string) => {
    try {
      return await apiClient.get(`/v1/agent-lifecycle/applications/${id}/ai-review`);
    } catch (e) {
      return null;
    }
  },
  
  getInterviewDetails: async (id: string) => {
    try {
      return await apiClient.get(`/v1/agent-lifecycle/interviews/${id}/ai-prep`);
    } catch (e) {
      return null;
    }
  },
  
  getOpportunityDetails: async (id: string) => {
    try {
      return await apiClient.get(`/v1/agent-lifecycle/jobs/${id}/ai-details`);
    } catch (e) {
      return null;
    }
  },

  getCareerDna: async () => {
    try {
      return await apiClient.get(`/v1/agent-lifecycle/profile/career-dna`);
    } catch (e) {
      console.error("Failed to fetch Career DNA", e);
      return null;
    }
  },

  regenerateCareerDna: async () => {
    try {
      return await apiClient.post(`/v1/agent-lifecycle/profile/career-dna/regenerate`);
    } catch (e) {
      console.error("Failed to regenerate Career DNA", e);
      return null;
    }
  },

  approveCareerDna: async () => {
    try {
      return await apiClient.post(`/v1/agent-lifecycle/profile/career-dna/approve`);
    } catch (e) {
      console.error("Failed to approve Career DNA", e);
      return null;
    }
  },

  getCareerDnaHistory: async () => {
    try {
      return await apiClient.get(`/v1/agent-lifecycle/profile/career-dna/history`);
    } catch (e) {
      console.error("Failed to fetch Career DNA history", e);
      return [];
    }
  }
};

