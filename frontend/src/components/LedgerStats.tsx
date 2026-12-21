import Link from "next/link";
import type { LedgerRecord } from "@/types";
import { formatNumber } from "@/lib/format";
import RelativeTime from "@/components/RelativeTime";
import type { NetworkPulse } from "@/lib/horizon";

interface Props {
  ledger: LedgerRecord;
  /** Averages over the recent ledgers; null when Horizon could not supply them. */
  pulse?: NetworkPulse | null;
}

export default function LedgerStats({ ledger, pulse = null }: Props) {
  const stats = [
    {
      label: "Latest Ledger",
      value: (
        <Link
          href={`/ledger/${ledger.sequence}`}
          className="text-prism-accent hover:underline"
        >
          #{formatNumber(ledger.sequence)}
        </Link>
      ),
    },
    { label: "Closed", value: <RelativeTime iso={ledger.closedAt} /> },
    { label: "Transactions", value: formatNumber(ledger.transactionCount) },
    { label: "Base Fee", value: `${ledger.baseFee} stroops` },
    {
      label: "TPS",
      value: pulse ? pulse.transactionsPerSecond.toFixed(2) : "—",
    },
    {
      label: "Avg Close Time",
      value: pulse ? `${pulse.closeTimeSeconds.toFixed(2)} s` : "—",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {stats.map((s) => (
        <div
          key={s.label}
          className="rounded-xl border border-prism-border bg-prism-surface p-4"
        >
          <p className="text-prism-muted text-xs mb-1">{s.label}</p>
          <div className="text-lg font-semibold">{s.value}</div>
        </div>
      ))}
    </div>
  );
}
