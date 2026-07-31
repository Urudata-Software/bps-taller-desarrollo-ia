import { ProjectBoardView } from "@/components/issues/project-board-view";

export default async function ProjectBoardPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return <ProjectBoardView projectId={projectId} />;
}
