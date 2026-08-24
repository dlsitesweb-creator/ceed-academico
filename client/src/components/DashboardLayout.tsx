import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { useIsMobile } from "@/hooks/useMobile";
import { ArrowLeft, LogOut, PanelLeft, ShieldAlert } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { DashboardLayoutSkeleton } from "./DashboardLayoutSkeleton";
import NotificationCenter from "./NotificationCenter";

const BRAND = "/manus-storage/ceed-brasao-oficial_02a91b4d.png";
const SIDEBAR_WIDTH_KEY = "ceed-portal-sidebar-width";
const DEFAULT_WIDTH = 276;
const MIN_WIDTH = 210;
const MAX_WIDTH = 390;

export type PortalMenuItem = { icon: LucideIcon; label: string; path: string };

type DashboardLayoutProps = {
  children: React.ReactNode;
  menuItems: PortalMenuItem[];
  portalTitle: string;
  allowedRole: "admin" | "professor" | "aluno" | "secretaria";
};

const roleLabel: Record<DashboardLayoutProps["allowedRole"], string> = {
  admin: "Administração",
  professor: "Portal do professor",
  aluno: "Portal do aluno",
  secretaria: "Secretaria",
};

export default function DashboardLayout({ children, menuItems, portalTitle, allowedRole }: DashboardLayoutProps) {
  const [sidebarWidth, setSidebarWidth] = useState(() => Number(localStorage.getItem(SIDEBAR_WIDTH_KEY)) || DEFAULT_WIDTH);
  const { loading, user } = useAuth();

  useEffect(() => { localStorage.setItem(SIDEBAR_WIDTH_KEY, String(sidebarWidth)); }, [sidebarWidth]);

  if (loading) return <DashboardLayoutSkeleton />;

  if (!user) {
    return <div className="grid min-h-screen place-items-center bg-[#071d42] p-5"><div className="w-full max-w-md rounded-2xl border border-white/15 bg-white p-8 text-center shadow-2xl"><img src={BRAND} alt="Brasão oficial do CEED" className="mx-auto h-20 w-20 rounded-lg object-cover" /><p className="eyebrow mt-6">Portal acadêmico CEED</p><h1 className="mt-3 text-3xl text-[#0c285a]">Acesso protegido</h1><p className="mt-4 text-sm leading-6 text-[#607087]">Entre com seu usuário e senha criados pela administração para acessar seus dados acadêmicos.</p><Button onClick={() => window.location.assign("/login")} className="ceed-button mt-7 h-11 w-full bg-[#0c285a] font-bold text-white hover:bg-[#173d79]">Ir para o login</Button><a href="/" className="mt-5 inline-flex items-center text-sm font-semibold text-[#9a7227]"><ArrowLeft className="mr-2 h-4 w-4" />Voltar ao site</a></div></div>;
  }

  if (user.role !== allowedRole) {
    return <div className="grid min-h-screen place-items-center bg-[#f6f3eb] p-5"><div className="w-full max-w-md rounded-2xl border border-[#e2d9c4] bg-white p-8 text-center shadow-xl"><ShieldAlert className="mx-auto h-11 w-11 text-[#a77925]" strokeWidth={1.4} /><p className="eyebrow mt-6">Acesso negado</p><h1 className="mt-3 text-3xl text-[#0c285a]">Esta área não corresponde ao seu perfil.</h1><p className="mt-4 text-sm leading-6 text-[#607087]">Sua conta possui acesso ao {roleLabel[user.role]}. Nenhuma informação desta área foi carregada.</p><Button className="ceed-button mt-7 bg-[#0c285a] text-white hover:bg-[#173d79]" onClick={() => window.location.assign("/portal")}>Ir para meu portal</Button></div></div>;
  }

  return <SidebarProvider style={{ "--sidebar-width": `${sidebarWidth}px` } as CSSProperties}><DashboardLayoutContent menuItems={menuItems} portalTitle={portalTitle} setSidebarWidth={setSidebarWidth}>{children}</DashboardLayoutContent></SidebarProvider>;
}

