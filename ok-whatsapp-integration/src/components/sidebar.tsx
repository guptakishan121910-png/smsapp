"use client"

import {
  LayoutDashboard,
  Send,
  MessageSquare,
  Phone,
  Users,
  Shield,
  BookOpen,
  BarChart3,
  CreditCard,
  Bell,
  Settings,
  ChevronLeft,
  ChevronRight,
  Bot,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { useLayoutStore } from "@/stores/layout-store"
import { Sheet, SheetContent } from "@/components/ui/sheet"

interface NavItem {
  title: string
  href: string
  icon: React.ElementType
  badge?: string
  children?: { title: string; href: string }[]
}

const navItems: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  {
    title: "SMS Campaigns",
    href: "/sms",
    icon: Send,
    children: [
      { title: "Send SMS", href: "/sms/send" },
      { title: "All Campaigns", href: "/sms/campaigns" },
      { title: "Two-Way SMS", href: "/sms/two-way" },
      { title: "Short Links", href: "/sms/short-links" },
    ],
  },
  {
    title: "WhatsApp",
    href: "/whatsapp",
    icon: MessageSquare,
    children: [
      { title: "Send Message", href: "/whatsapp/send" },
      { title: "Templates", href: "/whatsapp/templates" },
      { title: "Configuration", href: "/whatsapp/config" },
      { title: "Media", href: "/whatsapp/media" },
      { title: "Reports", href: "/whatsapp/reports" },
      { title: "Analytics", href: "/whatsapp/analytics" },
    ],
  },
  {
    title: "Voice SMS",
    href: "/voice",
    icon: Phone,
    children: [
      { title: "Upload Voice", href: "/voice/upload" },
      { title: "Send Voice", href: "/voice/send" },
      { title: "Reports", href: "/voice/reports" },
    ],
  },
  {
    title: "DLT & Sender ID",
    href: "/dlt",
    icon: Shield,
    children: [
      { title: "DLT Templates", href: "/dlt/templates" },
      { title: "Template Groups", href: "/dlt/groups" },
      { title: "Sender IDs", href: "/dlt/sender-ids" },
    ],
  },
  {
    title: "Contacts",
    href: "/contacts",
    icon: BookOpen,
    children: [
      { title: "Groups", href: "/contacts/groups" },
      { title: "Blacklist", href: "/contacts/blacklist" },
    ],
  },
  {
    title: "Reports",
    href: "/reports",
    icon: BarChart3,
    children: [
      { title: "Delivery Report", href: "/reports/delivery" },
      { title: "Detailed Report", href: "/reports/detailed" },
      { title: "Consumption", href: "/reports/consumption" },
      { title: "Scheduled", href: "/reports/scheduled" },
    ],
  },
  { title: "Users", href: "/users", icon: Users },
  {
    title: "Billing",
    href: "/billing",
    icon: CreditCard,
    children: [
      { title: "Credit Requests", href: "/billing/credit-requests" },
    ],
  },
  {
    title: "Administration",
    href: "/admin",
    icon: Shield,
    children: [
      { title: "Primary Routes", href: "/admin/routes/primary" },
      { title: "Secondary Routes", href: "/admin/routes/secondary" },
      { title: "DLR Codes", href: "/admin/routes/dlr" },
      { title: "Roles", href: "/admin/roles" },
      { title: "App Settings", href: "/admin/settings" },
      { title: "Login Logs", href: "/admin/login-logs" },
      { title: "WhatsApp Charges", href: "/admin/whatsapp-charges" },
    ],
  },
  { title: "Notifications", href: "/notifications", icon: Bell, badge: "3" },
  { title: "Settings", href: "/settings", icon: Settings },
]

