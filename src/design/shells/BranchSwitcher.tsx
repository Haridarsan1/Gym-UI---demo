import { Building2 } from "lucide-react";
import { useBranch } from "@/design/shells/BranchContext";
import { cn } from "@/lib/format";

/** Lets staff with more than one branch pick which one to look at. One branch is shown as plain text. */
export function BranchSwitcher({ branches, className }: { branches: Array<{ id: string; name: string }>; className?: string }) {
  const { branchId, setBranchId } = useBranch();
  if (branches.length === 0) return null;
  if (branches.length === 1) {
    return (
      <span className={cn("inline-flex h-11 items-center gap-2 rounded-xl border border-w-border bg-w-surface px-3 text-sm font-semibold text-w-ink shadow-sm", className)}>
        <Building2 className="h-4 w-4 shrink-0 text-w-muted" aria-hidden="true" />
        <span className="truncate">{branches[0]!.name}</span>
      </span>
    );
  }
  return (
    <label className={cn("relative inline-flex h-11 items-center gap-2 rounded-xl border border-w-border bg-w-surface pl-3 pr-3 text-sm font-semibold text-w-ink shadow-sm", className)}>
      <Building2 className="h-4 w-4 shrink-0 text-w-muted" aria-hidden="true" />
      <span className="sr-only">Branch</span>
      <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="h-full min-w-0 cursor-pointer appearance-none truncate bg-transparent pr-5 font-semibold text-w-ink focus:outline-none">
        <option value="all" className="bg-w-surface text-w-ink">All branches</option>
        {branches.map((b) => (
          <option key={b.id} value={b.id} className="bg-w-surface text-w-ink">
            {b.name}
          </option>
        ))}
      </select>
    </label>
  );
}
