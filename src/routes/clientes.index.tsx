import { createFileRoute, Link } from "@tanstack/react-router";
import { Download, Search, SearchX, UserPlus, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CustomerDialog } from "@/components/vantto/customer-dialog";
import { statusTone } from "@/components/vantto/status";
import { CustomerAvatar, EmptyState, PageHeader, StatusBadge } from "@/components/vantto/ui";
import { useVantto } from "@/data/store";
import { downloadCsv, formatDate, formatMoney, maskPhone } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { customerStatus, lastVisitOf, levelFor } from "@/lib/loyalty";

export const Route = createFileRoute("/clientes/")({
  validateSearch: z.object({
    q: z.string().optional().catch(undefined),
    situacao: z.string().optional().catch(undefined),
    nivel: z.string().optional().catch(undefined),
  }),
  head: () => pageHead("Clientes", "Cadastro, busca, filtros e histórico dos seus clientes."),
  component: Customers,
});

const normalize = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

function Customers() {
  const { data, today } = useVantto();
  const { q = "", situacao = "todas", nivel = "todos" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [creating, setCreating] = useState(false);

  const setFilter = (patch: { q?: string; situacao?: string; nivel?: string }) =>
    navigate({
      search: (prev) => {
        const next = { ...prev, ...patch };
        return {
          q: next.q || undefined,
          situacao: next.situacao === "todas" ? undefined : next.situacao,
          nivel: next.nivel === "todos" ? undefined : next.nivel,
        };
      },
      replace: true,
    });

  const rows = data.customers
    .map((customer) => ({
      customer,
      status: customerStatus(customer, data.visits, today),
      level: levelFor(data.programs.levels.tiers, customer.lifetimePoints)?.name ?? "—",
      last: lastVisitOf(data.visits, customer.id),
    }))
    .filter(({ customer, status, level }) => {
      const term = normalize(q.trim());
      const digits = term.replace(/\D/g, "");
      const matches =
        !term ||
        normalize(`${customer.name} ${customer.code} ${customer.email ?? ""}`).includes(term) ||
        (digits.length >= 3 && customer.phone.replace(/\D/g, "").includes(digits));
      return (
        matches &&
        (situacao === "todas" || status === situacao) &&
        (nivel === "todos" || level === nivel)
      );
    })
    .sort((a, b) => a.customer.name.localeCompare(b.customer.name, "pt-BR"));

  const phone = (value: string) => (data.settings.maskPhones ? maskPhone(value) : value);

  function exportCsv() {
    downloadCsv("vantto-clientes-demonstracao.csv", [
      [
        "Código",
        "Nome",
        "Celular",
        "E-mail",
        "Situação",
        "Nível",
        "Carimbos",
        "Pontos",
        "Cashback",
        "Última visita",
        "Aceita mensagens",
      ],
      ...rows.map(({ customer: c, status, level, last }) => [
        c.code,
        c.name,
        phone(c.phone),
        c.email ?? "",
        status,
        level,
        c.stamps,
        c.points,
        formatMoney(c.cashback),
        last ? formatDate(last.at) : "",
        c.marketingConsent ? "Sim" : "Não",
      ]),
    ]);
    toast.success(`${rows.length} clientes exportados (dados de demonstração).`);
  }

  return (
    <>
      <PageHeader
        title="Clientes"
        description="Encontre pessoas, veja saldos e acompanhe quem está se afastando."
        actions={
          <>
            <Button variant="outline" onClick={exportCsv} disabled={rows.length === 0}>
              <Download /> Exportar CSV
            </Button>
            <Button onClick={() => setCreating(true)}>
              <UserPlus /> Novo cliente
            </Button>
          </>
        }
      />

      {data.customers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Nenhum cliente cadastrado"
          description="Faça o primeiro cadastro manual para começar."
          action={<Button onClick={() => setCreating(true)}>Cadastrar cliente</Button>}
        />
      ) : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_11rem_11rem]">
            <div className="relative col-span-2 sm:col-span-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Buscar cliente"
                placeholder="Nome, celular, código ou e-mail"
                className="bg-card pl-9"
                value={q}
                onChange={(e) => setFilter({ q: e.target.value })}
              />
            </div>
            <Select value={situacao} onValueChange={(value) => setFilter({ situacao: value })}>
              <SelectTrigger aria-label="Filtrar por situação" className="bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Toda situação</SelectItem>
                <SelectItem value="novo">Novos</SelectItem>
                <SelectItem value="ativo">Ativos</SelectItem>
                <SelectItem value="em risco">Em risco</SelectItem>
              </SelectContent>
            </Select>
            <Select value={nivel} onValueChange={(value) => setFilter({ nivel: value })}>
              <SelectTrigger aria-label="Filtrar por nível" className="bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os níveis</SelectItem>
                {data.programs.levels.tiers.map((tier) => (
                  <SelectItem key={tier.name} value={tier.name}>
                    {tier.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <p className="mb-2 text-sm text-muted-foreground" role="status">
            {rows.length} de {data.customers.length} clientes
          </p>

          {rows.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="Ninguém encontrado"
              description="Ajuste a busca ou remova os filtros."
              action={
                <Button
                  variant="outline"
                  onClick={() => setFilter({ q: "", situacao: "todas", nivel: "todos" })}
                >
                  Limpar filtros
                </Button>
              }
            />
          ) : (
            <div className="overflow-hidden rounded-2xl border bg-card">
              <div className="hidden grid-cols-[minmax(0,2.4fr)_repeat(4,minmax(0,1fr))] gap-3 border-b bg-muted/60 px-4 py-2 text-xs font-semibold text-muted-foreground md:grid">
                <span>Cliente</span>
                <span>Situação</span>
                <span>Nível</span>
                <span>Saldo</span>
                <span>Última visita</span>
              </div>
              <ul className="divide-y">
                {rows.map(({ customer: c, status, level, last }) => (
                  <li key={c.id}>
                    <Link
                      to="/clientes/$clienteId"
                      params={{ clienteId: c.id }}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/60 md:grid-cols-[minmax(0,2.4fr)_repeat(4,minmax(0,1fr))]"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <CustomerAvatar name={c.name} />
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">{c.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {phone(c.phone)} · {c.code}
                          </span>
                        </span>
                      </span>
                      <span>
                        <StatusBadge tone={statusTone[status]}>{status}</StatusBadge>
                      </span>
                      <span className="hidden text-sm md:block">{level}</span>
                      <span className="hidden text-sm tabular-nums md:block">
                        {c.points} pts
                        <span className="block text-xs text-muted-foreground">
                          {c.stamps} carimbos
                        </span>
                      </span>
                      <span className="hidden text-sm md:block">
                        {last ? formatDate(last.at) : "Sem visitas"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      <CustomerDialog open={creating} onOpenChange={setCreating} />
    </>
  );
}
