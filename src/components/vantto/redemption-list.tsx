import { Check, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useVantto } from "@/data/store";
import type { Redemption } from "@/data/types";
import { formatDate } from "@/lib/format";
import { redemptionTone } from "./status";
import { StatusBadge } from "./ui";

export function RedemptionList({
  redemptions,
  showCustomer = true,
}: {
  redemptions: Redemption[];
  showCustomer?: boolean;
}) {
  const { data, setRedemptionStatus } = useVantto();

  if (redemptions.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhum resgate por aqui ainda.</p>;
  }

  return (
    <ul className="max-h-96 divide-y overflow-y-auto" tabIndex={0} aria-label="Resgates">
      {[...redemptions]
        .sort(
          (a, b) =>
            Number(b.status === "pendente") - Number(a.status === "pendente") ||
            b.at.localeCompare(a.at),
        )
        .map((r) => {
          const reward = data.rewards.find((w) => w.id === r.rewardId);
          const customer = data.customers.find((c) => c.id === r.customerId);
          return (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div className="min-w-0 text-sm">
                <p className="font-medium">{reward?.name ?? "Recompensa removida"}</p>
                <p className="text-xs text-muted-foreground">
                  {showCustomer ? `${customer?.name} · ` : ""}
                  {formatDate(r.at)} · {r.cost} {r.currency}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <StatusBadge tone={redemptionTone[r.status]}>{r.status}</StatusBadge>
                {r.status === "pendente" ? (
                  <>
                    <Button
                      size="icon-sm"
                      variant="outline"
                      aria-label={`Marcar como entregue: ${reward?.name}`}
                      title="Marcar como entregue"
                      onClick={() => {
                        setRedemptionStatus(r.id, "entregue");
                        toast.success("Resgate entregue.");
                      }}
                    >
                      <Check />
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Cancelar resgate: ${reward?.name}`}
                      title="Cancelar e devolver saldo"
                      onClick={() => {
                        setRedemptionStatus(r.id, "cancelado");
                        toast.success("Resgate cancelado e saldo devolvido.");
                      }}
                    >
                      <X />
                    </Button>
                  </>
                ) : null}
              </div>
            </li>
          );
        })}
    </ul>
  );
}
