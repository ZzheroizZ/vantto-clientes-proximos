// DADOS DE DEMONSTRAÇÃO — negócio, pessoas e números são fictícios.
// Os saldos são calculados pelas mesmas regras usadas nas telas, para ficarem coerentes.
import { addDays, applyRedemption, applyRedemptionStatus, applyVisit } from "@/lib/loyalty";
import type { Customer, Programs, Reward, VanttoData } from "./types";

const programs: Programs = {
  stamps: { enabled: true, goal: 8, minAmount: 1000, validityDays: 180 },
  points: { enabled: true, pointsPerReal: 1, minAmount: 500, validityDays: 365 },
  cashback: { enabled: true, percent: 3, maxPerVisit: 1000, minToUse: 500, validityDays: 90 },
  levels: {
    enabled: true,
    tiers: [
      { name: "Chegando", minPoints: 0, benefit: "Boas-vindas e acúmulo desde a primeira visita" },
      { name: "Da casa", minPoints: 300, benefit: "Novidades do cardápio em primeira mão" },
      { name: "Fiel", minPoints: 800, benefit: "Mimo no mês do aniversário" },
      { name: "VIP", minPoints: 1500, benefit: "Convite para degustações da casa" },
    ],
  },
};

const rewards: Reward[] = [
  {
    id: "r-cafe",
    name: "Café coado por conta da casa",
    description: "Um café coado de 200 ml.",
    currency: "carimbos",
    cost: 8,
    stock: null,
    status: "ativa",
    rules: "Um por cartão completo. Não vale para bebidas especiais.",
  },
  {
    id: "r-pao",
    name: "Porção de pão de queijo",
    description: "Seis unidades quentinhas.",
    currency: "pontos",
    cost: 120,
    stock: 40,
    status: "ativa",
    rules: "Consumo no local.",
  },
  {
    id: "r-bolo",
    name: "Fatia de bolo do dia",
    description: "Sabor conforme a vitrine.",
    currency: "pontos",
    cost: 200,
    stock: 25,
    status: "ativa",
    rules: "Sujeito à disponibilidade do dia.",
  },
  {
    id: "r-kit",
    name: "Kit presente Aurora",
    description: "Café moído, caneca e biscoitos.",
    currency: "pontos",
    cost: 600,
    stock: 4,
    status: "ativa",
    rules: "Retirar em até 30 dias após o resgate.",
  },
  {
    id: "r-brunch",
    name: "Brunch para duas pessoas",
    description: "Ideia em avaliação para o próximo semestre.",
    currency: "pontos",
    cost: 1500,
    stock: 10,
    status: "rascunho",
    rules: "Somente aos sábados, com reserva.",
  },
];

// [nome, cadastrado há N dias, visita a cada N dias, última visita há N dias, ticket em R$, nascimento, aceita mensagens]
const people: [string, number, number, number, number, string, boolean][] = [
  ["Ana Beatriz Moura", 210, 5, 0, 34, "1991-12-04", true],
  ["Bruno Carvalho", 190, 8, 2, 46, "1987-03-19", true],
  ["Camila Teixeira", 175, 6, 1, 28, "1996-07-22", true],
  ["Diego Sampaio", 200, 12, 58, 39, "1983-12-15", true],
  ["Eduarda Lins", 160, 4, 0, 22, "2000-01-30", false],
  ["Felipe Andrade", 150, 10, 6, 57, "1979-05-08", true],
  ["Gabriela Rocha", 140, 7, 3, 41, "1994-12-27", true],
  ["Henrique Bastos", 130, 15, 72, 33, "1989-09-11", true],
  ["Isabela Freitas", 120, 3, 1, 19, "1998-04-02", true],
  ["João Pedro Nogueira", 115, 9, 4, 62, "1985-11-25", false],
  ["Larissa Prado", 100, 6, 9, 37, "1992-12-09", true],
  ["Marcos Vinícius Leal", 95, 20, 51, 48, "1976-02-14", true],
  ["Natália Campos", 80, 5, 2, 31, "1999-08-17", true],
  ["Otávio Menezes", 62, 8, 5, 44, "1990-06-06", true],
  ["Priscila Amaral", 27, 7, 1, 36, "1995-10-21", true],
  ["Rafael Siqueira", 20, 6, 3, 52, "1988-12-30", true],
  ["Sofia Barreto", 11, 4, 0, 26, "2001-03-05", true],
  ["Thiago Ferraz", 3, 7, 3, 29, "1993-07-13", false],
];

