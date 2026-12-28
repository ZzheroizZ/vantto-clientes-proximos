import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { ComingSoon } from "@/components/vantto/coming-soon";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/recompensas")({
  validateSearch: z.object({ nova: z.boolean().optional().catch(undefined) }),
  head: () => pageHead("Recompensas", "Tela em construção no VANTTO."),
  component: Rewards,
});

function Rewards() {
  return <ComingSoon title="Recompensas" planned="catálogo, regras de resgate e status." />;
}
