import os

files_to_change = {
    r"app/applicant/ai-agent/services.ts": [
        ('import { mockDnaStats', 'import { apiClient } from "@/lib/api-client"\nimport { mockDnaStats'),
        ('      const res = await fetch(\'http://localhost:8000/api/jobs\');\n      if (res.ok) {\n        const data = await res.json();\n        const jobs = data.data || [];',
         '      const data = await apiClient.get("/jobs");\n      if (data) {\n        const jobs = data.data || [];'),
        ('  getLifecycleState: async (agentType: string = \'ApplicantCareerAgent\', token?: string) => {\n    try {\n      const res = await fetch(`http://localhost:8000/api/v1/agent-lifecycle/state?agent_type=${agentType}`, {\n        headers: token ? { \'Authorization\': `Bearer ${token}` } : {}\n      });\n      if (!res.ok) throw new Error(\'Failed to fetch agent state\');\n      return await res.json();',
         '  getLifecycleState: async (agentType: string = \'ApplicantCareerAgent\', token?: string) => {\n    try {\n      return await apiClient.get(`/v1/agent-lifecycle/state?agent_type=${agentType}`);'),
        ('  getEventHistory: async (agentType: string = \'ApplicantCareerAgent\', limit: number = 10, token?: string) => {\n    try {\n      const res = await fetch(`http://localhost:8000/api/v1/agent-lifecycle/history?agent_type=${agentType}&limit=${limit}`, {\n        headers: token ? { \'Authorization\': `Bearer ${token}` } : {}\n      });\n      if (!res.ok) throw new Error(\'Failed to fetch agent history\');\n      return await res.json();',
         '  getEventHistory: async (agentType: string = \'ApplicantCareerAgent\', limit: number = 10, token?: string) => {\n    try {\n      return await apiClient.get(`/v1/agent-lifecycle/history?agent_type=${agentType}&limit=${limit}`);'),
        ('  sendControlCommand: async (agentType: string, command: \'enable\' | \'disable\' | \'pause\' | \'resume\', token?: string) => {\n    try {\n      const headers: any = { \'Content-Type\': \'application/json\' };\n      if (token) headers[\'Authorization\'] = `Bearer ${token}`;\n      \n      const res = await fetch(`http://localhost:8000/api/v1/agent-lifecycle/control`, {\n        method: \'POST\',\n        headers,\n        body: JSON.stringify({ agent_type: agentType, command })\n      });\n      if (!res.ok) throw new Error(\'Failed to send control command\');\n      return await res.json();',
         '  sendControlCommand: async (agentType: string, command: \'enable\' | \'disable\' | \'pause\' | \'resume\', token?: string) => {\n    try {\n      return await apiClient.post(`/v1/agent-lifecycle/control`, { agent_type: agentType, command });')
    ],
    r"app/applicant/ai-agent/components/AgentControlPanel.tsx": [
        ('import { Bot', 'import { apiClient } from "@/lib/api-client"\nimport { Bot'),
        ('    fetch(`http://localhost:8000/api/v1/agent-lifecycle/history?agent_type=${AGENT_TYPE}&limit=5`, {\n      headers: { Authorization: `Bearer ${user.id}` }\n    })\n      .then(r => r.ok ? r.json() : [])\n      .then(data => setHistory(Array.isArray(data) ? data : []))\n      .catch(() => setHistory([]))',
         '    apiClient.get(`/v1/agent-lifecycle/history?agent_type=${AGENT_TYPE}&limit=5`)\n      .then(data => setHistory(Array.isArray(data) ? data : []))\n      .catch(() => setHistory([]))')
    ],
    r"app/recruiter/post-job/ai-service.ts": [
        ('export interface JobDraft {', 'import { apiClient } from "@/lib/api-client"\n\nexport interface JobDraft {'),
        ('export async function generateJobFromPrompt(prompt: string, currentDraft: JobDraft): Promise<JobDraft> {\n  const API_URL = process.env.NEXT_PUBLIC_API_URL || \'http://localhost:8000/api/v1\';\n  \n  if (!token) {\n    throw new Error("Authentication token not found.");\n  }\n  \n  const response = await fetch(`${API_URL}/job-creation-agent/draft`, {\n    method: \'POST\',\n    headers: {\n      \'Content-Type\': \'application/json\',\n      \'Authorization\': `Bearer ${token}`\n    },\n    body: JSON.stringify({ prompt, current_draft: currentDraft })\n  });\n\n  if (!response.ok) {\n    throw new Error(\'Failed to communicate with AI Job Creation Agent\');\n  }\n\n  return response.json();',
         'export async function generateJobFromPrompt(prompt: string, currentDraft: JobDraft): Promise<JobDraft> {\n  return apiClient.post("/v1/job-creation-agent/draft", { prompt, current_draft: currentDraft });'),
        ('export async function generateJobFromDocument(fileName: string): Promise<JobDraft> {\n  const API_URL = process.env.NEXT_PUBLIC_API_URL || \'http://localhost:8000/api/v1\';\n  \n  if (!token) {\n    throw new Error("Authentication token not found.");\n  }\n  \n  // Here we would ideally extract text or pass the file. For mock purposes, we pass the filename\n  const response = await fetch(`${API_URL}/job-creation-agent/parse-document`, {\n    method: \'POST\',\n    headers: {\n      \'Content-Type\': \'application/json\',\n      \'Authorization\': `Bearer ${token}`\n    },\n    body: JSON.stringify({ file_name: fileName, extracted_text: "Extracted mock document text." })\n  });\n\n  if (!response.ok) {\n    throw new Error(\'Failed to parse document via AI Job Creation Agent\');\n  }\n\n  return response.json();',
         'export async function generateJobFromDocument(fileName: string): Promise<JobDraft> {\n  return apiClient.post("/v1/job-creation-agent/parse-document", {\n    file_name: fileName,\n    extracted_text: "Extracted mock document text."\n  });')
    ],
    r"app/advertiser/dashboard/campaigns/page.tsx": [
        ('import { useState', 'import { apiClient } from "@/lib/api-client"\nimport { useState'),
        ('    fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"}/advertisers/campaigns`, {\n      headers: {\n        "Authorization": `Bearer ${localStorage.getItem("token") || ""}` // We still use token for API calls in frontend\n      }\n    })\n      .then(res => res.json())\n      .then(data => {\n        if (Array.isArray(data)) {\n          setCampaigns(data)\n        }\n      })\n      .finally(() => setLoading(false))',
         '    apiClient.get("/advertisers/campaigns")\n      .then(data => {\n        if (Array.isArray(data)) {\n          setCampaigns(data)\n        }\n      })\n      .catch(err => console.error(err))\n      .finally(() => setLoading(false))')
    ],
    r"app/advertiser/dashboard/campaigns/create/page.tsx": [
        ('import { useState } from "react"', 'import { useState } from "react"\nimport { apiClient } from "@/lib/api-client"'),
        ('      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"}/advertisers/campaigns`, {\n        method: "POST",\n        headers: {\n          "Content-Type": "application/json",\n          "Authorization": `Bearer ${localStorage.getItem("token") || ""}`\n        },\n        body: JSON.stringify(formData)\n      })\n      \n      if (res.ok) {\n        router.push("/advertiser/dashboard/campaigns")\n      } else {\n        alert("Failed to create campaign")\n      }',
         '      await apiClient.post("/advertisers/campaigns", formData)\n      router.push("/advertiser/dashboard/campaigns")')
    ],
    r"app/companies/components/MarketAnalytics.tsx": [
        ('import { useState', 'import { apiClient } from "@/lib/api-client"\nimport { useState'),
        ('        const res = await fetch(\'http://localhost:8000/api/market-trends\')\n        if (res.ok) {\n          const json = await res.json()\n          setData(json)\n        } else {\n          throw new Error("Backend returned an error")\n        }',
         '        const data = await apiClient.get("/market-trends")\n        if (data) {\n          setData(data)\n        }')
    ]
}

root_dir = r"c:\Users\hitarth\OneDrive\Desktop\hitarth"

for relpath, replacements in files_to_change.items():
    fpath = os.path.join(root_dir, relpath.replace("/", os.sep))
    if not os.path.exists(fpath):
        print(f"File not found: {fpath}")
        continue
        
    print(f"Migrating {relpath}...")
    with open(fpath, "r", encoding="utf-8") as f:
        content = f.read()
        
    modified = content
    for target, replacement in replacements:
        modified = modified.replace(target, replacement)
        
    with open(fpath, "w", encoding="utf-8") as f:
        f.write(modified)
        
    print(f"Successfully migrated {relpath}!")
