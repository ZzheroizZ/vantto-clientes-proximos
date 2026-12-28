import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Footprints, Gift, Pencil, QrCode, UserX, Wallet } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { CashbackDialog } from "@/components/vantto/cashback-dialog";
import { CustomerDialog } from "@/components/vantto/customer-dialog";
import { RedeemDialog } from "@/components/vantto/redeem-dialog";
import { RedemptionList } from "@/components/vantto/redemption-list";
import { statusTone } from "@/components/vantto/status";
import {
  CustomerAvatar,
  EmptyState,
  Panel,
  StampCard,
  StatusBadge,
} from "@/components/vantto/ui";
import { useVantto } from "@/data/store";
import { formatDate, formatDateTime, formatMoney, formatNumber, maskPhone } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { customerStatus, levelFor, nextTier } from "@/lib/loyalty";

export const Route = createFileRoute("/clientes/$clienteId")({
  head: () => pageHead("Perfil do cliente", "Saldos, histórico de visitas e resgates do cliente."),
  component: CustomerProfile,
});

function CustomerProfile() {
  const { clienteId } = Route.useParams();
  const { data, today } = useVantto();
  const [editing, setEditing] = useState(false);
  const [redeeming, setRedeeming] = useState(false);
  const [usingCashback, setUsingCashback] = useState(false);
  const customer = data.customers.find((c) => c.id === clienteId);

  if (!customer) {
    return (
      <EmptyState
        icon={UserX}
        title="Cliente não encontrado"
        description="Cadastros da demonstração somem quando a página é recarregada."
        action={
          <Button asChild>
            <Link to="/clientes">Voltar para clientes</Link>
          </Button>
        }
      />
    );
  }

  const { programs } = data;
  const status = customerStatus(customer, data.visits, today);
  const level = levelFor(programs.levels.tiers, customer.lifetimePoints);
  const next = nextTier(programs.levels.tiers, customer.lifetimePoints);
  const visits = data.visits
    .filter((v) => v.customerId === customer.id)
    .sort((a, b) => b.at.localeCompare(a.at));
  const redemptions = data.redemptions.filter((r) => r.customerId === customer.id);
  const spent = visits.reduce((sum, v) => sum + v.amount, 0);
  const canUseCashback =
    programs.cashback.enabled &&
    customer.cashback > 0 &&
    customer.cashback >= programs.cashback.minToUse;

  return (
    <>
      <Link
        to="/clientes"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Clientes
      </Link>

      <div className="mb-4 flex flex-col gap-4 rounded-2xl bg-brand p-5 text-brand-foreground sm:flex-row sm:items-center">
        <CustomerAvatar name={customer.name} className="size-14 text-lg" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold">{customer.name}</h1>
          <p className="text-sm opacity-85">
            {data.settings.maskPhones ? maskPhone(customer.phone) : customer.phone} ·{" "}
            {customer.code}
            {customer.email ? ` · ${customer.email}` : ""}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <StatusBadge tone={statusTone[status]}>{status}</StatusBadge>
            {programs.levels.enabled && level ? (
              <span className="rounded-full bg-highlight px-2.5 py-0.5 text-xs font-semibold text-highlight-foreground">
                Nível {level.name}
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link to="/registrar" search={{ cliente: customer.id }}>
              <QrCode /> Registrar visita
            </Link>
          </Button>
          <Button variant="secondary" onClick={() => setRedeeming(true)}>
            <Gift /> Resgatar
          </Button>
          <Button variant="secondary" onClick={() => setEditing(true)}>
            <Pencil /> Editar
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel
          title="Cartão de carimbos"
          description={
            !programs.stamps.enabled
              ? "Programa desativado"
              : customer.stamps >= programs.stamps.goal
                ? "Cartão completo: já dá para resgatar"
                : `Faltam ${programs.stamps.goal - customer.stamps} para completar`
          }
        >
          <StampCard stamps={customer.stamps} goal={programs.stamps.goal} />
          {customer.stamps > programs.stamps.goal ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Mais {customer.stamps - programs.stamps.goal} carimbo(s) guardado(s) para o próximo
              cartão.
            </p>
          ) : null}
        </Panel>

        <Panel title="Saldos">
          <dl className="grid grid-cols-2 gap-4">
            <div>
              <dt className="text-xs text-muted-foreground">Pontos</dt>
              <dd className="font-display text-2xl font-bold">{formatNumber(customer.points)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Cashback</dt>
              <dd className="font-display text-2xl font-bold">{formatMoney(customer.cashback)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Gasto registrado</dt>
              <dd className="font-semibold">{formatMoney(spent)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Cliente desde</dt>
              <dd className="font-semibold">{formatDate(customer.createdAt)}</dd>
            </div>
          </dl>
          {programs.levels.enabled && next ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Faltam {formatNumber(next.minPoints - customer.lifetimePoints)} pontos acumulados para
              o nível {next.name}.
            </p>
          ) : null}
          <Button
            variant="outline"
            className="mt-4 w-full"
            disabled={!canUseCashback}
            onClick={() => setUsingCashback(true)}
          >
            <Wallet /> Usar cashback
          </Button>
          {!canUseCashback && programs.cashback.enabled ? (
            <p className="mt-1 text-xs text-muted-foreground">
              Uso liberado a partir de {formatMoney(programs.cashback.minToUse)} de saldo.
            </p>
          ) : null}
        </Panel>

        <Panel title="Histórico de visitas" description={`${visits.length} visitas registradas`}>
          {visits.length === 0 ? (
            <EmptyState
              icon={Footprints}
              title="Sem visitas ainda"
              description="A primeira visita registrada aparece aqui."
            />
          ) : (
            <ul className="max-h-96 divide-y overflow-y-auto" tabIndex={0} aria-label="Visitas">
              {visits.map((v) => (
                <li key={v.id} className="flex justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0">
                    <span className="block font-medium">{formatDateTime(v.at)}</span>
                    <span className="block text-xs text-muted-foreground">
                      {data.units.find((u) => u.id === v.unitId)?.name} ·{" "}
                      {v.method === "qr-demo" ? "QR (demonstração)" : "Manual"}
                    </span>
                  </span>
                  <span className="shrink-0 text-right tabular-nums">
                    <span className="block">{formatMoney(v.amount)}</span>
                    <span className="block text-xs text-muted-foreground">
                      +{v.stampsEarned} selo · +{v.pointsEarned} pts
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-4">
          <Panel title="Resgates">
            <RedemptionList redemptions={redemptions} showCustomer={false} />
          </Panel>
          <Panel title="Sobre o cliente">
            <p className="text-sm">
              {customer.birthDate
                ? `Aniversário em ${formatDate(customer.birthDate).slice(0, 5)}. `
                : ""}
              {customer.marketingConsent
                ? "Autorizou receber mensagens."
                : "Não autorizou receber mensagens."}
            </p>
            {customer.notes ? (
              <p className="mt-2 text-sm text-muted-foreground">{customer.notes}</p>
            ) : null}
          </Panel>
        </div>
      </div>

      <CustomerDialog open={editing} onOpenChange={setEditing} customer={customer} />
      <RedeemDialog
        customerId={redeeming ? customer.id : undefined}
        onClose={() => setRedeeming(false)}
      />
      <CashbackDialog open={usingCashback} onOpenChange={setUsingCashback} customer={customer} />
    </>
  );
}
