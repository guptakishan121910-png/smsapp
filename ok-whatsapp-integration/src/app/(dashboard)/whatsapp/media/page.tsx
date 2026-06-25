"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Image } from "lucide-react"

export default function WhatsappMediaPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">WhatsApp Media</h1>
        <p className="text-muted-foreground text-sm mt-1">Upload and manage WhatsApp media files</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Coming Soon</CardTitle>
          <CardDescription>This feature is under development</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Image className="h-12 w-12 mb-4 opacity-50" />
            <p>The WhatsApp Media feature will be available here.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
