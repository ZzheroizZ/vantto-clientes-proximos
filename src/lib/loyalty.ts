// Regras de fidelidade como funções puras. Quando houver backend, estas regras
// devem rodar no servidor; as telas não calculam saldo por conta própria.
import type {
  Customer,
  Programs,
  Redemption,
  RedemptionStatus,
  Reward,
  Segment,
  Tier,
  VanttoData,
  Visit,
  VisitMethod,
} from "@/data/types";

export function daysBetween(from: string, to: string): number {
  const a = Date.parse(`${from.slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${to.slice(0, 10)}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function computeAccrual(programs: Programs, amount: number) {
  const { stamps, points, cashback } = programs;
  const earnedCashback = cashback.enabled ? Math.round((amount * cashback.percent) / 100) : 0;
  return {
    stamps: stamps.enabled && amount >= stamps.minAmount ? 1 : 0,
    points:
      points.enabled && amount >= points.minAmount
        ? Math.floor((amount * points.pointsPerReal) / 100)
        : 0,
    // maxPerVisit = 0 significa sem teto
    cashback:
      cashback.maxPerVisit > 0 ? Math.min(earnedCashback, cashback.maxPerVisit) : earnedCashback,
  };
}

export function levelFor(tiers: Tier[], lifetimePoints: number): Tier | undefined {
  return [...tiers]
    .sort((a, b) => b.minPoints - a.minPoints)
    .find((tier) => lifetimePoints >= tier.minPoints);
}

export function nextTier(tiers: Tier[], lifetimePoints: number): Tier | undefined {
  return [...tiers]
    .sort((a, b) => a.minPoints - b.minPoints)
    .find((tier) => tier.minPoints > lifetimePoints);
}

export type RedeemCheck = { ok: true } | { ok: false; reason: string };

export function checkRedemption(customer: Customer, reward: Reward): RedeemCheck {
  if (reward.status !== "ativa") return { ok: false, reason: "Recompensa não está ativa." };
  if (reward.stock !== null && reward.stock <= 0) return { ok: false, reason: "Estoque esgotado." };
  const balance = reward.currency === "pontos" ? customer.points : customer.stamps;
  if (balance < reward.cost) {
    return { ok: false, reason: `Faltam ${reward.cost - balance} ${reward.currency}.` };
  }
  return { ok: true };
}

export type VisitInput = {
  id: string;
  customerId: string;
  unitId: string;
  at: string;
  amount: number;
  method: VisitMethod;
};

export type VisitSummary = {
  visit: Visit;
  cardCompleted: boolean;
  newLevel?: string;
};

export function applyVisit(
  data: VanttoData,
  input: VisitInput,
): { data: VanttoData; summary: VisitSummary } | null {
  const customer = data.customers.find((c) => c.id === input.customerId);
  if (!customer) return null;

  const accrual = computeAccrual(data.programs, input.amount);
  const updated: Customer = {
    ...customer,
    stamps: customer.stamps + accrual.stamps,
    points: customer.points + accrual.points,
    lifetimePoints: customer.lifetimePoints + accrual.points,
    cashback: customer.cashback + accrual.cashback,
  };
  const visit: Visit = {
    ...input,
    stampsEarned: accrual.stamps,
    pointsEarned: accrual.points,
    cashbackEarned: accrual.cashback,
  };

  const { goal } = data.programs.stamps;
  const before = data.programs.levels.enabled
    ? levelFor(data.programs.levels.tiers, customer.lifetimePoints)
    : undefined;
  const after = data.programs.levels.enabled
    ? levelFor(data.programs.levels.tiers, updated.lifetimePoints)
    : undefined;

  const summary: VisitSummary = {
    visit,
    cardCompleted: customer.stamps < goal && updated.stamps >= goal,
  };
  if (after && after.name !== before?.name) summary.newLevel = after.name;

  return {
    data: {
      ...data,
      customers: data.customers.map((c) => (c.id === updated.id ? updated : c)),
      visits: [...data.visits, visit],
    },
    summary,
  };
}

export function applyRedemption(
  data: VanttoData,
  input: { id: string; customerId: string; rewardId: string; at: string },
): VanttoData {
  const customer = data.customers.find((c) => c.id === input.customerId);
  const reward = data.rewards.find((r) => r.id === input.rewardId);
  if (!customer || !reward || !checkRedemption(customer, reward).ok) return data;

  const redemption: Redemption = {
    ...input,
    status: "pendente",
    currency: reward.currency,
    cost: reward.cost,
  };
  const updated: Customer =
    reward.currency === "pontos"
      ? { ...customer, points: customer.points - reward.cost }
      : { ...customer, stamps: customer.stamps - reward.cost };

  return {
    ...data,
    customers: data.customers.map((c) => (c.id === updated.id ? updated : c)),
    rewards: data.rewards.map((r) =>
      r.id === reward.id && r.stock !== null ? { ...r, stock: r.stock - 1 } : r,
    ),
    redemptions: [...data.redemptions, redemption],
  };
}

/** Só resgates pendentes mudam de status. Cancelar devolve saldo e estoque. */
export function applyRedemptionStatus(
  data: VanttoData,
  redemptionId: string,
  status: Exclude<RedemptionStatus, "pendente">,
): VanttoData {
  const redemption = data.redemptions.find((r) => r.id === redemptionId);
  if (!redemption || redemption.status !== "pendente") return data;

  const redemptions = data.redemptions.map((r) =>
    r.id === redemptionId ? { ...r, status } : r,
  );
  if (status === "entregue") return { ...data, redemptions };

  return {
    ...data,
    redemptions,
    customers: data.customers.map((c) => {
      if (c.id !== redemption.customerId) return c;
      return redemption.currency === "pontos"
        ? { ...c, points: c.points + redemption.cost }
        : { ...c, stamps: c.stamps + redemption.cost };
    }),
    rewards: data.rewards.map((r) =>
      r.id === redemption.rewardId && r.stock !== null ? { ...r, stock: r.stock + 1 } : r,
    ),
  };
}

export function applyCashbackUse(
  data: VanttoData,
  input: { id: string; customerId: string; at: string; amount: number },
): VanttoData {
  const customer = data.customers.find((c) => c.id === input.customerId);
  const { enabled, minToUse } = data.programs.cashback;
  if (!customer || !enabled) return data;
  if (input.amount <= 0 || input.amount > customer.cashback || customer.cashback < minToUse) {
    return data;
  }
  return {
    ...data,
    customers: data.customers.map((c) =>
      c.id === customer.id ? { ...c, cashback: c.cashback - input.amount } : c,
    ),
    cashbackUses: [...data.cashbackUses, input],
  };
}

export type CustomerStatus = "novo" | "ativo" | "em risco";

export const NEW_CUSTOMER_DAYS = 30;
export const AT_RISK_DAYS = 45;

export function lastVisitOf(visits: Visit[], customerId: string): Visit | undefined {
  let last: Visit | undefined;
  for (const visit of visits) {
    if (visit.customerId === customerId && (!last || visit.at > last.at)) last = visit;
  }
  return last;
}

export function customerStatus(customer: Customer, visits: Visit[], today: string): CustomerStatus {
  if (daysBetween(customer.createdAt, today) <= NEW_CUSTOMER_DAYS) return "novo";
  const last = lastVisitOf(visits, customer.id);
  if (!last || daysBetween(last.at, today) > AT_RISK_DAYS) return "em risco";
  return "ativo";
}

/** Público de campanha: só quem autorizou receber mensagens. */
export function audienceFor(segment: Segment, data: VanttoData, today: string): Customer[] {
  const topTier = [...data.programs.levels.tiers].sort((a, b) => b.minPoints - a.minPoints)[0];
  return data.customers.filter((customer) => {
    if (!customer.marketingConsent) return false;
    switch (segment) {
      case "todos":
        return true;
      case "novos":
        return customerStatus(customer, data.visits, today) === "novo";
      case "ativos":
        return customerStatus(customer, data.visits, today) === "ativo";
      case "em-risco":
        return customerStatus(customer, data.visits, today) === "em risco";
      case "vip":
        return !!topTier && customer.lifetimePoints >= topTier.minPoints;
      case "aniversariantes":
        return customer.birthDate?.slice(5, 7) === today.slice(5, 7);
    }
  });
}
