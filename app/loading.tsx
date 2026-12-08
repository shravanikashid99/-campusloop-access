import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <Card className="space-y-3">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-full max-w-lg" />
      </Card>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="space-y-3">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-6 w-24" />
        </Card>
        <Card className="space-y-3">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-6 w-24" />
        </Card>
      </div>
      <span className="sr-only">Loading Campus Loop...</span>
    </div>
  );
}
