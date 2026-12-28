// Modelo de domínio do VANTTO. Valores monetários são sempre em centavos.
// Datas: "AAAA-MM-DD" ou "AAAA-MM-DDTHH:mm" (horário local do negócio).

export type Unit = {
  id: string;
  name: string;
  address: string;
  city: string;
  active: boolean;
};

export type Customer = {
  id: string;
  code: string;
  name: string;
  phone: string;
  email?: string;
  birthDate?: string;
  notes?: string;
  createdAt: string;
  marketingConsent: boolean;
  stamps: number;
  points: number;
  lifetimePoints: number;
  cashback: number;
};

export type VisitMethod = "manual" | "qr-demo";

export type Visit = {
  id: string;
  customerId: string;
  unitId: string;
  at: string;
  amount: number;
  stampsEarned: number;
  pointsEarned: number;
  cashbackEarned: number;
  method: VisitMethod;
};

export type RewardCurrency = "carimbos" | "pontos";
export type RewardStatus = "ativa" | "pausada" | "rascunho";

export type Reward = {
  id: string;
  name: string;
  description: string;
  currency: RewardCurrency;
  cost: number;
  /** null = sem limite de estoque */
  stock: number | null;
  status: RewardStatus;
  rules: string;
};

export type RedemptionStatus = "pendente" | "entregue" | "cancelado";

export type Redemption = {
  id: string;
  customerId: string;
  rewardId: string;
  at: string;
  status: RedemptionStatus;
  currency: RewardCurrency;
  cost: number;
};

export type CashbackUse = {
  id: string;
  customerId: string;
  at: string;
  amount: number;
};

export type Tier = {
  name: string;
  minPoints: number;
  benefit: string;
};

export type Programs = {
  stamps: { enabled: boolean; goal: number; minAmount: number; validityDays: number };
  points: { enabled: boolean; pointsPerReal: number; minAmount: number; validityDays: number };
  cashback: {
    enabled: boolean;
    percent: number;
    maxPerVisit: number;
    minToUse: number;
    validityDays: number;
  };
  levels: { enabled: boolean; tiers: Tier[] };
};

export type Segment = "todos" | "novos" | "ativos" | "em-risco" | "vip" | "aniversariantes";
export type CampaignChannel = "whatsapp" | "email" | "sms";
export type CampaignStatus = "rascunho" | "agendada" | "ativa";

export type Campaign = {
  id: string;
  name: string;
  segment: Segment;
  channel: CampaignChannel;
  message: string;
  status: CampaignStatus;
  scheduledFor?: string;
  createdAt: string;
};

export type Role = "proprietario" | "gerente" | "atendente";

export type Member = {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** "todas" = acesso a todas as unidades */
  unitId: string;
  status: "ativo" | "convite não enviado";
};

export type Settings = {
  businessName: string;
  businessSegment: string;
  phone: string;
  city: string;
  ownerName: string;
  ownerEmail: string;
  confirmRedemption: boolean;
  maskPhones: boolean;
};

export type VanttoData = {
  customers: Customer[];
  visits: Visit[];
  rewards: Reward[];
  redemptions: Redemption[];
  cashbackUses: CashbackUse[];
  programs: Programs;
  campaigns: Campaign[];
  units: Unit[];
  members: Member[];
  settings: Settings;
};
