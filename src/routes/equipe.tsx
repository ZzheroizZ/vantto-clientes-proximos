import { createFileRoute } from "@tanstack/react-router";

import { ComingSoon } from "@/components/vantto/coming-soon";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/equipe")({
  head: () => pageHead("Equipe", "Tela em construção no VANTTO."),
  component: Team,
});

function Team() {
  return <ComingSoon title="Equipe" planned="pessoas, unidades e permissões." />;
}
