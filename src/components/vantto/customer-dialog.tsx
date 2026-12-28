import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useVantto } from "@/data/store";
import type { Customer } from "@/data/types";
import { fieldErrors, focusFirstInvalid, type FieldErrors } from "@/lib/forms";
import { formatPhone } from "@/lib/format";
import { Field, invalid } from "./ui";

const schema = z.object({
  name: z.string().trim().min(3, "Informe o nome do cliente.").max(80, "Use até 80 caracteres."),
  phone: z
    .string()
    .refine((v) => /^\d{10,11}$/.test(v.replace(/\D/g, "")), "Informe DDD e número."),
  email: z.union([z.literal(""), z.email("E-mail inválido.")]),
  birthDate: z.string(),
  notes: z.string().max(300, "Use até 300 caracteres."),
  marketingConsent: z.boolean(),
});

export function CustomerDialog({
  open,
  onOpenChange,
  customer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer?: Customer;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{customer ? "Editar cliente" : "Novo cliente"}</DialogTitle>
          <DialogDescription>
            Demonstração: use dados fictícios. Nunca informe dados de cartão.
          </DialogDescription>
        </DialogHeader>
        <CustomerForm {...(customer ? { customer } : {})} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function CustomerForm({ customer, onDone }: { customer?: Customer; onDone: () => void }) {
  const { data, today, saveCustomer } = useVantto();
  const [values, setValues] = useState({
    name: customer?.name ?? "",
    phone: customer?.phone ?? "",
    email: customer?.email ?? "",
    birthDate: customer?.birthDate ?? "",
    notes: customer?.notes ?? "",
    marketingConsent: customer?.marketingConsent ?? false,
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const set = <K extends keyof typeof values>(key: K, value: (typeof values)[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const result = schema.safeParse(values);
    const next = result.success ? {} : fieldErrors(result.error);
    const digits = values.phone.replace(/\D/g, "");
    if (data.customers.some((c) => c.id !== customer?.id && c.phone.replace(/\D/g, "") === digits)) {
      next["phone"] ??= "Já existe um cliente com este telefone.";
    }
    if (values.birthDate > today) next["birthDate"] = "A data não pode estar no futuro.";
    setErrors(next);
    if (!result.success || Object.keys(next).length > 0) return focusFirstInvalid(form);

    const { email, birthDate, notes, phone, ...rest } = result.data;
    saveCustomer(
      {
        ...rest,
        phone: formatPhone(phone),
        ...(email ? { email } : {}),
        ...(birthDate ? { birthDate } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      },
      customer?.id,
    );
    toast.success(customer ? "Cadastro atualizado." : "Cliente cadastrado na demonstração.");
    onDone();
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
      <Field id="nome" label="Nome" error={errors["name"]} className="sm:col-span-2">
        <Input
          id="nome"
          value={values.name}
          onChange={(e) => set("name", e.target.value)}
          autoComplete="off"
          {...invalid("nome", errors["name"])}
        />
      </Field>
      <Field id="telefone" label="Celular com DDD" error={errors["phone"]}>
        <Input
          id="telefone"
          inputMode="tel"
          placeholder="(11) 90000-0000"
          value={values.phone}
          onChange={(e) => set("phone", e.target.value)}
          onBlur={() => set("phone", formatPhone(values.phone))}
          {...invalid("telefone", errors["phone"])}
        />
      </Field>
      <Field id="nascimento" label="Nascimento (opcional)" error={errors["birthDate"]}>
        <Input
          id="nascimento"
          type="date"
          max={today}
          value={values.birthDate}
          onChange={(e) => set("birthDate", e.target.value)}
          {...invalid("nascimento", errors["birthDate"])}
        />
      </Field>
      <Field id="email" label="E-mail (opcional)" error={errors["email"]} className="sm:col-span-2">
        <Input
          id="email"
          type="email"
          value={values.email}
          onChange={(e) => set("email", e.target.value)}
          {...invalid("email", errors["email"])}
        />
      </Field>
      <Field
        id="observacoes"
        label="Observações (opcional)"
        error={errors["notes"]}
        className="sm:col-span-2"
      >
        <Textarea
          id="observacoes"
          rows={2}
          value={values.notes}
          onChange={(e) => set("notes", e.target.value)}
          {...invalid("observacoes", errors["notes"])}
        />
      </Field>
      <div className="flex items-start gap-3 rounded-xl bg-muted p-3 sm:col-span-2">
        <Checkbox
          id="consentimento"
          checked={values.marketingConsent}
          onCheckedChange={(checked) => set("marketingConsent", checked === true)}
        />
        <Label htmlFor="consentimento" className="text-sm font-normal leading-snug">
          O cliente autorizou receber mensagens e ofertas do negócio.
        </Label>
      </div>
      <div className="flex justify-end gap-2 sm:col-span-2">
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit">{customer ? "Salvar alterações" : "Cadastrar cliente"}</Button>
      </div>
    </form>
  );
}
