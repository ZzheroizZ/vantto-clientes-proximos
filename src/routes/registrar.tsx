import { createFileRoute, Link } from "@tanstack/react-router";
import { Camera, CheckCircle2, ScanLine, Search, Users } from "lucide-react";
import { useState, type FormEvent } from "react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CustomerAvatar, EmptyState, Field, PageHeader, Panel, invalid } from "@/components/vantto/ui";
import { useVantto } from "@/data/store";
import type { VisitMethod } from "@/data/types";
import { formatMoney, parseMoney } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { computeAccrual, type VisitSummary } from "@/lib/loyalty";

export const Route = createFileRoute("/registrar")({
  validateSearch: z.object({ cliente: z.string().optional().catch(undefined) }),
  head: () =>
    pageHead("Registrar visita", "Identifique o cliente e registre carimbos, pontos e cashback."),
  component: RegisterVisit,
});

type Selection = { customerId: string; method: VisitMethod };

function RegisterVisit() {
  const { cliente } = Route.useSearch();
  const { data } = useVantto();
  const [selection, setSelection] = useState<Selection | null>(
    cliente ? { customerId: cliente, method: "manual" } : null,
  );
  const [result, setResult] = useState<VisitSummary | null>(null);
  const customer = data.customers.find((c) => c.id === selection?.customerId);

  const restart = () => {
    setSelection(null);
    setResult(null);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Registrar visita"
        description="Identifique o cliente e informe o valor da compra."
      />

      {data.customers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Cadastre um cliente primeiro"
          description="Sem clientes não há como registrar visitas."
          action={
            <Button asChild>
              <Link to="/clientes">Ir para clientes</Link>
            </Button>
          }
        />
      ) : result && customer ? (
        <Panel className="text-center">
          <div role="status">
            <CheckCircle2 className="mx-auto size-12 text-success" aria-hidden />
            <h2 className="mt-3 text-2xl font-bold">Visita registrada</h2>
            <p className="text-muted-foreground">{customer.name} · demonstração</p>
          </div>
          <dl className="mt-5 grid grid-cols-3 gap-2">
            {[
              ["Carimbos", `+${result.visit.stampsEarned}`],
              ["Pontos", `+${result.visit.pointsEarned}`],
              ["Cashback", `+${formatMoney(result.visit.cashbackEarned)}`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-muted p-3">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="font-display text-xl font-bold">{value}</dd>
              </div>
            ))}
          </dl>
          {result.cardCompleted ? (
            <p className="mt-4 rounded-xl bg-highlight p-3 font-semibold text-highlight-foreground">
              Cartão completo! Já dá para resgatar a recompensa.
            </p>
          ) : null}
          {result.newLevel ? (
            <p className="mt-3 rounded-xl bg-coral-soft p-3 font-semibold text-primary">
              Novo nível: {result.newLevel}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button onClick={restart}>Registrar outra</Button>
            <Button asChild variant="outline">
              <Link to="/clientes/$clienteId" params={{ clienteId: customer.id }}>
                Ver perfil
              </Link>
            </Button>
          </div>
        </Panel>
      ) : customer && selection ? (
        <PurchaseForm selection={selection} onBack={restart} onDone={setResult} />
      ) : (
        <Identify onSelect={setSelection} />
      )}
    </div>
  );
}

function Identify({ onSelect }: { onSelect: (selection: Selection) => void }) {
  const { data } = useVantto();
  const [query, setQuery] = useState("");
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string>();
  const term = query.trim().toLowerCase();
  const matches = data.customers
    .filter(
      (c) =>
        !term || `${c.name} ${c.code} ${c.phone} ${c.phone.replace(/\D/g, "")}`.toLowerCase().includes(term),
    )
    .slice(0, 6);

  function submitCode(event: FormEvent) {
    event.preventDefault();
    const found = data.customers.find((c) => c.code.toLowerCase() === code.trim().toLowerCase());
    if (!found) return setCodeError("Nenhum cliente com este código.");
    onSelect({ customerId: found.id, method: "manual" });
  }

  return (
    <Panel>
      <Tabs defaultValue="buscar">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="buscar">
            <Search className="mr-1.5 size-4" /> Buscar cliente
          </TabsTrigger>
          <TabsTrigger value="qr">
            <ScanLine className="mr-1.5 size-4" /> QR Code (demo)
          </TabsTrigger>
        </TabsList>

        <TabsContent value="buscar" className="mt-4">
          <Input
            aria-label="Buscar por nome, celular ou código"
            placeholder="Nome, celular ou código"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {matches.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Nenhum cliente encontrado.{" "}
              <Link to="/clientes" className="font-semibold text-primary underline">
                Cadastrar
              </Link>
            </p>
          ) : (
            <ul className="mt-2 divide-y">
              {matches.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-1 py-2.5 text-left hover:bg-muted"
                    onClick={() => onSelect({ customerId: c.id, method: "manual" })}
                  >
                    <CustomerAvatar name={c.name} />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{c.name}</span>
                      <span className="block text-xs text-muted-foreground">{c.code}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="qr" className="mt-4 space-y-4">
          <p className="rounded-xl bg-warning-soft p-3 text-sm font-medium text-warning">
            Demonstração: a câmera não é acessada e nenhum QR Code é lido de verdade.
          </p>
          <div className="relative mx-auto grid aspect-square w-full max-w-64 place-items-center overflow-hidden rounded-2xl bg-sidebar text-sidebar-foreground">
            <Camera className="size-10 opacity-60" aria-hidden />
            <span
              className="animate-scan absolute inset-x-8 h-0.5 rounded-full bg-highlight"
              aria-hidden
            />
          </div>
          <Button
            className="w-full"
            onClick={() => {
              const pick = data.customers[Math.floor(Math.random() * data.customers.length)];
              if (pick) onSelect({ customerId: pick.id, method: "qr-demo" });
            }}
          >
            Simular leitura de um cliente
          </Button>
          <form onSubmit={submitCode} noValidate className="border-t pt-4">
            <Field id="codigo" label="Ou digite o código do cliente" error={codeError}>
              <div className="flex gap-2">
                <Input
                  id="codigo"
                  placeholder="VT-1001"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  {...invalid("codigo", codeError)}
                />
                <Button type="submit" variant="outline">
                  Localizar
                </Button>
              </div>
            </Field>
          </form>
        </TabsContent>
      </Tabs>
    </Panel>
  );
}

function PurchaseForm({
  selection,
  onBack,
  onDone,
}: {
  selection: Selection;
  onBack: () => void;
  onDone: (summary: VisitSummary) => void;
}) {
  const { data, registerVisit } = useVantto();
  const units = data.units.filter((u) => u.active);
  const [unitId, setUnitId] = useState(units[0]?.id ?? "");
  const [value, setValue] = useState("");
  const [error, setError] = useState<string>();
  const customer = data.customers.find((c) => c.id === selection.customerId);
  const amount = parseMoney(value);
  const preview = amount ? computeAccrual(data.programs, amount) : undefined;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!amount) return setError("Informe o valor da compra, por exemplo 25,90.");
    if (amount > 10_000_000) return setError("Valor muito alto. Confira a digitação.");
    if (!unitId) return;
    const summary = registerVisit({ ...selection, unitId, amount });
    if (summary) onDone(summary);
  }

  if (!customer) return null;

  return (
    <Panel>
      <div className="mb-4 flex items-center gap-3">
        <CustomerAvatar name={customer.name} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{customer.name}</p>
          <p className="text-xs text-muted-foreground">
            {customer.stamps} carimbos · {customer.points} pontos ·{" "}
            {formatMoney(customer.cashback)}
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={onBack}>
          Trocar
        </Button>
      </div>
      {selection.method === "qr-demo" ? (
        <p className="mb-4 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">
          Cliente escolhido por leitura simulada.
        </p>
      ) : null}
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field id="valor" label="Valor da compra (R$)" error={error}>
          <Input
            id="valor"
            inputMode="decimal"
            placeholder="25,90"
            className="h-12 text-lg"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setError(undefined);
            }}
            {...invalid("valor", error)}
          />
        </Field>
        <Field id="unidade" label="Unidade">
          <Select value={unitId} onValueChange={setUnitId}>
            <SelectTrigger id="unidade">
              <SelectValue placeholder="Escolha a unidade" />
            </SelectTrigger>
            <SelectContent>
              {units.map((u) => (
                <SelectItem key={u.id} value={u.id}>
                  {u.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <p className="rounded-xl bg-muted p-3 text-sm" aria-live="polite">
          {preview
            ? `Vai somar ${preview.stamps} carimbo, ${preview.points} pontos e ${formatMoney(preview.cashback)} de cashback.`
            : "Digite o valor para ver o que o cliente vai ganhar."}
        </p>
        <Button type="submit" size="lg" className="w-full" disabled={!unitId}>
          Confirmar visita
        </Button>
      </form>
    </Panel>
  );
}
