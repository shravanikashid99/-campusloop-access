"use client";

import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Inbox,
  MapPin,
  Plus,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import {
  ChronicBadge,
  SeverityBadge,
  StatusBadge,
  ZoneBadge,
} from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import type { AssetWithActiveIssue } from "@/lib/campusRepo";
import type { Asset, ZoneType } from "@/lib/types";

interface AssetsExplorerClientProps {
  items: AssetWithActiveIssue[];
}

type ZoneFilter = "all" | ZoneType | "open_only";

const FILTER_TABS: { id: ZoneFilter; label: string }[] = [
  { id: "all", label: "All spaces" },
  { id: "hostel", label: "Hostels" },
  { id: "lab", label: "Labs" },
  { id: "workshop", label: "Workshops" },
  { id: "open_only", label: "Open issues" },
];

export function AssetsExplorerClient({ items }: AssetsExplorerClientProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ZoneFilter>("all");

  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newLocation, setNewLocation] = useState("");
  const [newZone, setNewZone] = useState<ZoneType>("hostel");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  async function handleCreateAsset(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);

    try {
      const res = await fetch("/api/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          location: newLocation,
          zoneType: newZone,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        asset?: Asset;
      };

      if (!res.ok || !data.asset) {
        setCreateError(data.error ?? "Failed to add campus location.");
        return;
      }

      setAddOpen(false);
      setNewName("");
      setNewLocation("");
      showToast("Facility added! Now describe the problem.", "success");
      router.push(`/asset/${data.asset.id}`);
    } catch {
      setCreateError("Network error while adding campus facility.");
    } finally {
      setCreating(false);
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(({ asset, activeIssue }) => {
      if (filter === "open_only" && !activeIssue) return false;
      if (
        (filter === "hostel" || filter === "lab" || filter === "workshop") &&
        asset.zone_type !== filter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        asset.name.toLowerCase().includes(q) ||
        asset.location.toLowerCase().includes(q) ||
        (activeIssue?.title.toLowerCase().includes(q) ?? false)
      );
    });
  }, [items, query, filter]);

  return (
    <div className="space-y-4">
      {/* Search + Filter Controls for Students */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <label htmlFor="asset-search" className="sr-only">
            Search campus asset or location
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            id="asset-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find hostel, lab, or equipment..."
            className="min-h-[44px] w-full rounded-xl border-2 border-slate-900 bg-white pl-9 pr-3 text-sm font-medium text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-600"
          />
        </div>

        <div
          role="group"
          aria-label="Filter campus assets"
          className="flex flex-wrap items-center gap-1.5"
        >
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                aria-pressed={active}
                className={`min-h-[38px] rounded-xl border-2 border-slate-900 px-3 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 ${
                  active
                    ? "bg-violet-600 text-white shadow-[2px_2px_0px_0px_#0f172a]"
                    : "bg-white text-slate-800 hover:bg-lime-100"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
          <Button
            onClick={() => {
              setCreateError(null);
              setAddOpen(true);
            }}
            className="text-xs"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Post Problem Anywhere
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-6 w-6" aria-hidden="true" />}
          title="No matching campus assets"
          description="Try clearing your search or switching to All spaces."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map(({ asset, activeIssue }) => (
            <Link
              key={asset.id}
              href={`/asset/${asset.id}`}
              className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:ring-offset-2"
            >
              <Card
                highlighted={asset.chronic_flag}
                className="h-full transition-all group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:shadow-[6px_6px_0px_0px_#0f172a] motion-reduce:transition-none"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-violet-700">
                      {asset.name}
                    </h3>
                    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-slate-600">
                      <MapPin
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{asset.location}</span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ZoneBadge zone={asset.zone_type} />
                    {asset.chronic_flag && <ChronicBadge />}
                  </div>
                </div>

                <div className="mt-4 border-t-2 border-slate-100 pt-3">
                  {activeIssue ? (
                    <div className="space-y-2">
                      <p className="text-sm font-bold text-slate-900">
                        {activeIssue.title}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={activeIssue.status} />
                          <SeverityBadge severity={activeIssue.severity} />
                          <span className="font-semibold text-slate-700">
                            {activeIssue.report_count}{" "}
                            {activeIssue.report_count === 1
                              ? "person affected"
                              : "people affected"}
                          </span>
                        </div>
                        <span className="font-bold text-violet-700 group-hover:underline">
                          Join / view →
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-xs font-bold text-emerald-800">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Working — tap to post a problem
                      </span>
                      <ArrowRight
                        className="h-4 w-4 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-violet-700 motion-reduce:transition-none"
                        aria-hidden="true"
                      />
                    </div>
                  )}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Modal
        open={addOpen}
        onClose={() => {
          if (!creating) setAddOpen(false);
        }}
        title="Add a Campus Facility or Spot"
        description="Don't see your hostel, classroom, lab, or campus area listed? Add it here and report your issue right away."
      >
        <form onSubmit={handleCreateAsset} className="space-y-4">
          {createError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-900"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{createError}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="new-asset-name"
              className="block text-sm font-medium text-slate-800"
            >
              Facility or problem area <span className="text-rose-600">*</span>
            </label>
            <input
              id="new-asset-name"
              type="text"
              required
              minLength={3}
              maxLength={120}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., Library 2nd Floor Wi-Fi, Cafeteria Sink, Main Gate Light"
              className="mt-1 min-h-[44px] w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-asset-location"
              className="block text-sm font-medium text-slate-800"
            >
              Exact location <span className="text-rose-600">*</span>
            </label>
            <input
              id="new-asset-location"
              type="text"
              required
              minLength={3}
              maxLength={160}
              value={newLocation}
              onChange={(e) => setNewLocation(e.target.value)}
              placeholder="e.g., Central Library, East Wing near Reading Room"
              className="mt-1 min-h-[44px] w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-asset-zone"
              className="block text-sm font-medium text-slate-800"
            >
              Campus area type
            </label>
            <select
              id="new-asset-zone"
              value={newZone}
              onChange={(e) => setNewZone(e.target.value as ZoneType)}
              className="mt-1 min-h-[44px] w-full rounded-xl border-2 border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
            >
              <option value="hostel">Hostel / Residential / Common Area</option>
              <option value="lab">Lab / Classroom / Library</option>
              <option value="workshop">Workshop / Grounds / Utility</option>
            </select>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={creating}
              onClick={() => setAddOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={creating}>
              Add & Report Problem
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
