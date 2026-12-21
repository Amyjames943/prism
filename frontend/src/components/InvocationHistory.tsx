import Link from "next/link";
import type { InvocationHistoryItem } from "@/types";
import { shortHash } from "@/lib/format";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import RelativeTime from "@/components/RelativeTime";

interface Props {
  items: InvocationHistoryItem[];
  /** True when no indexer is configured, so the items come from recent RPC events. */
  derivedFromEvents: boolean;
  /** Set when the lookup failed; distinct from a successful, empty result. */
  error?: string | null;
}

export default function InvocationHistory({
  items,
  derivedFromEvents,
  error = null,
}: Props) {
  if (error) {
    return (
      <ErrorState>
        Couldn&apos;t load invocations from the RPC node. {error}
      </ErrorState>
    );
  }

  const notice = derivedFromEvents && (
    <p className="text-xs text-prism-muted mb-3">
      No indexer is configured, so these invocations are derived from the
      contract&apos;s recent events on the RPC node. A contract that emits no
      events won&apos;t appear here, and history only reaches back as far as the
      node&apos;s retention window.
    </p>
  );

  if (items.length === 0) {
    return (
      <>
        {notice}
        <EmptyState>
          No recent invocations found. This contract may not emit events
          (invocation history is derived from them), or its recent activity may
          be outside the RPC node&apos;s retention window.
        </EmptyState>
      </>
    );
  }

  return (
    <>
      {notice}
      <div className="space-y-2">
        {items.map((item) => (
          <div
            key={item.txHash}
            className="rounded-lg border border-prism-border bg-prism-surface p-3 text-sm"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`text-xs px-2 py-0.5 rounded font-mono shrink-0 ${
                    item.successful
                      ? "bg-prism-green/20 text-prism-green"
                      : "bg-prism-red/20 text-prism-red"
                  }`}
                >
                  {item.successful ? "ok" : "fail"}
                </span>
                <Link
                  href={`/tx/${item.txHash}`}
                  className="font-mono text-prism-accent truncate hover:underline"
                >
                  {item.functionName ?? "(unknown fn)"}
                </Link>
                <span className="text-prism-muted font-mono text-xs truncate hidden sm:inline">
                  {shortHash(item.txHash)}
                </span>
              </div>
              <span className="text-prism-muted text-xs shrink-0">
                <RelativeTime iso={item.timestamp} />
              </span>
            </div>
            {item.caller && (
              <p className="text-xs text-prism-muted mt-1">
                Caller{" "}
                <Link
                  href={`/account/${item.caller}`}
                  title={item.caller}
                  className="font-mono text-prism-accent hover:underline"
                >
                  {shortAddress(item.caller)}
                </Link>
              </p>
            )}
            {item.args && item.args.length > 0 && <ArgList args={item.args} />}
          </div>
        ))}
      </div>
    </>
  );
}

/** A Stellar address or hash, shortened for a row. The full value stays in the link's title. */
function shortAddress(value: string): string {
  return value.length > 12 ? `${value.slice(0, 6)}…${value.slice(-6)}` : value;
}

/** The argument list, collapsed to one truncated line until the row is expanded. */
function ArgList({ args }: { args: string[] }) {
  return (
    <details className="mt-1 text-xs">
      <summary className="cursor-pointer text-prism-muted">
        Args ({args.length}):{" "}
        <span className="font-mono">{args.join(", ")}</span>
      </summary>
      <ol className="mt-1 space-y-0.5 font-mono break-all">
        {args.map((arg, i) => (
          <li key={i}>{arg}</li>
        ))}
      </ol>
    </details>
  );
}
