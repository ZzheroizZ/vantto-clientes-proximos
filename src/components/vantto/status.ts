import type { CampaignStatus, RedemptionStatus, RewardStatus } from "@/data/types";
import type { CustomerStatus } from "@/lib/loyalty";
import type { Tone } from "./ui";

export const statusTone: Record<CustomerStatus, Tone> = {
  novo: "accent",
  ativo: "success",
  "em risco": "warning",
};

export const redemptionTone: Record<RedemptionStatus, Tone> = {
  pendente: "warning",
  entregue: "success",
  cancelado: "neutral",
};

export const rewardTone: Record<RewardStatus, Tone> = {
  ativa: "success",
  pausada: "warning",
  rascunho: "neutral",
};

export const campaignTone: Record<CampaignStatus, Tone> = {
  ativa: "success",
  agendada: "accent",
  rascunho: "neutral",
};
