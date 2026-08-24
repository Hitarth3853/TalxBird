'use client'

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useUser } from './user-context';
import { useToast } from '@/components/ui/use-toast';
import { apiClient } from './api-client';

export type SavedCompanyStatus = 'Watching' | 'Archived' | 'Closed' | 'Removed by User';

export interface SavedCompanyEvent {
  id: string;
  saved_company_id: string;
  event_type: string;
  previous_value: any;
  new_value: any;
  trigger_source: string;
  ai_explanation: string;
  created_at: string;
}

export interface SavedCompany {
  id: string;
  company_id: string;
  status: SavedCompanyStatus;
  baseline_snapshot: any;
  created_at: string;
  updated_at: string;
  company?: any;
}

interface SavedCompaniesContextType {
  savedCompanies: SavedCompany[];
  loading: boolean;
  refresh: () => Promise<void>;
  watchCompany: (companyId: string) => Promise<boolean>;
  updateWatchStatus: (savedCompanyId: string, status: SavedCompanyStatus) => Promise<boolean>;
  toggleWatchCompany: (companyId: string) => Promise<boolean>;
  isCompanySaved: (companyId: string) => boolean;
  getCompanyStatus: (companyId: string) => SavedCompanyStatus | null;
  getEvents: (savedCompanyId: string) => Promise<SavedCompanyEvent[]>;
}

const SavedCompaniesContext = createContext<SavedCompaniesContextType | undefined>(undefined);

export function SavedCompaniesProvider({ children }: { children: React.ReactNode }) {
  const { currentUser } = useUser();
  const { toast } = useToast();
  const [savedCompanies, setSavedCompanies] = useState<SavedCompany[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    if (!currentUser || currentUser.role !== 'applicant') {
      setSavedCompanies([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const data = await apiClient.get('/v1/saved-companies/');
      if (data) {
        const mapped = data.map((item: any) => ({
          ...item,
          company_id: item.company_id || item.organization_id || (item.company && item.company.id) || item.companyId || item.id
        }));
        setSavedCompanies(mapped);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, [currentUser]);

  const watchCompany = async (companyId: string) => {
    // Optimistic Update
    const previousCompanies = [...savedCompanies];
    const existingIndex = savedCompanies.findIndex(sc => sc.company_id === companyId);
    
    if (existingIndex >= 0) {
      const updated = [...savedCompanies];
      updated[existingIndex] = { ...updated[existingIndex], status: 'Watching' };
      setSavedCompanies(updated);
    } else {
      setSavedCompanies([...savedCompanies, {
        id: `temp-${Date.now()}`,
        company_id: companyId,
        status: 'Watching',
        baseline_snapshot: {},
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }]);
    }

    try {
      await apiClient.post(`/v1/saved-companies/${companyId}`);
      toast({ title: "Success", description: "Company followed successfully!" });
      await refresh();
      return true;
    } catch (e) {
      console.error(e);
      setSavedCompanies(previousCompanies); // Rollback
      toast({ title: "Error", description: "Could not follow company. Please try again.", variant: "destructive" });
      return false;
    }
  };

  const updateWatchStatus = async (savedCompanyId: string, status: SavedCompanyStatus) => {
    // Optimistic Update
    const previousCompanies = [...savedCompanies];
    const updated = savedCompanies.map(sc => 
      sc.id === savedCompanyId ? { ...sc, status } : sc
    );
    setSavedCompanies(updated);

    try {
      await apiClient.patch(`/v1/saved-companies/${savedCompanyId}/status`, { status });
      if (status === 'Removed by User') {
        toast({ title: "Success", description: "Unfollowed company successfully." });
      }
      await refresh();
      return true;
    } catch (e) {
      console.error(e);
      setSavedCompanies(previousCompanies); // Rollback
      toast({ title: "Error", description: "Could not update follow status.", variant: "destructive" });
      return false;
    }
  };
  
  const toggleWatchCompany = async (companyId: string) => {
    const sc = savedCompanies.find(sc => sc.company_id === companyId);
    if (sc && sc.status !== 'Removed by User') {
      return await updateWatchStatus(sc.id, 'Removed by User');
    } else {
      return await watchCompany(companyId);
    }
  };

  const getEvents = async (savedCompanyId: string) => {
    try {
      const data = await apiClient.get(`/v1/saved-companies/${savedCompanyId}/events`);
      if (data) {
        return data;
      }
      return [];
    } catch (e) {
      console.error(e);
      return [];
    }
  };

  const isCompanySaved = (companyId: string) => {
    const sc = savedCompanies.find(sc => sc.company_id === companyId);
    return sc ? sc.status !== 'Removed by User' : false;
  };
  
  const getCompanyStatus = (companyId: string) => {
    const sc = savedCompanies.find(sc => sc.company_id === companyId);
    return sc ? sc.status : null;
  };

  return (
    <SavedCompaniesContext.Provider value={{ 
      savedCompanies, loading, refresh, watchCompany, updateWatchStatus, 
      toggleWatchCompany, isCompanySaved, getCompanyStatus, getEvents 
    }}>
      {children}
    </SavedCompaniesContext.Provider>
  );
}

export function useSavedCompanies() {
  const context = useContext(SavedCompaniesContext);
  if (context === undefined) {
    throw new Error('useSavedCompanies must be used within a SavedCompaniesProvider');
  }
  return context;
}
