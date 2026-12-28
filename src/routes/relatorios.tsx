import { createFileRoute } from "@tanstack/react-router";

import { ComingSoon } from "@/components/vantto/coming-soon";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/relatorios")({
  head: () => pageHead("Relatórios", "Tela em construção no VANTTO."),
  component: Reports,
});

function Reports() {
  return <ComingSoon title="Relatórios" planned="métricas de clientes, visitas, resgates e desempenho." />;
}