export function createDemoData(today: string): VanttoData {
  const customers: Customer[] = people.map(
    ([name, createdDaysAgo, , , , birthDate, consent], index) => ({
      id: `c-${index + 1}`,
      code: `VT-${1001 + index}`,
      name,
      phone: `(11) 90000-${String(101 + index).padStart(4, "0")}`,
      email: `${name.split(" ")[0]?.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")}@exemplo.com`,
      birthDate,
      createdAt: `${addDays(today, -createdDaysAgo)}T09:00`,
      marketingConsent: consent,
      stamps: 0,
      points: 0,
      lifetimePoints: 0,
      cashback: 0,
    }),
  );

  let data: VanttoData = {
    customers,
    visits: [],
    rewards: rewards.map((reward) => ({ ...reward })),
    redemptions: [],
    cashbackUses: [],
    programs: structuredClone(programs),
    units: [
      {
        id: "u-centro",
        name: "Centro",
        address: "Rua das Acácias, 120 (fictício)",
        city: "São Paulo - SP",
        active: true,
      },
      {
        id: "u-jardim",
        name: "Jardim",
        address: "Av. das Palmeiras, 45 (fictício)",
        city: "São Paulo - SP",
        active: true,
      },
    ],
    members: [
      {
        id: "m-1",
        name: "Marina Duarte",
        email: "marina@exemplo.com",
        role: "proprietario",
        unitId: "todas",
        status: "ativo",
      },
      {
        id: "m-2",
        name: "Caio Ribeiro",
        email: "caio@exemplo.com",
        role: "gerente",
        unitId: "u-centro",
        status: "ativo",
      },
      {
        id: "m-3",
        name: "Júlia Nunes",
        email: "julia@exemplo.com",
        role: "atendente",
        unitId: "u-jardim",
        status: "ativo",
      },
    ],
    campaigns: [
      {
        id: "k-1",
        name: "Terça do pão de queijo",
        segment: "todos",
        channel: "whatsapp",
        message: "Terça é dia de pontos com pão de queijo quentinho. Te esperamos!",
        status: "ativa",
        createdAt: addDays(today, -20),
      },
      {
        id: "k-2",
        name: "Aniversariantes do mês",
        segment: "aniversariantes",
        channel: "email",
        message: "Feliz aniversário! Passe aqui para receber um carinho da casa.",
        status: "agendada",
        scheduledFor: addDays(today, 6),
        createdAt: addDays(today, -5),
      },
      {
        id: "k-3",
        name: "Saudade de você",
        segment: "em-risco",
        channel: "whatsapp",
        message: "Faz um tempo que você não aparece. Seu cartão continua aqui!",
        status: "rascunho",
        createdAt: addDays(today, -2),
      },
    ],
    settings: {
      businessName: "Café Aurora",
      businessSegment: "Cafeteria e padaria",
      phone: "(11) 90000-0000",
      city: "São Paulo - SP",
      ownerName: "Marina Duarte",
      ownerEmail: "marina@exemplo.com",
      confirmRedemption: true,
      maskPhones: false,
    },
  };

  // Gera as visitas em ordem cronológica.
  const schedule = people.flatMap(([, createdDaysAgo, every, lastAgo, ticket], index) => {
    const slots: { daysAgo: number; customer: number; amount: number; n: number }[] = [];
    for (let daysAgo = lastAgo, n = 0; daysAgo <= createdDaysAgo; n++) {
      const wobble = ((index * 7 + n * 13) % 11) - 5;
      slots.push({ daysAgo, customer: index, amount: (ticket + wobble) * 100, n });
      daysAgo += every + ((index + n) % 3) - 1;
    }
    return slots;
  });
  schedule.sort((a, b) => b.daysAgo - a.daysAgo || a.customer - b.customer);

  schedule.forEach((slot, order) => {
    const at = `${addDays(today, -slot.daysAgo)}T${String(8 + ((slot.customer + slot.n) % 10)).padStart(2, "0")}:${String((slot.customer * 17 + slot.n * 7) % 60).padStart(2, "0")}`;
    const customerId = `c-${slot.customer + 1}`;
    const result = applyVisit(data, {
      id: `v-${order + 1}`,
      customerId,
      unitId: (slot.customer + slot.n) % 3 === 0 ? "u-jardim" : "u-centro",
      at,
      amount: slot.amount,
      method: "manual",
    });
    if (!result) return;
    data = result.data;

    // Alguns resgates ao longo do histórico.
    const customer = data.customers[slot.customer];
    if (!customer) return;
    let rewardId: string | undefined;
    if (customer.stamps >= 8 && slot.customer % 4 !== 0 && slot.daysAgo > 1) rewardId = "r-cafe";
    else if (customer.points >= 450 && order % 5 === 0) rewardId = "r-bolo";
    else if (customer.points >= 300 && order % 9 === 0) rewardId = "r-pao";
    if (!rewardId) return;

    const id = `g-${order + 1}`;
    data = applyRedemption(data, { id, customerId, rewardId, at });
    if (slot.daysAgo > 2) data = applyRedemptionStatus(data, id, "entregue");
  });

  return data;
}

/** Conta sem registros, para visualizar os estados vazios. */
export function createEmptyData(today: string): VanttoData {
  const demo = createDemoData(today);
  return {
    ...demo,
    customers: [],
    visits: [],
    rewards: [],
    redemptions: [],
    cashbackUses: [],
    campaigns: [],
  };
}
