import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { ComingSoon } from "@/components/vantto/coming-soon";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/campanhas")({
  validateSearch: z.object({ nova: z.boolean().optional().catch(undefined) }),
  head: () => pageHead("Campanhas", "Tela em construção no VANTTO."),
  component: Campaigns,
});

function Campaigns() {
  return <ComingSoon title="Campanhas" planned="criação, segmentação e estados de rascunho, agendada e ativa." />;
}
