import type { VanttoData } from "@/data/types";
import { addDays, daysBetween } from "./loyalty";

/** Indicadores dos últimos `days` dias, contando o dia de hoje. */
export function periodMetrics(data: VanttoData, today: string, days: number) {
  const inRange = (iso: string, offset = 0) => {
    const age = daysBetween(iso, today) - offset;
    return age >= 0 && age < days;
  };

  const visits = data.visits.filter((v) => inRange(v.at));
  const perCustomer = new Map<string, number>();
  for (const visit of visits) {
    perCustomer.set(visit.customerId, (perCustomer.get(visit.customerId) ?? 0) + 1);
  }
  const returning = [...perCustomer.values()].filter((n) => n >= 2).length;
  const revenue = visits.reduce((sum, v) => sum + v.amount, 0);
  const redemptions = data.redemptions.filter((r) => inRange(r.at) && r.status !== "cancelado");

  return {
    visits: visits.length,
    previousVisits: data.visits.filter((v) => inRange(v.at, days)).length,
    activeCustomers: perCustomer.size,
    newCustomers: data.customers.filter((c) => inRange(c.createdAt)).length,
    returnRate: perCustomer.size ? Math.round((returning / perCustomer.size) * 100) : 0,
    revenue,
    averageTicket: visits.length ? Math.round(revenue / visits.length) : 0,
    redemptions: redemptions.length,
    periodVisits: visits,
    periodRedemptions: redemptions,
    start: addDays(today, -(days - 1)),
  };
}
