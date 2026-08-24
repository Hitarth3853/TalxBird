"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

export function ApplicationSkeleton() {
  return (
    <Card className="bg-card border-border shadow-sm mb-4">
      <CardContent className="p-0">
        <div className="p-5 md:p-6 flex flex-col md:flex-row gap-6">
          <div className="flex-1">
            <div className="flex items-start gap-4">
              <Skeleton className="w-14 h-14 rounded-xl flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-6 w-3/4 max-w-[250px]" />
                <Skeleton className="h-4 w-1/2 max-w-[150px]" />
                <div className="flex gap-4 mt-4">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-28" />
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-start md:items-end justify-center gap-3 border-t md:border-t-0 md:border-l border-border pt-4 md:pt-0 md:pl-6 min-w-[200px]">
            <Skeleton className="h-8 w-28 rounded-full" />
            <Skeleton className="h-5 w-36 rounded-md" />
          </div>
          <div className="flex flex-row md:flex-col items-center justify-end gap-2 border-t md:border-t-0 border-border pt-4 md:pt-0">
            <Skeleton className="h-10 w-full md:w-32 rounded-lg" />
            <Skeleton className="h-10 w-10 md:w-32 rounded-lg hidden md:block" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
