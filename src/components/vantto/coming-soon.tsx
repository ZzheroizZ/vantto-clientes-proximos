import { Link } from "@tanstack/react-router";
import { Hammer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader } from "./ui";

export function ComingSoon({ title, planned }: { title: string; planned: string }) {
  return (
    <>
      <PageHeader title={title} description="Esta tela ainda não foi construída." />
      <EmptyState
        icon={Hammer}
        title="Em construção"
        description={`Planejado: ${planned}`}
        action={
          <Button asChild>
            <Link to="/">Voltar para a visão geral</Link>
          </Button>
        }
      />
    </>
  );
}
