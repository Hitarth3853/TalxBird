"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, Cell } from "recharts"

interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  trend?: {
    value: number
    isPositive: boolean
  }
}

export function StatCard({ title, value, subtitle, trend }: StatCardProps) {
  return (
    <Card className="bg-card border-border shadow-sm">
      <CardContent className="p-6">
        <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-2">{title}</h3>
        <div className="flex items-end gap-3">
          <span className="text-3xl font-extrabold text-foreground">{value}</span>
          {trend && (
            <span className={`text-sm font-bold ${trend.isPositive ? 'text-emerald-500' : 'text-destructive'} mb-1`}>
              {trend.isPositive ? '+' : '-'}{Math.abs(trend.value)}%
            </span>
          )}
        </div>
        {subtitle && <p className="text-xs text-muted-foreground mt-2">{subtitle}</p>}
      </CardContent>
    </Card>
  )
}

interface LineChartCardProps {
  title: string
  data: any[]
  dataKey: string
  xAxisKey: string
  color?: string
}

export function LineChartCard({ title, data, dataKey, xAxisKey, color = "var(--company-primary)" }: LineChartCardProps) {
  return (
    <Card className="bg-card border-border shadow-sm flex flex-col h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-bold text-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 p-0 pb-4 px-2 min-h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.5} />
            <XAxis dataKey={xAxisKey} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} />
            <RechartsTooltip 
              contentStyle={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', borderRadius: '8px', fontSize: '12px', fontWeight: 'bold' }}
              itemStyle={{ color: 'var(--foreground)' }}
            />
            <Line type="monotone" dataKey={dataKey} stroke={color} strokeWidth={3} dot={false} activeDot={{ r: 6, fill: color, stroke: 'var(--card)', strokeWidth: 2 }} />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

interface BarChartCardProps {
  title: string
  data: any[]
  dataKey: string
  yAxisKey: string
}

export function BarChartCard({ title, data, dataKey, yAxisKey }: BarChartCardProps) {
  return (
    <Card className="bg-card border-border shadow-sm flex flex-col h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-bold text-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 p-0 pb-4 px-2 min-h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart layout="vertical" data={data} margin={{ top: 0, right: 20, left: 20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" opacity={0.5} />
            <XAxis type="number" hide />
            <YAxis dataKey={yAxisKey} type="category" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--foreground)', fontWeight: 600 }} />
            <RechartsTooltip 
              cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
              contentStyle={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', borderRadius: '8px', fontSize: '12px', fontWeight: 'bold' }}
            />
            <Bar dataKey={dataKey} radius={[0, 4, 4, 0]} barSize={20}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={`oklch(${0.6 - (index * 0.05)} 0.20 264)`} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
