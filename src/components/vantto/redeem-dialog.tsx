import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useVantto } from "@/data/store";
import { checkRedemption } from "@/lib/loyalty";
import { Field } from "./ui";

/** Resgate a partir do cliente (escolhe o prêmio) ou do prêmio (escolhe o cliente). */
export function RedeemDialog({
  customerId,
  rewardId,
  onClose,
}: {
  customerId?: string | undefined;
  rewardId?: string | undefined;
  onClose: () => void;
}) {
  return (
    <Dialog open={!!(customerId || rewardId)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Resgatar recompensa</DialogTitle>
          <DialogDescription>
            O saldo é descontado e o resgate fica pendente até a entrega.
          </DialogDescription>
        </DialogHeader>
        <RedeemForm customerId={customerId} rewardId={rewardId} onDone={onClose} />
      </DialogContent>
    </Dialog>
  );
}

function RedeemForm(props: {
  customerId?: string | undefined;
  rewardId?: string | undefined;
  onDone: () => void;
}) {
  const { data, redeem } = useVantto();
  const [customerId, setCustomerId] = useState(props.customerId ?? "");
  const [rewardId, setRewardId] = useState(props.rewardId ?? "");
  const [confirming, setConfirming] = useState(false);

  const customer = data.customers.find((c) => c.id === customerId);
  const reward = data.rewards.find((r) => r.id === rewardId);
  const check = customer && reward ? checkRedemption(customer, reward) : undefined;

  function submit() {
    if (!customer || !reward || !check?.ok) return;
    if (data.settings.confirmRedemption && !confirming) return setConfirming(true);
    redeem(customer.id, reward.id);
    toast.success(`Resgate de "${reward.name}" registrado como pendente.`);
    props.onDone();
  }

  return (
    <div className="space-y-4">
      {props.customerId ? (
        <Field id="premio" label="Recompensa">
          <Select
            value={rewardId}
            onValueChange={(value) => {
              setRewardId(value);
              setConfirming(false);
            }}
          >
            <SelectTrigger id="premio">
              <SelectValue placeholder="Escolha a recompensa" />
            </SelectTrigger>
            <SelectContent>
              {data.rewards
                .filter((r) => r.status === "ativa")
                .map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name} · {r.cost} {r.currency}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </Field>
      ) : (
        <Field id="cliente-resgate" label="Cliente">
          <Select
            value={customerId}
            onValueChange={(value) => {
              setCustomerId(value);
              setConfirming(false);
            }}
          >
            <SelectTrigger id="cliente-resgate">
              <SelectValue placeholder="Escolha o cliente" />
            </SelectTrigger>
            <SelectContent>
              {[...data.customers]
                .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
                .map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name} · {reward?.currency === "carimbos" ? c.stamps : c.points}{" "}
                    {reward?.currency}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </Field>
      )}

      {customer && reward ? (
        <div className="rounded-xl bg-muted p-3 text-sm" role="status">
          {check?.ok ? (
            <p>
              <strong>{customer.name}</strong> tem{" "}
              {reward.currency === "pontos" ? customer.points : customer.stamps} {reward.currency} e
              vai usar {reward.cost}.
            </p>
          ) : (
            <p className="font-medium text-destructive">{check?.reason}</p>
          )}
          {reward.rules ? <p className="mt-1 text-muted-foreground">{reward.rules}</p> : null}
        </div>
      ) : null}

      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={props.onDone}>
          Cancelar
        </Button>
        <Button onClick={submit} disabled={!check?.ok}>
          {confirming ? "Confirmar resgate" : "Resgatar"}
        </Button>
      </div>
    </div>
  );
}
