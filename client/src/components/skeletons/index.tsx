import { cn } from "@/lib/utils";

// Base Skeleton with Destiny 2 themed animation
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-md bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800 bg-[length:200%_100%]",
        className
      )}
      style={{
        animation: "shimmer 2s ease-in-out infinite",
      }}
      {...props}
    />
  );
}

// Card Skeleton for dashboard stat cards
export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-lg border border-cyan-900/30 bg-slate-900/80 p-6", className)}>
      <div className="flex items-center justify-between mb-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-8 rounded-full" />
      </div>
      <Skeleton className="h-10 w-32 mb-2" />
      <Skeleton className="h-3 w-20" />
    </div>
  );
}

// Stat Card Skeleton with icon placeholder
export function StatCardSkeleton() {
  return (
    <div className="rounded-lg border border-cyan-900/30 bg-slate-900/80 p-6">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <Skeleton className="h-4 w-20 mb-3" />
          <Skeleton className="h-8 w-24 mb-2" />
          <Skeleton className="h-3 w-16" />
        </div>
        <Skeleton className="h-10 w-10 rounded" />
      </div>
    </div>
  );
}

// Table Skeleton for data tables
export function TableSkeleton({ rows = 5, columns = 4 }: { rows?: number; columns?: number }) {
  return (
    <div className="rounded-lg border border-cyan-900/30 bg-slate-900/80 overflow-hidden">
      {/* Header */}
      <div className="border-b border-cyan-900/30 bg-slate-800/50 p-4">
        <div className="flex gap-4">
          {Array.from({ length: columns }).map((_, i) => (
            <Skeleton key={i} className="h-4 flex-1" />
          ))}
        </div>
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="border-b border-cyan-900/20 p-4 last:border-0">
          <div className="flex gap-4 items-center">
            {Array.from({ length: columns }).map((_, colIndex) => (
              <Skeleton 
                key={colIndex} 
                className={cn(
                  "h-4 flex-1",
                  colIndex === 0 && "max-w-[150px]"
                )} 
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// Chart Skeleton for graphs and visualizations
export function ChartSkeleton({ height = 200 }: { height?: number }) {
  return (
    <div 
      className="rounded-lg border border-cyan-900/30 bg-slate-900/80 p-4 relative overflow-hidden"
      style={{ height }}
    >
      {/* Chart title */}
      <Skeleton className="h-4 w-32 mb-4" />
      
      {/* Fake chart bars */}
      <div className="flex items-end gap-2 h-[calc(100%-40px)]">
        {Array.from({ length: 12 }).map((_, i) => (
          <Skeleton 
            key={i} 
            className="flex-1 rounded-t"
            style={{ 
              height: `${30 + Math.random() * 60}%`,
              animationDelay: `${i * 100}ms`
            }} 
          />
        ))}
      </div>
    </div>
  );
}

// Line Chart Skeleton
export function LineChartSkeleton({ height = 200 }: { height?: number }) {
  return (
    <div 
      className="rounded-lg border border-cyan-900/30 bg-slate-900/80 p-4"
      style={{ height }}
    >
      <Skeleton className="h-4 w-32 mb-4" />
      <div className="relative h-[calc(100%-40px)]">
        {/* Y-axis labels */}
        <div className="absolute left-0 top-0 bottom-0 flex flex-col justify-between">
          <Skeleton className="h-3 w-8" />
          <Skeleton className="h-3 w-8" />
          <Skeleton className="h-3 w-8" />
        </div>
        {/* Chart area */}
        <div className="ml-12 h-full flex items-center justify-center">
          <Skeleton className="w-full h-1/2 rounded" />
        </div>
      </div>
    </div>
  );
}

// Activity Log Skeleton
export function ActivityLogSkeleton({ items = 5 }: { items?: number }) {
  return (
    <div className="rounded-lg border border-cyan-900/30 bg-slate-900/80 p-4">
      <Skeleton className="h-5 w-40 mb-4" />
      <div className="space-y-3">
        {Array.from({ length: items }).map((_, i) => (
          <div key={i} className="flex items-start gap-3">
            <Skeleton className="h-6 w-6 rounded-full flex-shrink-0" />
            <div className="flex-1">
              <Skeleton className="h-4 w-3/4 mb-1" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Threat Detection Skeleton
export function ThreatSkeleton({ items = 4 }: { items?: number }) {
  return (
    <div className="rounded-lg border border-cyan-900/30 bg-slate-900/80 p-4">
      <div className="flex items-center gap-2 mb-4">
        <Skeleton className="h-5 w-5 rounded" />
        <Skeleton className="h-5 w-32" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: items }).map((_, i) => (
          <div key={i} className="flex items-center justify-between">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-6 w-8 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

// Guardian Roster Skeleton
export function RosterSkeleton() {
  return (
    <div className="rounded-lg border border-cyan-900/30 bg-slate-900/80 p-4">
      <div className="flex items-center gap-2 mb-4">
        <Skeleton className="h-5 w-5 rounded" />
        <Skeleton className="h-5 w-32" />
      </div>
      <Skeleton className="h-3 w-48 mb-4" />
      
      {/* Progress bars */}
      <div className="space-y-4">
        {["Active", "Idle", "Offline"].map((_, i) => (
          <div key={i}>
            <div className="flex justify-between mb-1">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-8" />
            </div>
            <Skeleton className="h-2 w-full rounded-full" />
          </div>
        ))}
      </div>
      
      {/* Class counts */}
      <div className="grid grid-cols-3 gap-4 mt-6 pt-4 border-t border-cyan-900/30">
        {[1, 2, 3].map((i) => (
          <div key={i} className="text-center">
            <Skeleton className="h-8 w-12 mx-auto mb-1" />
            <Skeleton className="h-3 w-16 mx-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}

// Topology Node Skeleton
export function TopologySkeleton() {
  return (
    <div className="rounded-lg border border-cyan-900/30 bg-slate-900/80 p-4 h-[500px] relative">
      <Skeleton className="h-5 w-48 mb-4" />
      <div className="absolute inset-0 flex items-center justify-center">
        {/* Central node */}
        <Skeleton className="h-20 w-20 rounded-full" />
        {/* Orbiting nodes */}
        {Array.from({ length: 8 }).map((_, i) => {
          const angle = (i / 8) * Math.PI * 2;
          const x = Math.cos(angle) * 120;
          const y = Math.sin(angle) * 120;
          return (
            <Skeleton 
              key={i}
              className="h-10 w-10 rounded-full absolute"
              style={{
                transform: `translate(${x}px, ${y}px)`,
                animationDelay: `${i * 150}ms`
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

// Achievement Card Skeleton
export function AchievementSkeleton() {
  return (
    <div className="rounded-lg border border-cyan-900/30 bg-slate-900/80 p-4">
      <div className="flex items-start gap-4">
        <Skeleton className="h-12 w-12 rounded-lg flex-shrink-0" />
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <Skeleton className="h-3 w-48 mb-3" />
          <Skeleton className="h-2 w-full rounded-full mb-1" />
          <div className="flex justify-between">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-12" />
          </div>
        </div>
      </div>
    </div>
  );
}

// Loadout Card Skeleton
export function LoadoutSkeleton() {
  return (
    <div className="rounded-lg border border-cyan-900/30 bg-slate-900/80 p-4">
      <div className="flex items-center gap-3 mb-4">
        <Skeleton className="h-10 w-10 rounded" />
        <div>
          <Skeleton className="h-5 w-32 mb-1" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-16 rounded" />
        ))}
      </div>
    </div>
  );
}

// Full Page Loading Skeleton
export function PageSkeleton({ title }: { title?: string }) {
  return (
    <div className="min-h-screen bg-slate-950 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          {title ? (
            <h1 className="text-2xl font-bold text-cyan-400">{title}</h1>
          ) : (
            <Skeleton className="h-8 w-48" />
          )}
          <Skeleton className="h-4 w-64 mt-2" />
        </div>
        <Skeleton className="h-10 w-32 rounded" />
      </div>
      
      {/* Content Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[1, 2, 3, 4].map((i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartSkeleton height={300} />
        <TableSkeleton rows={5} columns={4} />
      </div>
    </div>
  );
}

// Add shimmer animation to global styles
const shimmerKeyframes = `
@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
`;

// Inject keyframes into document
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = shimmerKeyframes;
  document.head.appendChild(style);
}
