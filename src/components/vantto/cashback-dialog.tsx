import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useVantto } from "@/data/store";
import type { Customer } from "@/data/types";
import { formatMoney, parseMoney } from "@/lib/format";
import { Field, invalid } from "./ui";

export function CashbackDialog({
  open,
  onOpenChange,
  customer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: Customer;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Usar cashback</DialogTitle>
          <DialogDescription>
            Saldo disponível: {formatMoney(customer.cashback)}. Nenhum pagamento é processado.
          </DialogDescription>
        </DialogHeader>
        <CashbackForm customer={customer} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function CashbackForm({ customer, onDone }: { customer: Customer; onDone: () => void }) {
  const { spendCashback } = useVantto();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string>();

  function submit(event: FormEvent) {
    event.preventDefault();
    const amount = parseMoney(value);
    if (!amount) return setError("Informe um valor maior que zero.");
    if (amount > customer.cashback) return setError("Valor maior que o saldo.");
    spendCashback(customer.id, amount);
    toast.success(`${formatMoney(amount)} de cashback descontados.`);
    onDone();
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field id="valor-cashback" label="Valor a usar (R$)" error={error}>
        <Input
          id="valor-cashback"
          inputMode="decimal"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          {...invalid("valor-cashback", error)}
        />
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit">Descontar do saldo</Button>
      </div>
    </form>
  );
}
