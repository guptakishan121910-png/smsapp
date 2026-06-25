"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Link } from "lucide-react"

export default function SmsShortLinksPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Short Links</h1>
        <p className="text-muted-foreground text-sm mt-1">Create and manage short links for your SMS campaigns</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Coming Soon</CardTitle>
          <CardDescription>This feature is under development</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Link className="h-12 w-12 mb-4 opacity-50" />
            <p>The Short Links feature will be available here.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
