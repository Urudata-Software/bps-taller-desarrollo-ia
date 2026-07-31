import { apiRequest } from "@/lib/api/client";
import type { SearchResult } from "@/lib/api/types";

export async function globalSearch({
  token,
  q,
}: {
  token: string;
  q: string;
}): Promise<SearchResult> {
  const params = new URLSearchParams();
  params.set("q", q);

  return apiRequest<SearchResult>(`/search?${params.toString()}`, {
    method: "GET",
    token,
  });
}
