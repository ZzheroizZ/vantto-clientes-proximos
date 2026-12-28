import { createFileRoute, Link } from "@tanstack/react-router";
import { Gift, Megaphone, QrCode, Repeat, UserPlus, Users, Footprints } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { CustomerDialog } from "@/components/vantto/customer-dialog";
import {
  BarChart,
  CustomerAvatar,
  EmptyState,
  PageHeader,
  Panel,
  StatCard,
} from "@/components/vantto/ui";
import { useVantto } from "@/data/store";
import { formatDateTime, formatNumber } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { addDays, daysBetween } from "@/lib/loyalty";
import { periodMetrics } from "@/lib/metrics";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead("Visão geral", "Indicadores, atividade recente e atalhos do seu programa de clientes."),
  component: Dashboard,
});

const shortcut =
  "flex items-center gap-3 rounded-xl border bg-card p-3 text-left text-sm font-semibold transition-colors hover:border-primary/50 hover:bg-coral-soft/40 cursor-pointer";

function Dashboard() {
  const { data, today } = useVantto();
  const [newCustomer, setNewCustomer] = useState(false);
  const metrics = periodMetrics(data, today, 30);
  const { goal } = data.programs.stamps;

  const days = Array.from({ length: 14 }, (_, index) => {
    const date = addDays(today, index - 13);
    return {
      label: date.slice(8, 10),
      title: `${date.slice(8, 10)}/${date.slice(5, 7)}`,
      value: data.visits.filter((v) => v.at.startsWith(date)).length,
    };
  });

  const activity = [
    ...data.visits.map((v) => ({
      id: v.id,
      at: v.at,
      customerId: v.customerId,
      text: `visitou ${data.units.find((u) => u.id === v.unitId)?.name ?? ""}`,
    })),
    ...data.redemptions
      .filter((r) => r.status !== "cancelado")
      .map((r) => ({
        id: r.id,
        at: r.at,
        customerId: r.customerId,
        text: `resgatou ${data.rewards.find((w) => w.id === r.rewardId)?.name ?? "uma recompensa"}`,
      })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 7);

  const nearGoal = data.customers
    .filter((c) => c.stamps >= goal - 2)
    .sort((a, b) => b.stamps - a.stamps)
    .slice(0, 5);

  return (
    <>
      <PageHeader
        title="Visão geral"
        description={`${data.settings.businessName} · últimos 30 dias, com dados de demonstração.`}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Link to="/registrar" className={shortcut}>
          <QrCode className="size-5 shrink-0 text-primary" /> Registrar visita
        </Link>
        <button type="button" className={shortcut} onClick={() => setNewCustomer(true)}>
          <UserPlus className="size-5 shrink-0 text-primary" /> Novo cliente
        </button>
        <Link to="/campanhas" search={{ nova: true }} className={shortcut}>
          <Megaphone className="size-5 shrink-0 text-primary" /> Nova campanha
        </Link>
        <Link to="/recompensas" search={{ nova: true }} className={shortcut}>
          <Gift className="size-5 shrink-0 text-primary" /> Nova recompensa
        </Link>
      </div>

      {data.customers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Seu programa começa com o primeiro cliente"
          description="Cadastre um cliente para acompanhar visitas, carimbos e recompensas."
          action={<Button onClick={() => setNewCustomer(true)}>Cadastrar cliente</Button>}
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              icon={Users}
              label="Clientes"
              value={formatNumber(data.customers.length)}
              hint={`${metrics.newCustomers} novos no período`}
            />
            <StatCard
              icon={Footprints}
              label="Visitas"
              value={formatNumber(metrics.visits)}
              hint={`${metrics.previousVisits} nos 30 dias anteriores`}
            />
            <StatCard
              icon={Repeat}
              label="Retorno"
              value={`${metrics.returnRate}%`}
              hint="Visitaram 2 vezes ou mais"
            />
            <StatCard
              icon={Gift}
              label="Resgates"
              value={formatNumber(metrics.redemptions)}
              hint={`${data.redemptions.filter((r) => r.status === "pendente").length} aguardando entrega`}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <Panel title="Visitas por dia" description="Últimos 14 dias">
              <BarChart data={days} label="Visitas por dia nos últimos 14 dias" />
            </Panel>
            <Panel title="Perto do prêmio" description={`Cartão de ${goal} carimbos`}>
              {nearGoal.length === 0 ? (
                <p className="text-sm text-muted-foreground">Ninguém perto de completar ainda.</p>
              ) : (
                <ul className="space-y-3">
                  {nearGoal.map((c) => (
                    <li key={c.id}>
                      <Link
                        to="/clientes/$clienteId"
                        params={{ clienteId: c.id }}
                        className="flex items-center gap-3 rounded-lg hover:bg-muted"
                      >
                        <CustomerAvatar name={c.name} />
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                          {c.name}
                        </span>
                        <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
                          {c.stamps >= goal ? "Completo" : `${c.stamps}/${goal}`}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <Panel title="Atividade recente">
            {activity.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma visita registrada ainda.</p>
            ) : (
              <ul className="divide-y">
                {activity.map((item) => {
                  const customer = data.customers.find((c) => c.id === item.customerId);
                  const ago = daysBetween(item.at, today);
                  return (
                    <li key={item.id} className="flex items-center gap-3 py-2.5">
                      <CustomerAvatar name={customer?.name ?? "?"} className="size-9 text-xs" />
                      <p className="min-w-0 flex-1 text-sm">
                        <strong>{customer?.name}</strong> {item.text}
                        <span className="block text-xs text-muted-foreground">
                          {ago === 0
                            ? `Hoje às ${item.at.slice(11, 16)}`
                            : formatDateTime(item.at)}
                        </span>
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>
      )}

      <CustomerDialog open={newCustomer} onOpenChange={setNewCustomer} />
    </>
  );
}
