"use client";

import { SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { globalSearch } from "@/lib/api/search";
import type { SearchResult } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-provider";

const DEBOUNCE_MS = 300;

export function GlobalSearch() {
  const router = useRouter();
  const { token } = useAuth();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<SearchResult | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const term = query.trim();
    if (!token || term.length < 2) {
      setResult(null);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    let cancelled = false;
    const timer = setTimeout(() => {
      void globalSearch({ token, q: term })
        .then((data) => {
          if (!cancelled) {
            setResult(data);
            setIsOpen(true);
          }
        })
        .catch(() => {
          if (!cancelled) setResult(null);
        })
        .finally(() => {
          if (!cancelled) setIsSearching(false);
        });
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [token, query]);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  function navigateTo(href: string) {
    setIsOpen(false);
    setQuery("");
    setResult(null);
    router.push(href);
  }

  if (!token) return null;

  const hasResults =
    result !== null && (result.projects.length > 0 || result.issues.length > 0);

  return (
    <div ref={containerRef} className="relative w-full max-w-xs" data-testid="global-search">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          role="combobox"
          aria-expanded={isOpen}
          aria-label="Búsqueda global"
          placeholder="Buscar proyectos e issues…"
          className="h-8 pl-8"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => {
            if (result) setIsOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") setIsOpen(false);
          }}
        />
        {isSearching ? (
          <Spinner className="absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        ) : null}
      </div>

      {isOpen && result !== null ? (
        <div
          role="listbox"
          aria-label="Resultados de búsqueda"
          className="absolute top-full right-0 left-0 z-50 mt-1 flex max-h-80 flex-col gap-1 overflow-y-auto rounded-lg border border-border bg-popover p-1 text-sm shadow-md"
        >
          {!hasResults ? (
            <p className="px-2 py-3 text-muted-foreground">
              Sin resultados para “{query.trim()}”.
            </p>
          ) : (
            <>
              {result.projects.length > 0 ? (
                <>
                  <p className="px-2 pt-1 text-xs font-medium text-muted-foreground">
                    Proyectos
                  </p>
                  {result.projects.map((project) => (
                    <button
                      key={project.id}
                      type="button"
                      role="option"
                      aria-selected={false}
                      className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-accent"
                      onClick={() => navigateTo(`/dashboard/projects/${project.id}`)}
                    >
                      <span className="font-mono text-xs text-muted-foreground">
                        {project.key}
                      </span>
                      <span className="truncate">{project.name}</span>
                    </button>
                  ))}
                </>
              ) : null}
              {result.issues.length > 0 ? (
                <>
                  <p className="px-2 pt-1 text-xs font-medium text-muted-foreground">
                    Issues
                  </p>
                  {result.issues.map((issue) => (
                    <button
                      key={issue.id}
                      type="button"
                      role="option"
                      aria-selected={false}
                      className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-accent"
                      onClick={() => navigateTo(`/dashboard/issues/${issue.id}`)}
                    >
                      <span className="truncate">{issue.title}</span>
                      {issue.project ? (
                        <span className="ml-auto shrink-0 font-mono text-xs text-muted-foreground">
                          {issue.project.key}
                        </span>
                      ) : null}
                    </button>
                  ))}
                </>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