function DashboardLayoutContent({ children, menuItems, portalTitle, setSidebarWidth }: Omit<DashboardLayoutProps, "allowedRole"> & { setSidebarWidth: (width: number) => void }) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const { state, toggleSidebar } = useSidebar();
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const isCollapsed = state === "collapsed";
  const isMobile = useIsMobile();
  const activeItem = menuItems.find(item => location === item.path) ?? menuItems[0];

  useEffect(() => {
    const move = (event: MouseEvent) => {
      if (!isResizing || isCollapsed) return;
      const left = sidebarRef.current?.getBoundingClientRect().left ?? 0;
      const next = event.clientX - left;
      if (next >= MIN_WIDTH && next <= MAX_WIDTH) setSidebarWidth(next);
    };
    const up = () => setIsResizing(false);
    if (isResizing) { document.addEventListener("mousemove", move); document.addEventListener("mouseup", up); document.body.style.cursor = "col-resize"; }
    return () => { document.removeEventListener("mousemove", move); document.removeEventListener("mouseup", up); document.body.style.cursor = ""; };
  }, [isCollapsed, isResizing, setSidebarWidth]);

  return <>
    <div className="relative" ref={sidebarRef}>
      <Sidebar collapsible="icon" className="border-r-0 bg-[#071d42] text-white">
        <SidebarHeader className="h-[76px] justify-center border-b border-white/10 px-3"><div className="flex items-center gap-3"><button onClick={toggleSidebar} aria-label="Alternar menu lateral" className="grid h-9 w-9 shrink-0 place-items-center rounded-md text-[#e7d394] transition hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#e4c277]"><PanelLeft className="h-4 w-4" /></button><div className="flex min-w-0 items-center gap-2.5 group-data-[collapsible=icon]:hidden"><img src={BRAND} alt="CEED" className="h-9 w-9 rounded-md object-cover" /><div className="min-w-0"><p className="truncate text-[.66rem] font-extrabold tracking-[.14em]">CEED</p><p className="truncate text-[.55rem] tracking-[.08em] text-[#e7d394]">{portalTitle.toUpperCase()}</p></div></div></div></SidebarHeader>
        <SidebarContent className="gap-0 px-2 py-4"><p className="px-3 pb-3 text-[.61rem] font-semibold uppercase tracking-[.15em] text-white/40 group-data-[collapsible=icon]:hidden">Navegação</p><SidebarMenu>{menuItems.map(item => { const active = activeItem?.path === item.path; return <SidebarMenuItem key={item.path}><SidebarMenuButton isActive={active} onClick={() => setLocation(item.path)} tooltip={item.label} className={`h-11 rounded-md px-3 text-white/72 transition hover:bg-white/10 hover:text-white data-[active=true]:bg-[#d4b264] data-[active=true]:text-[#071d42]`}><item.icon className="h-4 w-4" strokeWidth={1.7} /><span className="font-semibold">{item.label}</span></SidebarMenuButton></SidebarMenuItem>; })}</SidebarMenu></SidebarContent>
        <SidebarFooter className="border-t border-white/10 p-3"><DropdownMenu><DropdownMenuTrigger asChild><button className="flex w-full items-center gap-3 rounded-md p-1.5 text-left transition hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#e4c277]"><Avatar className="h-9 w-9 shrink-0 border border-white/25"><AvatarFallback className="bg-[#d4b264] text-xs font-bold text-[#071d42]">{user?.name?.charAt(0).toUpperCase() || "C"}</AvatarFallback></Avatar><div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden"><p className="truncate text-xs font-bold text-white">{user?.name || "Conta CEED"}</p><p className="mt-1 truncate text-[.62rem] text-[#d4b264]">{roleLabel[user?.role || "aluno"]}</p></div></button></DropdownMenuTrigger><DropdownMenuContent align="end" className="w-52"><DropdownMenuItem onClick={() => window.location.assign("/")}><ArrowLeft className="mr-2 h-4 w-4" />Site institucional</DropdownMenuItem><DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive"><LogOut className="mr-2 h-4 w-4" />Sair</DropdownMenuItem></DropdownMenuContent></DropdownMenu></SidebarFooter>
      </Sidebar>
      <div className={`absolute right-0 top-0 z-50 hidden h-full w-1 cursor-col-resize transition hover:bg-[#d4b264]/70 md:block ${isCollapsed ? "hidden" : ""}`} onMouseDown={() => setIsResizing(true)} />
    </div>
    <SidebarInset className="bg-[#f5f8fd]">
      <div className="sticky top-0 z-30 flex h-[76px] items-center gap-3 border-b border-[#dde6f2] bg-[#f8fbff]/94 px-5 backdrop-blur md:px-8"><SidebarTrigger className="h-9 w-9 rounded-md border border-[#dce5f0] bg-white text-[#0c3e9c]" /><div className="min-w-0 flex-1"><p className="eyebrow hidden sm:block">Portal acadêmico CEED</p><h1 className="truncate text-lg font-bold text-[#0c285a]">{isMobile ? activeItem?.label : portalTitle}</h1></div><NotificationCenter /></div><main className="flex-1 p-5 md:p-8">{children}</main></SidebarInset>
  </>;
}
