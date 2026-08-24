'use client'

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useUser } from './user-context';
import { apiClient } from './api-client';

export type SavedJobStatus = 'Watching' | 'Archived' | 'Applied' | 'Closed' | 'Expired' | 'Removed by User';

export interface SavedJobEvent {
  id: string;
  saved_job_id: string;
  event_type: string;
  previous_value: any;
  new_value: any;
  trigger_source: string;
  ai_explanation: string;
  created_at: string;
}

export interface SavedJob {
  id: string;
  job_id: string;
  status: SavedJobStatus;
  baseline_snapshot: any;
  current_match_score?: number;
  created_at: string;
  updated_at: string;
  current_job?: any;
}

interface SavedJobsContextType {
  savedJobs: SavedJob[];
  loading: boolean;
  refresh: () => Promise<void>;
  watchJob: (jobId: string) => Promise<boolean>;
  updateWatchStatus: (savedJobId: string, status: SavedJobStatus) => Promise<boolean>;
  toggleWatchJob: (jobId: string) => Promise<boolean>;
  isJobSaved: (jobId: string) => boolean;
  getJobStatus: (jobId: string) => SavedJobStatus | null;
  getEvents: (savedJobId: string) => Promise<SavedJobEvent[]>;
}

const SavedJobsContext = createContext<SavedJobsContextType | undefined>(undefined);

export function SavedJobsProvider({ children }: { children: React.ReactNode }) {
  // Use currentUser (token is handled automatically by apiClient)
  const { currentUser } = useUser();
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    // Guard: only applicants can have saved jobs
    if (!currentUser || currentUser.role !== 'applicant') {
      setSavedJobs([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const data = await apiClient.get('/v1/saved-jobs/');
      if (data) {
        setSavedJobs(data);
      }
    } catch (e) {
      console.error('[SavedJobs] refresh error:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser]);

  const watchJob = async (jobId: string) => {
    try {
      await apiClient.post(`/v1/saved-jobs/${jobId}`);
      await refresh();
      return true;
    } catch (e) {
      console.error('[SavedJobs] watchJob exception:', e);
      return false;
    }
  };

  const updateWatchStatus = async (savedJobId: string, status: SavedJobStatus) => {
    try {
      await apiClient.patch(`/v1/saved-jobs/${savedJobId}/status`, { status });
      await refresh();
      return true;
    } catch (e) {
      console.error('[SavedJobs] updateWatchStatus exception:', e);
      return false;
    }
  };

  const toggleWatchJob = async (jobId: string) => {
    const sj = savedJobs.find(sj => sj.job_id === jobId);
    if (sj && sj.status !== 'Removed by User') {
      return await updateWatchStatus(sj.id, 'Removed by User');
    } else {
      return await watchJob(jobId);
    }
  };

  const getEvents = async (savedJobId: string) => {
    try {
      const data = await apiClient.get(`/v1/saved-jobs/${savedJobId}/events`);
      if (data) {
        return data;
      }
      return [];
    } catch (e) {
      console.error('[SavedJobs] getEvents exception:', e);
      return [];
    }
  };

  const isJobSaved = (jobId: string) => {
    const sj = savedJobs.find(sj => sj.job_id === jobId);
    return sj ? sj.status !== 'Removed by User' : false;
  };

  const getJobStatus = (jobId: string) => {
    const sj = savedJobs.find(sj => sj.job_id === jobId);
    return sj ? sj.status : null;
  };

  return (
    <SavedJobsContext.Provider value={{ savedJobs, loading, refresh, watchJob, updateWatchStatus, toggleWatchJob, isJobSaved, getJobStatus, getEvents }}>
      {children}
    </SavedJobsContext.Provider>
  );
}

export function useSavedJobs() {
  const context = useContext(SavedJobsContext);
  if (context === undefined) {
    throw new Error('useSavedJobs must be used within a SavedJobsProvider');
  }
  return context;
}
