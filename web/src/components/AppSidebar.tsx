"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, MessageSquare, FileText, Users, Settings, Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarHeader,
    SidebarFooter,
} from "@/components/ui/sidebar";

const mainNav = [
    { title: "Proposições", url: "/proposicoes", icon: LayoutDashboard },
    { title: "Stakeholders", url: "/parlamentares", icon: Users },
    { title: "Consultar IA", url: "/consultar", icon: MessageSquare },
    { title: "LegisParser", url: "/proposicao", icon: FileText },
];

const secondaryNav = [
    { title: "Alertas", url: "/alertas", icon: Bell },
    { title: "Configurações", url: "/configuracoes", icon: Settings },
];

export function AppSidebar() {
    const pathname = usePathname();

    return (
        <Sidebar className="border-r border-border bg-sidebar">
            <SidebarHeader className="p-4 border-b border-border">
                <div className="flex items-center gap-3">
                    {/* FNP Logo */}
                    <img src="/fnp-logo.png" alt="FNP" className="h-8 w-auto" />
                    <div>
                        <h1 className="text-sm font-bold text-foreground tracking-tight">FNP-Intel</h1>
                        <p className="text-[10px] text-muted-foreground">Inteligência Legislativa</p>
                    </div>
                </div>
            </SidebarHeader>

            <SidebarContent className="px-2 py-4">
                <SidebarGroup>
                    <SidebarGroupLabel className="text-[10px] uppercase tracking-widest text-muted-foreground px-3 mb-1">
                        Principal
                    </SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu>
                            {mainNav.map((item) => {
                                const isActive = pathname === item.url || pathname?.startsWith(item.url + "/");
                                return (
                                    <SidebarMenuItem key={item.title}>
                                        <SidebarMenuButton asChild isActive={isActive}>
                                            <Link
                                                href={item.url}
                                                className={cn(
                                                    "flex items-center gap-3 px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors",
                                                    isActive && "bg-secondary text-foreground font-medium"
                                                )}
                                            >
                                                <item.icon className="w-4 h-4" />
                                                <span>{item.title}</span>
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                );
                            })}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>

                <SidebarGroup className="mt-6">
                    <SidebarGroupLabel className="text-[10px] uppercase tracking-widest text-muted-foreground px-3 mb-1">
                        Sistema
                    </SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu>
                            {secondaryNav.map((item) => (
                                <SidebarMenuItem key={item.title}>
                                    <SidebarMenuButton asChild>
                                        <Link
                                            href={item.url}
                                            className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
                                        >
                                            <item.icon className="w-4 h-4" />
                                            <span>{item.title}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>

            <SidebarFooter className="p-4 border-t border-border bg-sidebar-background/50">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-[10px] font-bold text-foreground border border-border">
                        MP
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-foreground truncate uppercase">Marcos Prefeito</p>
                        <p className="text-[10px] text-muted-foreground font-medium">Município de Exemplo</p>
                    </div>
                </div>
            </SidebarFooter>
        </Sidebar>
    );
}
