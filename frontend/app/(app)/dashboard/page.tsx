"use client";

import { FolderKanbanIcon, ListTodoIcon, CircleDotIcon, CheckCircle2Icon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { listAllIssues } from "@/lib/api/issues";
import { listProjects } from "@/lib/api/projects";
import { useAuth } from "@/lib/auth/auth-provider";
import { cn } from "@/lib/utils";

type Metrics = {
  projects: number;
  issues: number;
  inProgress: number;
  done: number;
};

export default function DashboardPage() {
  const { user, token } = useAuth();
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      setLoading(true);
      try {
        const [projects, allIssues, inProgress, done] = await Promise.all([
          listProjects(token),
          listAllIssues({ token, page: 1, pageSize: 1 }),
          listAllIssues({ token, status: "IN_PROGRESS", page: 1, pageSize: 1 }),
          listAllIssues({ token, status: "DONE", page: 1, pageSize: 1 }),
        ]);
        if (cancelled) return;
        setMetrics({
          projects: projects.length,
          issues: allIssues.total,
          inProgress: inProgress.total,
          done: done.total,
        });
      } catch {
        if (!cancelled) {
          setMetrics({ projects: 0, issues: 0, inProgress: 0, done: 0 });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const cards = [
    {
      title: "Proyectos",
      value: metrics?.projects,
      icon: FolderKanbanIcon,
      href: "/dashboard/projects",
    },
    {
      title: "Issues",
      value: metrics?.issues,
      icon: ListTodoIcon,
      href: "/dashboard/issues",
    },
    {
      title: "En progreso",
      value: metrics?.inProgress,
      icon: CircleDotIcon,
      href: "/dashboard/issues?status=IN_PROGRESS",
    },
    {
      title: "Hechos",
      value: metrics?.done,
      icon: CheckCircle2Icon,
      href: "/dashboard/issues?status=DONE",
    },
  ];

  return (
    <div className="flex w-full flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Panel
        </h1>
        <p className="text-base text-muted-foreground">
          Sesión iniciada como{" "}
          <span className="font-medium text-foreground">
            {user?.displayName ?? user?.email}
          </span>
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Link key={card.title} href={card.href} className="group">
            <Card className="transition-colors group-hover:bg-muted/40">
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-0">
                <CardDescription>{card.title}</CardDescription>
                <card.icon className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-8 w-12" />
                ) : (
                  <CardTitle className="text-3xl font-semibold tabular-nums">
                    {card.value ?? 0}
                  </CardTitle>
                )}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
        Ya estás listo. Empezá a crear y seguir tu trabajo desde acá.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link
          href="/dashboard/projects"
          className={cn(buttonVariants({ variant: "default" }))}
        >
          Proyectos
        </Link>
        <Link
          href="/dashboard/issues"
          className={cn(buttonVariants({ variant: "secondary" }))}
        >
          Issues
        </Link>
        <Link href="/" className={cn(buttonVariants({ variant: "ghost" }))}>
          Inicio
        </Link>
      </div>
    </div>
  );
}
