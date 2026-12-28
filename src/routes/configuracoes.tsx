import { createFileRoute } from "@tanstack/react-router";

import { ComingSoon } from "@/components/vantto/coming-soon";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/configuracoes")({
  head: () => pageHead("Configurações", "Tela em construção no VANTTO."),
  component: SettingsPage,
});

function SettingsPage() {
  return <ComingSoon title="Configurações" planned="conta, negócio e preferências." />;
}
