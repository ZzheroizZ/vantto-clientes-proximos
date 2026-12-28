import { Link, useRouterState } from "@tanstack/react-router";
import {
  BarChart3,
  Gift,
  LayoutDashboard,
  Megaphone,
  Menu,
  QrCode,
  Settings,
  Stamp,
  UserRoundCog,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { useVantto } from "@/data/store";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { LogoMark } from "./logo";

const navigation = [
  { title: "Visão geral", to: "/", icon: LayoutDashboard },
  { title: "Clientes", to: "/clientes", icon: Users },
  { title: "Fidelidade", to: "/fidelidade", icon: Stamp },
  { title: "Recompensas", to: "/recompensas", icon: Gift },
  { title: "Campanhas", to: "/campanhas", icon: Megaphone },
  { title: "Relatórios", to: "/relatorios", icon: BarChart3 },
  { title: "Equipe", to: "/equipe", icon: UserRoundCog },
  { title: "Configurações", to: "/configuracoes", icon: Settings },
] as const;

function useIsActive() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return (to: string) => (to === "/" ? pathname === "/" : pathname.startsWith(to));
}

function AppSidebar() {
  const isActive = useIsActive();
  const { setOpenMobile } = useSidebar();
  const { data } = useVantto();
  const close = () => setOpenMobile(false);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="p-3 group-data-[collapsible=icon]:p-1.5">
        <Link to="/" onClick={close} className="flex items-center gap-2.5 rounded-md">
          <LogoMark />
          <span className="min-w-0 group-data-[collapsible=icon]:hidden">
            <span className="block font-display text-xl font-bold leading-none tracking-tight text-sidebar-accent-foreground">
              VANTTO
            </span>
            <span className="mt-1 block text-[11px] leading-tight text-sidebar-foreground/75">
              Clientes próximos.
              <br />
              Negócios mais fortes.
            </span>
          </span>
          <span className="sr-only">Ir para a visão geral</span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <nav aria-label="Navegação principal">
              <SidebarMenu className="gap-1">
                {navigation.map((item) => (
                  <SidebarMenuItem key={item.to}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive(item.to)}
                      tooltip={item.title}
                      className="h-10 data-[active=true]:bg-sidebar-accent data-[active=true]:[&>svg]:text-sidebar-primary"
                    >
                      <Link
                        to={item.to}
                        onClick={close}
                        aria-current={isActive(item.to) ? "page" : undefined}
                      >
                        <item.icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </nav>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-3 group-data-[collapsible=icon]:p-1.5">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sidebar-primary text-xs font-bold text-sidebar-primary-foreground group-data-[collapsible=icon]:size-8">
            {initials(data.settings.businessName)}
          </span>
          <span className="min-w-0 group-data-[collapsible=icon]:hidden">
            <span className="block truncate text-sm font-semibold">
              {data.settings.businessName}
            </span>
            <span className="block truncate text-xs text-sidebar-foreground/70">
              Negócio de demonstração
            </span>
          </span>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

function MobileBar() {
  const isActive = useIsActive();
  const { setOpenMobile } = useSidebar();
  const item = (active: boolean) =>
    cn(
      "flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium text-muted-foreground",
      active && "text-primary",
    );

  return (
    <nav
      aria-label="Atalhos"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <Link to="/" className={item(isActive("/"))}>
        <LayoutDashboard className="size-5" />
        Início
      </Link>
      <Link to="/clientes" className={item(isActive("/clientes"))}>
        <Users className="size-5" />
        Clientes
      </Link>
      <Link to="/registrar" className={item(isActive("/registrar"))}>
        <span className="-mt-6 grid size-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg">
          <QrCode className="size-5" />
        </span>
        Registrar
      </Link>
      <Link to="/recompensas" className={item(isActive("/recompensas"))}>
        <Gift className="size-5" />
        Prêmios
      </Link>
      <button type="button" className={item(false)} onClick={() => setOpenMobile(true)}>
        <Menu className="size-5" />
        Menu
      </button>
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Pular para o conteúdo
      </a>
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background/90 px-4 backdrop-blur-sm sm:px-6">
          <SidebarTrigger aria-label="Abrir ou recolher menu" className="hidden md:inline-flex" />
          <Link to="/" className="flex items-center gap-2 md:hidden">
            <LogoMark className="size-8" />
            <span className="font-display text-lg font-bold tracking-tight">VANTTO</span>
          </Link>
          <p className="ml-auto flex items-center gap-2 rounded-full bg-warning-soft px-3 py-1 text-xs font-semibold text-warning md:ml-0">
            <span className="size-1.5 rounded-full bg-warning" aria-hidden />
            Demonstração
            <span className="hidden font-normal lg:inline">
              · dados fictícios, nada é salvo: recarregar a página restaura tudo
            </span>
          </p>
          <Button asChild className="ml-auto hidden md:inline-flex">
            <Link to="/registrar">
              <QrCode />
              Registrar visita
            </Link>
          </Button>
        </header>
        <main
          id="conteudo"
          className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 sm:px-6 md:pb-12 lg:px-8"
        >
          {children}
        </main>
      </div>
      <MobileBar />
    </SidebarProvider>
  );
}
