"use client"

import { useState, useEffect } from "react"
import { useUser } from "@/lib/user-context"
import { apiClient } from "@/lib/api-client"
import { useOrganization } from "@/hooks/use-organization"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"

interface AuditLog {
  id: string
  action: string
  actor_id: string
  target_id: string
  branch_id: string | null
  department_id: string | null
  changes: any
  ip_address: string
  timestamp: string
}

export default function AuditLogsPage() {
  const { getToken } = useUser()
  const token = getToken()
  const { activeOrgId, loading: orgLoading } = useOrganization()
  
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!token || !activeOrgId) {
      if (!orgLoading && !activeOrgId) setLoading(false)
      return
    }

    const fetchLogs = async () => {
      try {
        const data = await apiClient.get(`/v1/organization-management/${activeOrgId}/audit-logs`)
        if (data) {
          setLogs(data)
        }
      } catch (err) {
        console.error("Failed to fetch logs:", err)
      } finally {
        setLoading(false)
      }
    }
    
    fetchLogs()
  }, [activeOrgId, orgLoading, token])

  if (loading || orgLoading) return <div className="p-8">Loading audit logs...</div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Audit Logs</h1>
        <p className="text-muted-foreground">Immutable record of organizational changes.</p>
      </div>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Timestamp</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Actor ID</TableHead>
              <TableHead>Target ID</TableHead>
              <TableHead>Changes</TableHead>
              <TableHead>IP</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  No audit logs found.
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-xs whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {log.action}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-medium text-xs truncate max-w-[120px]">
                    {log.actor_id}
                  </TableCell>
                  <TableCell className="font-medium text-xs truncate max-w-[120px]">
                    {log.target_id}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">
                    {JSON.stringify(log.changes)}
                  </TableCell>
                  <TableCell className="text-xs">{log.ip_address}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
