// Ponto único de acesso aos dados. Hoje: memória do navegador (demonstração).
// Para integrar um backend, substitua a implementação mantendo esta interface.
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

import {
  applyCashbackUse,
  applyRedemption,
  applyRedemptionStatus,
  applyVisit,
  type VisitSummary,
} from "@/lib/loyalty";
import { createDemoData, createEmptyData } from "./demo";
import type {
  Campaign,
  CampaignStatus,
  Customer,
  Member,
  Programs,
  RedemptionStatus,
  Reward,
  Settings,
  Unit,
  VanttoData,
  VisitMethod,
} from "./types";

export type CustomerInput = Pick<
  Customer,
  "name" | "phone" | "email" | "birthDate" | "notes" | "marketingConsent"
>;

let sequence = 0;
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${++sequence}`;

function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((entry) => entry.id === item.id)
    ? list.map((entry) => (entry.id === item.id ? item : entry))
    : [...list, item];
}

function useStore(today: string) {
  const [data, setData] = useState<VanttoData>(() => createDemoData(today));

  const actions = useMemo(() => {
    const now = () => `${today}T${new Date().toTimeString().slice(0, 5)}`;
    return {
      saveCustomer(input: CustomerInput, id?: string): string {
        const targetId = id ?? newId("c");
        setData((prev) => {
          const existing = prev.customers.find((c) => c.id === targetId);
          const lastCode = prev.customers.reduce(
            (max, c) => Math.max(max, Number(c.code.slice(3))),
            1000,
          );
          const base = existing ?? {
            id: targetId,
            code: `VT-${lastCode + 1}`,
            createdAt: now(),
            stamps: 0,
            points: 0,
            lifetimePoints: 0,
            cashback: 0,
          };
          // Remove campos opcionais antigos para que possam ser apagados na edição.
          const { email, birthDate, notes, ...rest } = base as Customer;
          return { ...prev, customers: upsert(prev.customers, { ...rest, ...input }) };
        });
        return targetId;
      },
      registerVisit(input: {
        customerId: string;
        unitId: string;
        amount: number;
        method: VisitMethod;
      }): VisitSummary | null {
        const visit = { ...input, id: newId("v"), at: now() };
        const preview = applyVisit(data, visit);
        setData((prev) => applyVisit(prev, visit)?.data ?? prev);
        return preview?.summary ?? null;
      },
      redeem(customerId: string, rewardId: string) {
        const input = { id: newId("g"), customerId, rewardId, at: now() };
        setData((prev) => applyRedemption(prev, input));
      },
      setRedemptionStatus(id: string, status: Exclude<RedemptionStatus, "pendente">) {
        setData((prev) => applyRedemptionStatus(prev, id, status));
      },
      spendCashback(customerId: string, amount: number) {
        const input = { id: newId("u"), customerId, amount, at: now() };
        setData((prev) => applyCashbackUse(prev, input));
      },
      saveReward(reward: Omit<Reward, "id">, id?: string) {
        const item = { ...reward, id: id ?? newId("r") };
        setData((prev) => ({ ...prev, rewards: upsert(prev.rewards, item) }));
      },
      savePrograms<K extends keyof Programs>(key: K, value: Programs[K]) {
        setData((prev) => ({ ...prev, programs: { ...prev.programs, [key]: value } }));
      },
      saveCampaign(campaign: Omit<Campaign, "id" | "createdAt">, id?: string) {
        const targetId = id ?? newId("k");
        setData((prev) => {
          const createdAt = prev.campaigns.find((c) => c.id === targetId)?.createdAt ?? today;
          return {
            ...prev,
            campaigns: upsert(prev.campaigns, { ...campaign, id: targetId, createdAt }),
          };
        });
      },
      setCampaignStatus(id: string, status: CampaignStatus) {
        setData((prev) => ({
          ...prev,
          campaigns: prev.campaigns.map((c) => {
            if (c.id !== id) return c;
            const { scheduledFor, ...rest } = c;
            return { ...rest, status };
          }),
        }));
      },
      removeCampaign(id: string) {
        setData((prev) => ({ ...prev, campaigns: prev.campaigns.filter((c) => c.id !== id) }));
      },
      addMember(member: Omit<Member, "id" | "status">) {
        const item: Member = { ...member, id: newId("m"), status: "convite não enviado" };
        setData((prev) => ({ ...prev, members: [...prev.members, item] }));
      },
      removeMember(id: string) {
        setData((prev) => ({
          ...prev,
          members: prev.members.filter((m) => m.id !== id || m.role === "proprietario"),
        }));
      },
      saveUnit(unit: Omit<Unit, "id">, id?: string) {
        const item = { ...unit, id: id ?? newId("u") };
        setData((prev) => ({ ...prev, units: upsert(prev.units, item) }));
      },
      saveSettings(patch: Partial<Settings>) {
        setData((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
      },
      clearData() {
        setData(createEmptyData(today));
      },
      restoreDemo() {
        setData(createDemoData(today));
      },
    };
  }, [data, today]);

  return { data, today, ...actions };
}

const VanttoContext = createContext<ReturnType<typeof useStore> | null>(null);

export function VanttoProvider({ today, children }: { today: string; children: ReactNode }) {
  const store = useStore(today);
  return <VanttoContext.Provider value={store}>{children}</VanttoContext.Provider>;
}

export function useVantto() {
  const store = useContext(VanttoContext);
  if (!store) throw new Error("useVantto precisa estar dentro de VanttoProvider.");
  return store;
}
