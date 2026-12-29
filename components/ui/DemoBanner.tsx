import { REQUEST_ACCESS_ENABLED } from "@/lib/constants";

export function DemoBanner() {
  return (
    <div className="w-full border-b border-[#f59e0b]/20 bg-[#1c1407] px-4 py-2 text-center text-sm text-[#f59e0b]">
      {REQUEST_ACCESS_ENABLED
        ? "You are viewing a demo account."
        : "You are viewing a read-only demo account."}{" "}
      <a
        href="https://www.batch-apps.com"
        target="_blank"
        rel="noopener noreferrer"
        className="text-[#fbbf24] underline"
      >
        {REQUEST_ACCESS_ENABLED
          ? "Sign up at batch-apps.com"
          : "See more at batch-apps.com"}
      </a>
      {REQUEST_ACCESS_ENABLED && " to track your own watchlist."}
    </div>
  );
}
