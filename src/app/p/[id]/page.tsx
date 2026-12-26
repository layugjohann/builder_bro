import { Suspense } from "react";
import { ProjectMessage, ProjectScreen } from "@/components/project-screen";

export default function ProjectPage({ params, searchParams }: PageProps<"/p/[id]">) {
  return (
    <main>
      <Suspense fallback={<ProjectMessage>Loading…</ProjectMessage>}>
        {Promise.all([params, searchParams]).then(([{ id }, { side }]) => (
          <ProjectScreen id={id} side={side === "edit" || side === "plan" ? side : undefined} />
        ))}
      </Suspense>
    </main>
  );
}
