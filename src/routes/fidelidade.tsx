import { createFileRoute } from "@tanstack/react-router";

import { ComingSoon } from "@/components/vantto/coming-soon";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/fidelidade")({
  head: () => pageHead("Fidelidade", "Tela em construção no VANTTO."),
  component: Fidelity,
});

function Fidelity() {
  return <ComingSoon title="Fidelidade" planned="configurar carimbos, pontos, cashback e níveis." />;
}