function NavItemComponent({
  item,
  collapsed,
  pathname,
}: {
  item: NavItem
  collapsed: boolean
  pathname: string
}) {
  const isActive = pathname === item.href || pathname.startsWith(item.href + "/")

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger>
          <Link
            href={item.children?.[0]?.href || item.href}
            className={cn(
              "flex items-center justify-center h-10 w-10 rounded-lg transition-all duration-200",
              isActive
                ? "bg-primary/15 text-primary shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
            )}
          >
            <item.icon className="h-5 w-5 shrink-0" />
          </Link>
        </TooltipTrigger>
        <TooltipContent side="right" className="font-medium">
          {item.title}
        </TooltipContent>
      </Tooltip>
    )
  }

  return (
    <div>
      <Link
        href={item.children?.[0]?.href || item.href}
        className={cn(
          "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 group",
          isActive
            ? "bg-gradient-to-r from-primary/15 to-primary/5 text-primary shadow-sm border-l-2 border-primary"
            : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
        )}
      >
        <item.icon className="h-5 w-5 shrink-0" />
        <span className="truncate flex-1">{item.title}</span>
        {item.badge && (
          <span className="flex-shrink-0 h-5 min-w-5 rounded-full bg-primary/20 text-primary text-xs font-semibold flex items-center justify-center px-1.5">
            {item.badge}
          </span>
        )}
      </Link>
      {item.children && isActive && (
        <div className="ml-6 mt-1 space-y-0.5 border-l border-border/50 pl-3">
          {item.children.map((child) => {
            const isChildActive = pathname === child.href
            return (
              <Link
                key={child.href}
                href={child.href}
                className={cn(
                  "block px-3 py-1.5 rounded-md text-xs transition-all",
                  isChildActive
                    ? "text-primary font-medium bg-primary/10"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {child.title}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function Sidebar() {
  const pathname = usePathname()
  const { sidebarCollapsed, toggleSidebar, mobileSidebarOpen, setMobileSidebarOpen } = useLayoutStore()

  const sidebarContent = (
    <div
      className={cn(
        "flex flex-col h-full transition-all duration-300",
        sidebarCollapsed ? "w-[72px]" : "w-64"
      )}
    >
      <div className="flex items-center justify-between h-14 px-4 border-b border-border/50">
        {!sidebarCollapsed && (
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg gradient-primary flex items-center justify-center">
              <Bot className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold text-sm tracking-tight">OK WhatsApp</span>
          </Link>
        )}
        {sidebarCollapsed && (
          <Link href="/dashboard" className="flex items-center justify-center w-full">
            <div className="h-8 w-8 rounded-lg gradient-primary flex items-center justify-center">
              <Bot className="h-4 w-4 text-white" />
            </div>
          </Link>
        )}
      </div>

      <ScrollArea className="flex-1 px-2 py-3">
        <TooltipProvider delay={0}>
          <nav className={cn("space-y-1", sidebarCollapsed && "flex flex-col items-center")}>
            {navItems.map((item) => (
              <NavItemComponent
                key={item.href}
                item={item}
                collapsed={sidebarCollapsed}
                pathname={pathname}
              />
            ))}
          </nav>
        </TooltipProvider>
      </ScrollArea>

      <div className="border-t border-border/50 p-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleSidebar}
          className={cn(
            "w-full text-muted-foreground hover:text-foreground",
            sidebarCollapsed && "justify-center"
          )}
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <>
              <ChevronLeft className="h-4 w-4 mr-2" />
              Collapse
            </>
          )}
        </Button>
      </div>
    </div>
  )

  return (
    <>
      {/* Mobile sidebar */}
      <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
        <SheetContent side="left" className="p-0 w-64">
          {sidebarContent}
        </SheetContent>
      </Sheet>

      {/* Desktop sidebar */}
      <aside
        className={cn(
          "hidden lg:flex h-screen border-r border-border/50 bg-sidebar backdrop-blur-xl sticky top-0",
          sidebarCollapsed ? "w-[72px]" : "w-64"
        )}
      >
        {sidebarContent}
      </aside>
    </>
  )
}
