"use client";

import Button from "@/components/ui/button/Button";

interface LoadMoreProps {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  fetchNextPage: () => unknown;
}

/** "Carregar mais" for infinite lists; a failed page keeps the loaded rows and offers an inline retry. */
export function LoadMore({
  hasNextPage,
  isFetchingNextPage,
  isFetchNextPageError,
  fetchNextPage,
}: LoadMoreProps) {
  if (!hasNextPage) return null;
  return (
    <div className="space-y-2">
      {isFetchNextPageError && (
        <p
          role="alert"
          className="text-center text-theme-sm text-error-600 dark:text-error-400"
        >
          Não foi possível carregar mais.
        </p>
      )}
      <Button
        variant="outline"
        className="w-full"
        disabled={isFetchingNextPage}
        onClick={() => fetchNextPage()}
      >
        {isFetchingNextPage
          ? "Carregando…"
          : isFetchNextPageError
            ? "Tentar de novo"
            : "Carregar mais"}
      </Button>
    </div>
  );
}
