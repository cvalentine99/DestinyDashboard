import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Link, useLocation } from "wouter";
import { 
  Activity, 
  AlertTriangle, 
  Calendar,
  ChevronLeft, 
  Eye,
  Globe, 
  Loader2,
  Phone,
  Radio,
  RefreshCw,
  Search,
  Settings,
  Shield, 
  Signal, 
  Skull,
  Timer, 
  TrendingUp,
  Trophy, 
  Users, 
  Wifi,
  Zap
} from "lucide-react";
import { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";
import LoreChatbot from "@/components/LoreChatbot";
import GhostVoiceAlerts from "@/components/GhostVoiceAlerts";
import Breadcrumbs from "@/components/Breadcrumbs";

// The Nine Logo - Mysterious symbol
function TheNineLogo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="currentColor">
      <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.3" />
      <circle cx="50" cy="50" r="35" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.5" />
      <circle cx="50" cy="50" r="8" fill="currentColor" />
      <path d="M50 15 L50 35" stroke="currentColor" strokeWidth="2" />
      <path d="M50 65 L50 85" stroke="currentColor" strokeWidth="2" />
      <path d="M15 50 L35 50" stroke="currentColor" strokeWidth="2" />
      <path d="M65 50 L85 50" stroke="currentColor" strokeWidth="2" />
      <path d="M25 25 L38 38" stroke="currentColor" strokeWidth="1.5" />
      <path d="M62 62 L75 75" stroke="currentColor" strokeWidth="1.5" />
      <path d="M75 25 L62 38" stroke="currentColor" strokeWidth="1.5" />
      <path d="M38 62 L25 75" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

// Simple metric display - no animation, stable height
function MetricCard({ 
  label, 
  value, 
  unit, 
  status = "normal",
  icon: Icon
}: { 
  label: string; 
  value: number; 
  unit: string; 
  status?: "good" | "warning" | "danger" | "normal";
  icon: React.ElementType;
}) {
  const statusColors = {
    good: "text-green-400 border-green-500/30",
    warning: "text-yellow-400 border-yellow-500/30",
    danger: "text-red-400 border-red-500/30",
    normal: "text-cyan-400 border-cyan-500/30"
  };

  return (
    <div className={`bg-[#0a1520] rounded-lg p-4 border ${statusColors[status]}`}>
      <div className="flex items-center gap-2 mb-2">
        <Icon className={`h-4 w-4 ${statusColors[status].split(' ')[0]}`} />
        <span className="text-xs text-muted-foreground uppercase tracking-wider">{label}</span>
      </div>
      <div className={`text-3xl font-bold font-mono ${statusColors[status].split(' ')[0]}`}>
        {value.toFixed(unit === "ms" ? 0 : 2)}
        <span className="text-lg ml-1">{unit}</span>
      </div>
    </div>
  );
}

// Simple bar chart - static, no animation
function SimpleBarChart({ data, color = "#00CED1" }: { data: number[]; color?: string }) {
  const max = Math.max(...data, 1);
  
  return (
    <div className="flex items-end gap-0.5 h-12 bg-[#0a1520] rounded p-2">
      {data.slice(-30).map((value, i) => (
        <div
          key={i}
          className="flex-1 rounded-t transition-all duration-300"
          style={{
            height: `${(value / max) * 100}%`,
            backgroundColor: color,
            opacity: 0.3 + (i / 30) * 0.7
          }}
        />
      ))}
    </div>
  );
}

// Lobby Player Row
function LobbyPlayerRow({ player, onReport }: { 
  player: {
    name: string;
    platform: string;
    region: string;
    latency: number;
    jitter: number;
    lossThreat: number;
    status: "host" | "speaking" | "away" | "normal";
    isSuspicious?: boolean;
  };
  onReport: () => void;
}) {
  const getPlatformIcon = (platform: string) => {
    switch (platform.toLowerCase()) {
      case "psn": return "🎮";
      case "xbox": return "🎮";
      case "steam": return "🖥️";
      default: return "🎮";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "host":
        return <Badge className="bg-cyan-500/20 text-cyan-400 border-cyan-500/30 text-[10px]">HOST</Badge>;
      case "speaking":
        return <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-[10px]">SPEAKING</Badge>;
      case "away":
        return <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30 text-[10px]">AWAY</Badge>;
      default:
        return null;
    }
  };

  const getLatencyColor = (latency: number) => {
    if (latency < 30) return "text-green-400";
    if (latency < 60) return "text-cyan-400";
    if (latency < 100) return "text-yellow-400";
    return "text-red-400";
  };

  const getLossThreatDisplay = (loss: number) => {
    if (loss < 1) return { text: `${loss.toFixed(1)}%`, color: "text-green-400", badge: null };
    if (loss < 5) return { text: `${loss.toFixed(1)}%`, color: "text-yellow-400", badge: "ELEVATED" };
    if (loss < 10) return { text: `${loss.toFixed(1)}%`, color: "text-orange-400", badge: "LAG SWITCH" };
    return { text: `${loss.toFixed(1)}%`, color: "text-red-400", badge: "VPN DETECTED" };
  };

  const lossThreat = getLossThreatDisplay(player.lossThreat);

  return (
    <tr className="border-b border-cyan-900/20 hover:bg-cyan-900/10 transition-colors">
      <td className="py-3 px-4">
        <div className="flex items-center gap-2">
          <span className="font-medium text-foreground">{player.name}</span>
          {getStatusBadge(player.status)}
        </div>
      </td>
      <td className="py-3 px-4">
        <span className="text-muted-foreground">{getPlatformIcon(player.platform)} {player.platform}</span>
      </td>
      <td className="py-3 px-4">
        <span className="text-muted-foreground">{player.region}</span>
      </td>
      <td className="py-3 px-4">
        <span className={`font-mono ${getLatencyColor(player.latency)}`}>{player.latency}ms</span>
      </td>
      <td className="py-3 px-4">
        <span className="font-mono text-cyan-400">{player.jitter}ms</span>
      </td>
      <td className="py-3 px-4">
        <div className="flex items-center gap-2">
          <span className={`font-mono ${lossThreat.color}`}>{lossThreat.text}</span>
          {lossThreat.badge && (
            <Badge variant="destructive" className="bg-red-500/20 text-red-400 border-red-500/30 text-[10px]">
              {lossThreat.badge}
            </Badge>
          )}
        </div>
      </td>
      <td className="py-3 px-4">
        {player.isSuspicious && (
          <Button 
            variant="outline" 
            size="sm" 
            className="h-7 text-xs border-red-500/30 text-red-400 hover:bg-red-500/20"
            onClick={onReport}
          >
            Report
          </Button>
        )}
      </td>
    </tr>
  );
}

// K/D Trend Chart - Shows performance over last 25 matches
function KDTrendChart({ matches }: { matches: Array<{ kd: number; period: string; standing: number }> }) {
  if (!matches || matches.length === 0) return null;

  // Reverse to show oldest first (left to right)
  const sortedMatches = [...matches].reverse();
  const maxKD = Math.max(...sortedMatches.map(m => m.kd), 2);
  const minKD = Math.min(...sortedMatches.map(m => m.kd), 0);
  const range = maxKD - minKD || 1;
  const avgKD = sortedMatches.reduce((sum, m) => sum + m.kd, 0) / sortedMatches.length;

  // Calculate trend (positive = improving)
  const recentAvg = sortedMatches.slice(-5).reduce((sum, m) => sum + m.kd, 0) / Math.min(5, sortedMatches.length);
  const olderAvg = sortedMatches.slice(0, 5).reduce((sum, m) => sum + m.kd, 0) / Math.min(5, sortedMatches.length);
  const trend = recentAvg - olderAvg;

  return (
    <Card className="bg-[#0d1a25] border-cyan-900/30">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-cyan-400" />
            <span className="text-cyan-400">K/D Performance Trend</span>
          </CardTitle>
          <div className="flex items-center gap-3 text-xs">
            <span className="text-muted-foreground">
              Avg: <span className="text-cyan-400 font-medium">{avgKD.toFixed(2)}</span>
            </span>
            <span className={trend >= 0 ? 'text-green-400' : 'text-red-400'}>
              {trend >= 0 ? '↑' : '↓'} {Math.abs(trend).toFixed(2)}
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="relative h-32">
          {/* Reference lines */}
          <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
            <div className="border-b border-cyan-900/20 text-[9px] text-muted-foreground">{maxKD.toFixed(1)}</div>
            <div className="border-b border-amber-500/30 text-[9px] text-amber-400">1.0</div>
            <div className="text-[9px] text-muted-foreground">{minKD.toFixed(1)}</div>
          </div>
          
          {/* Chart bars */}
          <div className="absolute inset-0 flex items-end gap-[2px] pt-4 pb-4">
            {sortedMatches.map((match, i) => {
              const height = ((match.kd - minKD) / range) * 100;
              const isWin = match.standing === 0;
              const isAboveOne = match.kd >= 1;
              
              return (
                <div
                  key={i}
                  className="group relative flex-1 min-w-[8px] max-w-[20px]"
                >
                  <div
                    className={`w-full rounded-t transition-all ${
                      isWin 
                        ? isAboveOne ? 'bg-green-500' : 'bg-green-500/50'
                        : isAboveOne ? 'bg-red-400' : 'bg-red-400/50'
                    } hover:opacity-80`}
                    style={{ height: `${Math.max(height, 5)}%` }}
                  />
                  {/* Tooltip */}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-10">
                    <div className="bg-[#0a1520] border border-cyan-500/30 rounded px-2 py-1 text-[10px] whitespace-nowrap">
                      <p className="text-cyan-400 font-medium">{match.kd.toFixed(2)} K/D</p>
                      <p className={isWin ? 'text-green-400' : 'text-red-400'}>
                        {isWin ? 'Victory' : 'Defeat'}
                      </p>
                      <p className="text-muted-foreground">
                        {new Date(match.period).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="flex justify-between text-[9px] text-muted-foreground mt-2">
          <span>Oldest</span>
          <span className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded bg-green-500" /> Win
            <span className="inline-block w-2 h-2 rounded bg-red-400" /> Loss
          </span>
          <span>Recent</span>
        </div>
      </CardContent>
    </Card>
  );
}

// Calendar Heatmap - Shows K/D performance by day over past weeks
function KDCalendarHeatmap({ matches }: { matches: Array<{ kd: number; period: string; standing: number }> }) {
  if (!matches || matches.length === 0) return null;

  // Group matches by date
  const matchesByDate = useMemo(() => {
    const grouped: Record<string, { kd: number; wins: number; losses: number; matches: number }> = {};
    
    matches.forEach(match => {
      const date = new Date(match.period).toISOString().split('T')[0];
      if (!grouped[date]) {
        grouped[date] = { kd: 0, wins: 0, losses: 0, matches: 0 };
      }
      grouped[date].kd += match.kd;
      grouped[date].matches += 1;
      if (match.standing === 0) {
        grouped[date].wins += 1;
      } else {
        grouped[date].losses += 1;
      }
    });
    
    // Calculate average K/D per day
    Object.keys(grouped).forEach(date => {
      grouped[date].kd = grouped[date].kd / grouped[date].matches;
    });
    
    return grouped;
  }, [matches]);

  // Generate last 12 weeks of dates
  const weeks = useMemo(() => {
    const result: string[][] = [];
    const today = new Date();
    const dayOfWeek = today.getDay();
    
    // Start from the most recent Sunday
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - dayOfWeek - (11 * 7)); // Go back 12 weeks
    
    for (let week = 0; week < 12; week++) {
      const weekDates: string[] = [];
      for (let day = 0; day < 7; day++) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + (week * 7) + day);
        weekDates.push(date.toISOString().split('T')[0]);
      }
      result.push(weekDates);
    }
    
    return result;
  }, []);

  // Get color based on K/D
  const getColor = (kd: number | undefined) => {
    if (kd === undefined) return 'bg-[#0a1520]';
    if (kd >= 2.0) return 'bg-green-500';
    if (kd >= 1.5) return 'bg-green-500/70';
    if (kd >= 1.0) return 'bg-cyan-500/70';
    if (kd >= 0.7) return 'bg-amber-500/70';
    return 'bg-red-500/70';
  };

  const dayLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // Get unique months in the range
  const monthMarkers = useMemo(() => {
    const markers: { month: string; weekIndex: number }[] = [];
    let lastMonth = -1;
    
    weeks.forEach((week, weekIndex) => {
      const firstDayOfWeek = new Date(week[0]);
      const month = firstDayOfWeek.getMonth();
      if (month !== lastMonth) {
        markers.push({ month: monthLabels[month], weekIndex });
        lastMonth = month;
      }
    });
    
    return markers;
  }, [weeks]);

  // Calculate stats
  const stats = useMemo(() => {
    const dates = Object.keys(matchesByDate);
    if (dates.length === 0) return { bestDay: 'N/A', worstDay: 'N/A', avgKD: 0 };
    
    let bestDay = dates[0];
    let worstDay = dates[0];
    let totalKD = 0;
    
    dates.forEach(date => {
      const data = matchesByDate[date];
      totalKD += data.kd;
      if (data.kd > matchesByDate[bestDay].kd) bestDay = date;
      if (data.kd < matchesByDate[worstDay].kd) worstDay = date;
    });
    
    const bestDayOfWeek = dayLabels[new Date(bestDay).getDay()];
    const worstDayOfWeek = dayLabels[new Date(worstDay).getDay()];
    
    return {
      bestDay: `${bestDayOfWeek} (${matchesByDate[bestDay].kd.toFixed(2)})`,
      worstDay: `${worstDayOfWeek} (${matchesByDate[worstDay].kd.toFixed(2)})`,
      avgKD: totalKD / dates.length
    };
  }, [matchesByDate]);

  return (
    <Card className="bg-[#0d1a25] border-cyan-900/30">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Calendar className="h-4 w-4 text-purple-400" />
            <span className="text-purple-400">Performance Calendar</span>
          </CardTitle>
          <div className="flex items-center gap-4 text-[10px]">
            <span className="text-muted-foreground">
              Best: <span className="text-green-400">{stats.bestDay}</span>
            </span>
            <span className="text-muted-foreground">
              Worst: <span className="text-red-400">{stats.worstDay}</span>
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex gap-1">
          {/* Day labels */}
          <div className="flex flex-col gap-[3px] mr-1">
            {dayLabels.map((day, i) => (
              <div key={i} className="h-[14px] text-[9px] text-muted-foreground flex items-center">
                {i % 2 === 1 ? day : ''}
              </div>
            ))}
          </div>
          
          {/* Heatmap grid */}
          <div className="flex-1">
            {/* Month labels */}
            <div className="flex mb-1 h-3">
              {monthMarkers.map((marker, i) => (
                <div
                  key={i}
                  className="text-[9px] text-muted-foreground"
                  style={{ marginLeft: i === 0 ? 0 : `${(marker.weekIndex - (monthMarkers[i-1]?.weekIndex || 0)) * 17 - 20}px` }}
                >
                  {marker.month}
                </div>
              ))}
            </div>
            
            {/* Grid */}
            <div className="flex gap-[3px]">
              {weeks.map((week, weekIndex) => (
                <div key={weekIndex} className="flex flex-col gap-[3px]">
                  {week.map((date, dayIndex) => {
                    const data = matchesByDate[date];
                    const isToday = date === new Date().toISOString().split('T')[0];
                    const isFuture = new Date(date) > new Date();
                    
                    return (
                      <div
                        key={date}
                        className={`group relative w-[14px] h-[14px] rounded-sm transition-all ${
                          isFuture 
                            ? 'bg-[#0a1520]/50' 
                            : data 
                              ? getColor(data.kd)
                              : 'bg-[#0a1520] border border-cyan-900/20'
                        } ${isToday ? 'ring-1 ring-cyan-400' : ''} hover:ring-1 hover:ring-white/50`}
                      >
                        {/* Tooltip */}
                        {data && (
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-20">
                            <div className="bg-[#0a1520] border border-cyan-500/30 rounded px-2 py-1 text-[10px] whitespace-nowrap shadow-lg">
                              <p className="text-foreground font-medium">
                                {new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                              </p>
                              <p className="text-cyan-400">{data.kd.toFixed(2)} K/D</p>
                              <p className="text-muted-foreground">
                                {data.matches} match{data.matches > 1 ? 'es' : ''}
                              </p>
                              <p>
                                <span className="text-green-400">{data.wins}W</span>
                                {' / '}
                                <span className="text-red-400">{data.losses}L</span>
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
        
        {/* Legend */}
        <div className="flex items-center justify-between mt-3 text-[9px] text-muted-foreground">
          <span>Less</span>
          <div className="flex gap-1">
            <div className="w-3 h-3 rounded-sm bg-red-500/70" title="< 0.7 K/D" />
            <div className="w-3 h-3 rounded-sm bg-amber-500/70" title="0.7-1.0 K/D" />
            <div className="w-3 h-3 rounded-sm bg-cyan-500/70" title="1.0-1.5 K/D" />
            <div className="w-3 h-3 rounded-sm bg-green-500/70" title="1.5-2.0 K/D" />
            <div className="w-3 h-3 rounded-sm bg-green-500" title="> 2.0 K/D" />
          </div>
          <span>More</span>
        </div>
      </CardContent>
    </Card>
  );
}

// Day-of-Week K/D Analysis
function DayOfWeekAnalysis({ matches }: { matches: Array<{ kd: number; period: string; standing: number }> }) {
  if (!matches || matches.length === 0) return null;

  const dayStats = useMemo(() => {
    const stats: Record<number, { totalKD: number; count: number; wins: number; losses: number }> = {};
    
    // Initialize all days
    for (let i = 0; i < 7; i++) {
      stats[i] = { totalKD: 0, count: 0, wins: 0, losses: 0 };
    }
    
    matches.forEach(match => {
      const dayOfWeek = new Date(match.period).getDay();
      stats[dayOfWeek].totalKD += match.kd;
      stats[dayOfWeek].count += 1;
      if (match.standing === 0) {
        stats[dayOfWeek].wins += 1;
      } else {
        stats[dayOfWeek].losses += 1;
      }
    });
    
    return stats;
  }, [matches]);

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const fullDayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  // Find best and worst days
  const { bestDay, worstDay, maxKD } = useMemo(() => {
    let best = 0, worst = 0, max = 0;
    let bestKD = 0, worstKD = Infinity;
    
    Object.entries(dayStats).forEach(([day, data]) => {
      if (data.count > 0) {
        const avgKD = data.totalKD / data.count;
        if (avgKD > bestKD) { bestKD = avgKD; best = parseInt(day); }
        if (avgKD < worstKD) { worstKD = avgKD; worst = parseInt(day); }
        if (avgKD > max) max = avgKD;
      }
    });
    
    return { bestDay: best, worstDay: worst, maxKD: max || 2 };
  }, [dayStats]);

  return (
    <Card className="bg-[#0d1a25] border-cyan-900/30">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Calendar className="h-4 w-4 text-amber-400" />
          <span className="text-amber-400">Day of Week Analysis</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-end justify-between gap-2 h-24">
          {dayNames.map((day, i) => {
            const data = dayStats[i];
            const avgKD = data.count > 0 ? data.totalKD / data.count : 0;
            const height = maxKD > 0 ? (avgKD / maxKD) * 100 : 0;
            const winRate = data.count > 0 ? (data.wins / data.count) * 100 : 0;
            const isBest = i === bestDay && data.count > 0;
            const isWorst = i === worstDay && data.count > 0;
            
            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-1 group relative">
                <div className="w-full flex flex-col items-center">
                  <div
                    className={`w-full max-w-[32px] rounded-t transition-all ${
                      isBest ? 'bg-green-500' : isWorst ? 'bg-red-500' : 'bg-cyan-500/70'
                    }`}
                    style={{ height: `${Math.max(height, 4)}%` }}
                  />
                </div>
                <span className={`text-[10px] ${
                  isBest ? 'text-green-400 font-medium' : isWorst ? 'text-red-400' : 'text-muted-foreground'
                }`}>
                  {day}
                </span>
                
                {/* Tooltip */}
                <div className="absolute bottom-full mb-2 hidden group-hover:block z-20">
                  <div className="bg-[#0a1520] border border-cyan-500/30 rounded px-2 py-1 text-[10px] whitespace-nowrap shadow-lg">
                    <p className="text-foreground font-medium">{fullDayNames[i]}</p>
                    <p className="text-cyan-400">{avgKD.toFixed(2)} K/D</p>
                    <p className="text-muted-foreground">{data.count} matches</p>
                    <p className="text-green-400">{winRate.toFixed(0)}% win rate</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex justify-between text-[9px] text-muted-foreground mt-2 pt-2 border-t border-cyan-900/30">
          <span>Best: <span className="text-green-400">{fullDayNames[bestDay]}</span></span>
          <span>Worst: <span className="text-red-400">{fullDayNames[worstDay]}</span></span>
        </div>
      </CardContent>
    </Card>
  );
}

// Time-of-Day Performance Heatmap
function TimeOfDayHeatmap({ matches }: { matches: Array<{ kd: number; period: string; standing: number }> }) {
  if (!matches || matches.length === 0) return null;

  const hourStats = useMemo(() => {
    const stats: Record<number, { totalKD: number; count: number; wins: number }> = {};
    
    // Initialize all hours
    for (let i = 0; i < 24; i++) {
      stats[i] = { totalKD: 0, count: 0, wins: 0 };
    }
    
    matches.forEach(match => {
      const hour = new Date(match.period).getHours();
      stats[hour].totalKD += match.kd;
      stats[hour].count += 1;
      if (match.standing === 0) stats[hour].wins += 1;
    });
    
    return stats;
  }, [matches]);

  // Get color based on K/D
  const getColor = (kd: number, count: number) => {
    if (count === 0) return 'bg-[#0a1520] border border-cyan-900/20';
    if (kd >= 2.0) return 'bg-green-500';
    if (kd >= 1.5) return 'bg-green-500/70';
    if (kd >= 1.0) return 'bg-cyan-500/70';
    if (kd >= 0.7) return 'bg-amber-500/70';
    return 'bg-red-500/70';
  };

  // Find best hour
  const bestHour = useMemo(() => {
    let best = 0, bestKD = 0;
    Object.entries(hourStats).forEach(([hour, data]) => {
      if (data.count > 0) {
        const avgKD = data.totalKD / data.count;
        if (avgKD > bestKD) { bestKD = avgKD; best = parseInt(hour); }
      }
    });
    return { hour: best, kd: bestKD };
  }, [hourStats]);

  // Group hours into time blocks
  const timeBlocks = [
    { label: 'Morning', hours: [6, 7, 8, 9, 10, 11], icon: '☀️' },
    { label: 'Afternoon', hours: [12, 13, 14, 15, 16, 17], icon: '🌤️' },
    { label: 'Evening', hours: [18, 19, 20, 21, 22, 23], icon: '🌙' },
    { label: 'Night', hours: [0, 1, 2, 3, 4, 5], icon: '🌟' },
  ];

  const formatHour = (h: number) => {
    if (h === 0) return '12a';
    if (h === 12) return '12p';
    return h > 12 ? `${h-12}p` : `${h}a`;
  };

  return (
    <Card className="bg-[#0d1a25] border-cyan-900/30">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Timer className="h-4 w-4 text-cyan-400" />
            <span className="text-cyan-400">Time of Day Performance</span>
          </CardTitle>
          <span className="text-[10px] text-muted-foreground">
            Peak: <span className="text-green-400">{formatHour(bestHour.hour)} ({bestHour.kd.toFixed(2)} K/D)</span>
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {timeBlocks.map((block) => (
            <div key={block.label} className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground w-16 flex items-center gap-1">
                <span>{block.icon}</span> {block.label}
              </span>
              <div className="flex-1 flex gap-1">
                {block.hours.map(hour => {
                  const data = hourStats[hour];
                  const avgKD = data.count > 0 ? data.totalKD / data.count : 0;
                  const winRate = data.count > 0 ? (data.wins / data.count) * 100 : 0;
                  const isBest = hour === bestHour.hour && data.count > 0;
                  
                  return (
                    <div
                      key={hour}
                      className={`group relative flex-1 h-6 rounded-sm transition-all ${
                        getColor(avgKD, data.count)
                      } ${isBest ? 'ring-1 ring-green-400' : ''} hover:ring-1 hover:ring-white/50`}
                    >
                      <span className="absolute inset-0 flex items-center justify-center text-[8px] text-white/70">
                        {data.count > 0 ? data.count : ''}
                      </span>
                      
                      {/* Tooltip */}
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-20">
                        <div className="bg-[#0a1520] border border-cyan-500/30 rounded px-2 py-1 text-[10px] whitespace-nowrap shadow-lg">
                          <p className="text-foreground font-medium">{formatHour(hour)}</p>
                          {data.count > 0 ? (
                            <>
                              <p className="text-cyan-400">{avgKD.toFixed(2)} K/D</p>
                              <p className="text-muted-foreground">{data.count} matches</p>
                              <p className="text-green-400">{winRate.toFixed(0)}% wins</p>
                            </>
                          ) : (
                            <p className="text-muted-foreground">No matches</p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// Streak Tracking Badges
function StreakBadges({ matches }: { matches: Array<{ kd: number; period: string; standing: number }> }) {
  if (!matches || matches.length === 0) return null;

  const streaks = useMemo(() => {
    // Sort by date (most recent first)
    const sorted = [...matches].sort((a, b) => 
      new Date(b.period).getTime() - new Date(a.period).getTime()
    );
    
    // Current win streak
    let currentWinStreak = 0;
    for (const match of sorted) {
      if (match.standing === 0) currentWinStreak++;
      else break;
    }
    
    // Longest win streak
    let longestWinStreak = 0;
    let tempStreak = 0;
    for (const match of sorted) {
      if (match.standing === 0) {
        tempStreak++;
        longestWinStreak = Math.max(longestWinStreak, tempStreak);
      } else {
        tempStreak = 0;
      }
    }
    
    // Current K/D streak (matches with K/D >= 1.0)
    let currentKDStreak = 0;
    for (const match of sorted) {
      if (match.kd >= 1.0) currentKDStreak++;
      else break;
    }
    
    // Longest K/D streak
    let longestKDStreak = 0;
    tempStreak = 0;
    for (const match of sorted) {
      if (match.kd >= 1.0) {
        tempStreak++;
        longestKDStreak = Math.max(longestKDStreak, tempStreak);
      } else {
        tempStreak = 0;
      }
    }
    
    // Current loss streak (for display if on a losing streak)
    let currentLossStreak = 0;
    for (const match of sorted) {
      if (match.standing !== 0) currentLossStreak++;
      else break;
    }
    
    // Best K/D in recent matches
    const bestKD = Math.max(...sorted.slice(0, 10).map(m => m.kd));
    
    return {
      currentWinStreak,
      longestWinStreak,
      currentKDStreak,
      longestKDStreak,
      currentLossStreak,
      bestKD,
      isOnWinStreak: currentWinStreak >= 3,
      isOnLossStreak: currentLossStreak >= 3,
      isOnKDStreak: currentKDStreak >= 5,
    };
  }, [matches]);

  return (
    <Card className="bg-[#0d1a25] border-cyan-900/30">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Trophy className="h-4 w-4 text-amber-400" />
          <span className="text-amber-400">Streak Tracking</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {/* Current Win Streak */}
          <div className={`rounded-lg p-3 border ${
            streaks.isOnWinStreak 
              ? 'bg-green-500/10 border-green-500/30' 
              : 'bg-[#0a1520] border-cyan-900/30'
          }`}>
            <div className="flex items-center gap-2 mb-1">
              {streaks.isOnWinStreak && <span className="text-lg">🔥</span>}
              <span className={`text-2xl font-bold ${
                streaks.isOnWinStreak ? 'text-green-400' : 'text-foreground'
              }`}>
                {streaks.currentWinStreak}
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Win Streak</p>
          </div>
          
          {/* Longest Win Streak */}
          <div className="bg-[#0a1520] rounded-lg p-3 border border-cyan-900/30">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-lg">🏆</span>
              <span className="text-2xl font-bold text-amber-400">
                {streaks.longestWinStreak}
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Best Win Streak</p>
          </div>
          
          {/* Current K/D Streak */}
          <div className={`rounded-lg p-3 border ${
            streaks.isOnKDStreak 
              ? 'bg-cyan-500/10 border-cyan-500/30' 
              : 'bg-[#0a1520] border-cyan-900/30'
          }`}>
            <div className="flex items-center gap-2 mb-1">
              {streaks.isOnKDStreak && <span className="text-lg">⚡</span>}
              <span className={`text-2xl font-bold ${
                streaks.isOnKDStreak ? 'text-cyan-400' : 'text-foreground'
              }`}>
                {streaks.currentKDStreak}
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">K/D ≥1.0 Streak</p>
          </div>
          
          {/* Best Recent K/D */}
          <div className="bg-[#0a1520] rounded-lg p-3 border border-cyan-900/30">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-lg">🎯</span>
              <span className="text-2xl font-bold text-purple-400">
                {streaks.bestKD.toFixed(1)}
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Best K/D (10 games)</p>
          </div>
        </div>
        
        {/* Status message */}
        {(streaks.isOnWinStreak || streaks.isOnLossStreak || streaks.isOnKDStreak) && (
          <div className={`mt-3 p-2 rounded text-center text-xs ${
            streaks.isOnWinStreak 
              ? 'bg-green-500/10 text-green-400' 
              : streaks.isOnLossStreak
                ? 'bg-red-500/10 text-red-400'
                : 'bg-cyan-500/10 text-cyan-400'
          }`}>
            {streaks.isOnWinStreak && `🔥 You're on fire! ${streaks.currentWinStreak} wins in a row!`}
            {streaks.isOnLossStreak && !streaks.isOnWinStreak && `💡 ${streaks.currentLossStreak} losses - time for a break?`}
            {streaks.isOnKDStreak && !streaks.isOnWinStreak && !streaks.isOnLossStreak && `⚡ ${streaks.currentKDStreak} positive K/D matches!`}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Goal Setting Component
// Goal Templates
const GOAL_TEMPLATES = [
  { id: 'kd_beginner', name: 'Positive K/D', type: 'kd' as const, target: 1.0, icon: '🎯', description: 'Maintain a positive K/D ratio', difficulty: 'Beginner' },
  { id: 'kd_intermediate', name: 'Skilled Guardian', type: 'kd' as const, target: 1.5, icon: '⚔️', description: 'Reach 1.5 K/D ratio', difficulty: 'Intermediate' },
  { id: 'kd_advanced', name: 'Crucible Legend', type: 'kd' as const, target: 2.0, icon: '👑', description: 'Achieve 2.0+ K/D ratio', difficulty: 'Advanced' },
  { id: 'wr_casual', name: 'Win More', type: 'win_rate' as const, target: 50, icon: '🏆', description: 'Win more than you lose', difficulty: 'Beginner' },
  { id: 'wr_competitive', name: 'Competitive Edge', type: 'win_rate' as const, target: 60, icon: '🔥', description: 'Hit 60% win rate', difficulty: 'Intermediate' },
  { id: 'wr_trials', name: 'Trials Ready', type: 'win_rate' as const, target: 70, icon: '💎', description: 'Dominate with 70% wins', difficulty: 'Advanced' },
];

// Achievement Badge definitions
const GOAL_BADGES = [
  { id: 'speed_demon', name: 'Speed Demon', icon: '⚡', description: 'Complete a goal in under 7 days', condition: (daysToComplete: number) => daysToComplete <= 7 },
  { id: 'lightning_fast', name: 'Lightning Fast', icon: '🌩️', description: 'Complete a goal in under 3 days', condition: (daysToComplete: number) => daysToComplete <= 3 },
  { id: 'same_day', name: 'Instant Legend', icon: '✨', description: 'Complete a goal the same day', condition: (daysToComplete: number) => daysToComplete === 0 },
  { id: 'consistent', name: 'Consistent', icon: '🎖️', description: 'Complete 3+ goals', condition: (_: number, totalCompleted: number) => totalCompleted >= 3 },
  { id: 'dedicated', name: 'Dedicated', icon: '🏅', description: 'Complete 5+ goals', condition: (_: number, totalCompleted: number) => totalCompleted >= 5 },
  { id: 'legend', name: 'Living Legend', icon: '🌟', description: 'Complete 10+ goals', condition: (_: number, totalCompleted: number) => totalCompleted >= 10 },
];

function GoalSetting({ 
  matches, 
  onGoalCreated 
}: { 
  matches: Array<{ kd: number; period: string; standing: number }>;
  onGoalCreated?: () => void;
}) {
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showArchive, setShowArchive] = useState(false);
  const [showTemplates, setShowTemplates] = useState(true);
  const [goalType, setGoalType] = useState<'kd' | 'win_rate'>('kd');
  const [targetValue, setTargetValue] = useState('');
  const [timePeriod, setTimePeriod] = useState<'weekly' | 'monthly'>('weekly');

  const { data: goals, refetch: refetchGoals } = trpc.goals.active.useQuery();
  const { data: completedGoals } = trpc.goals.completed.useQuery();
  const { data: currentSeason } = trpc.goals.currentSeason.useQuery();
  const { data: stats } = trpc.goals.calculateStats.useQuery();
  const seasonalReset = trpc.goals.seasonalReset.useMutation({
    onSuccess: (data) => {
      refetchGoals();
      toast.success(data.message);
    },
  });
  const createGoal = trpc.goals.create.useMutation({
    onSuccess: () => {
      refetchGoals();
      setShowCreateDialog(false);
      setTargetValue('');
      toast.success('Goal created! Track your progress below.');
      onGoalCreated?.();
    },
  });
  const deleteGoal = trpc.goals.delete.useMutation({
    onSuccess: () => {
      refetchGoals();
      toast.success('Goal removed');
    },
  });

  // Calculate progress for each goal
  const goalsWithProgress = useMemo(() => {
    if (!goals || !stats) return [];
    
    return goals.map(goal => {
      let currentValue = 0;
      let label = '';
      
      switch (goal.goalType) {
        case 'kd':
          currentValue = stats.avgKd;
          label = 'K/D Ratio';
          break;
        case 'win_rate':
          currentValue = stats.winRate;
          label = 'Win Rate';
          break;
        case 'kills_per_game':
          currentValue = stats.avgKillsPerGame;
          label = 'Kills/Game';
          break;
        case 'win_streak':
          currentValue = stats.currentWinStreak;
          label = 'Win Streak';
          break;
      }
      
      const targetVal = parseFloat(goal.targetValue);
      const progress = Math.min((currentValue / targetVal) * 100, 100);
      const milestones = JSON.parse((goal.milestonesReached as string) || '[]') as number[];
      
      return {
        ...goal,
        currentValue,
        targetVal,
        progress,
        label,
        milestones,
      };
    });
  }, [goals, stats]);

  const handleCreateGoal = () => {
    const value = parseFloat(targetValue);
    if (isNaN(value) || value <= 0) {
      toast.error('Please enter a valid target value');
      return;
    }
    createGoal.mutate({ goalType, targetValue: value, timePeriod });
  };

  return (
    <Card className="bg-[#0d1a25] border-cyan-900/30">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-400" />
            <span className="text-amber-400">Performance Goals</span>
          </CardTitle>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" className="h-7 text-xs border-cyan-500/30 text-cyan-400">
                + New Goal
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-[#0d1a25] border-cyan-500/30 max-w-lg">
              <DialogHeader>
                <DialogTitle className="text-cyan-400">Set Performance Goal</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                {/* Toggle between templates and custom */}
                <div className="flex gap-2 p-1 bg-[#0a1520] rounded-lg">
                  <button
                    onClick={() => setShowTemplates(true)}
                    className={`flex-1 py-2 px-3 rounded text-sm transition-all ${
                      showTemplates
                        ? 'bg-cyan-500/20 text-cyan-400'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    📝 Templates
                  </button>
                  <button
                    onClick={() => setShowTemplates(false)}
                    className={`flex-1 py-2 px-3 rounded text-sm transition-all ${
                      !showTemplates
                        ? 'bg-cyan-500/20 text-cyan-400'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    ⚙️ Custom
                  </button>
                </div>

                {showTemplates ? (
                  /* Template Selection */
                  <div className="space-y-3">
                    <p className="text-xs text-muted-foreground">Choose a preset goal to get started quickly</p>
                    <div className="grid gap-2 max-h-[300px] overflow-y-auto pr-1">
                      {GOAL_TEMPLATES.map(template => (
                        <button
                          key={template.id}
                          onClick={() => {
                            createGoal.mutate({
                              goalType: template.type,
                              targetValue: template.target,
                              timePeriod: 'season',
                            });
                          }}
                          disabled={createGoal.isPending}
                          className="p-3 rounded-lg border border-cyan-900/30 hover:border-cyan-500/50 bg-[#0a1520] text-left transition-all group"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                              <span className="text-2xl">{template.icon}</span>
                              <div>
                                <p className="font-medium text-sm group-hover:text-cyan-400 transition-colors">
                                  {template.name}
                                </p>
                                <p className="text-xs text-muted-foreground">{template.description}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-mono text-cyan-400">
                                {template.type === 'kd' ? template.target.toFixed(1) : `${template.target}%`}
                              </p>
                              <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                                template.difficulty === 'Beginner' ? 'bg-green-500/20 text-green-400' :
                                template.difficulty === 'Intermediate' ? 'bg-amber-500/20 text-amber-400' :
                                'bg-red-500/20 text-red-400'
                              }`}>
                                {template.difficulty}
                              </span>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  /* Custom Goal Creation */
                  <>
                    <div>
                      <label className="text-xs text-muted-foreground mb-2 block">Goal Type</label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { value: 'kd' as const, label: 'K/D Ratio', icon: '🎯' },
                          { value: 'win_rate' as const, label: 'Win Rate %', icon: '🏆' },
                        ].map(opt => (
                          <button
                            key={opt.value}
                            onClick={() => setGoalType(opt.value)}
                            className={`p-3 rounded-lg border text-left transition-all ${
                              goalType === opt.value
                                ? 'border-cyan-500 bg-cyan-500/10'
                                : 'border-cyan-900/30 hover:border-cyan-500/50'
                            }`}
                          >
                            <span className="text-lg">{opt.icon}</span>
                            <p className="text-sm font-medium mt-1">{opt.label}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-2 block">
                        Target {goalType === 'kd' ? 'K/D' : 'Win Rate %'}
                      </label>
                      <Input
                        type="number"
                        step={goalType === 'kd' ? '0.1' : '1'}
                        placeholder={goalType === 'kd' ? '1.5' : '60'}
                        value={targetValue}
                        onChange={(e) => setTargetValue(e.target.value)}
                        className="bg-[#0a1520] border-cyan-900/30"
                      />
                      {stats && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Current: {goalType === 'kd' 
                            ? stats.avgKd.toFixed(2) 
                            : `${stats.winRate.toFixed(0)}%`
                          }
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-2 block">Time Period</label>
                      <div className="flex gap-2">
                        {['weekly', 'monthly', 'season'].map(period => (
                          <button
                            key={period}
                            onClick={() => setTimePeriod(period as 'weekly' | 'monthly')}
                            className={`flex-1 py-2 px-3 rounded text-sm capitalize ${
                              timePeriod === period
                                ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                                : 'bg-[#0a1520] text-muted-foreground border border-cyan-900/30'
                            }`}
                          >
                            {period}
                          </button>
                        ))}
                      </div>
                    </div>
                    <Button
                      onClick={handleCreateGoal}
                      disabled={createGoal.isPending || !targetValue}
                      className="w-full bg-cyan-600 hover:bg-cyan-500"
                    >
                      {createGoal.isPending ? 'Creating...' : 'Create Goal'}
                    </Button>
                  </>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {goalsWithProgress.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground">
            <Trophy className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No active goals</p>
            <p className="text-xs">Set a K/D or win rate target to track</p>
          </div>
        ) : (
          <div className="space-y-4">
            {goalsWithProgress.map(goal => (
              <div key={goal.id} className="bg-[#0a1520] rounded-lg p-3 border border-cyan-900/30">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{goal.goalType === 'kd' ? '🎯' : '🏆'}</span>
                    <div>
                      <p className="text-sm font-medium">{goal.label}</p>
                      <p className="text-xs text-muted-foreground capitalize">{goal.timePeriod}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteGoal.mutate({ id: goal.id })}
                    className="text-red-400/50 hover:text-red-400 text-xs"
                  >
                    ✕
                  </button>
                </div>
                
                {/* Progress bar */}
                <div className="relative h-4 bg-[#0d1a25] rounded-full overflow-hidden mb-2">
                  <div
                    className={`absolute inset-y-0 left-0 rounded-full transition-all duration-500 ${
                      goal.progress >= 100 
                        ? 'bg-gradient-to-r from-green-500 to-emerald-400' 
                        : goal.progress >= 75
                          ? 'bg-gradient-to-r from-cyan-500 to-blue-400'
                          : goal.progress >= 50
                            ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                            : 'bg-gradient-to-r from-red-500 to-orange-400'
                    }`}
                    style={{ width: `${goal.progress}%` }}
                  />
                  {/* Milestone markers */}
                  {[25, 50, 75].map(milestone => (
                    <div
                      key={milestone}
                      className={`absolute top-0 bottom-0 w-0.5 ${
                        goal.milestones.includes(milestone) ? 'bg-white/50' : 'bg-white/20'
                      }`}
                      style={{ left: `${milestone}%` }}
                    />
                  ))}
                </div>
                
                <div className="flex items-center justify-between text-xs">
                  <span className={goal.progress >= 100 ? 'text-green-400' : 'text-cyan-400'}>
                    {goal.goalType === 'kd' 
                      ? goal.currentValue.toFixed(2)
                      : `${goal.currentValue.toFixed(0)}%`
                    }
                  </span>
                  <span className="text-muted-foreground">
                    Target: {goal.goalType === 'kd' 
                      ? goal.targetVal.toFixed(2)
                      : `${goal.targetVal.toFixed(0)}%`
                    }
                  </span>
                </div>
                
                {/* Celebration for completed goals */}
                {goal.progress >= 100 && (
                  <div className="mt-2 p-2 bg-green-500/10 rounded text-center">
                    <span className="text-green-400 text-xs">🎉 Goal achieved! You're crushing it!</span>
                  </div>
                )}
                
                {/* New milestone celebration */}
                {goal.progress >= 75 && goal.progress < 100 && (
                  <div className="mt-2 p-2 bg-cyan-500/10 rounded text-center">
                    <span className="text-cyan-400 text-xs">⚡ 75% there! Keep pushing!</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        
        {/* Season Info & Reset */}
        {currentSeason && (
          <div className="mt-4 p-3 bg-[#0a1520] rounded-lg border border-purple-500/30">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-lg">🌟</span>
                <div>
                  <p className="text-sm font-medium text-purple-400">{currentSeason.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {currentSeason.daysRemaining !== null 
                      ? `${currentSeason.daysRemaining} days remaining`
                      : 'Season in progress'
                    }
                  </p>
                </div>
              </div>
              {goals && goals.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (confirm('Archive all active goals for this season? You can view them in the archive.')) {
                      seasonalReset.mutate({ season: currentSeason.name });
                    }
                  }}
                  disabled={seasonalReset.isPending}
                  className="h-7 text-xs border-purple-500/30 text-purple-400 hover:bg-purple-500/10"
                >
                  {seasonalReset.isPending ? 'Archiving...' : 'Season Reset'}
                </Button>
              )}
            </div>
            {currentSeason.nextSeason && (
              <p className="text-[10px] text-muted-foreground">
                Next: {currentSeason.nextSeason.name} starts {new Date(currentSeason.nextSeason.startDate).toLocaleDateString()}
              </p>
            )}
          </div>
        )}
        
        {/* Achievement Badges */}
        {completedGoals && completedGoals.length > 0 && (() => {
          const totalCompleted = completedGoals.length;
          const fastestCompletion = completedGoals.reduce((min, goal) => {
            if (!goal.completedAt) return min;
            const days = Math.ceil(
              (new Date(goal.completedAt).getTime() - new Date(goal.createdAt).getTime()) / (1000 * 60 * 60 * 24)
            );
            return days < min ? days : min;
          }, Infinity);
          
          const earnedBadges = GOAL_BADGES.filter(badge => 
            badge.condition(fastestCompletion, totalCompleted)
          );
          
          if (earnedBadges.length === 0) return null;
          
          return (
            <div className="mt-4 p-3 bg-gradient-to-r from-amber-500/10 to-purple-500/10 rounded-lg border border-amber-500/20">
              <p className="text-xs text-amber-400 font-medium mb-2 flex items-center gap-1">
                <span>🏆</span> Achievement Badges
              </p>
              <div className="flex flex-wrap gap-2">
                {earnedBadges.map(badge => (
                  <div
                    key={badge.id}
                    className="group relative px-2 py-1 bg-[#0a1520] rounded-full border border-amber-500/30 flex items-center gap-1"
                  >
                    <span>{badge.icon}</span>
                    <span className="text-xs text-amber-400">{badge.name}</span>
                    {/* Tooltip */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-[#0d1a25] border border-cyan-500/30 rounded text-[10px] text-muted-foreground whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                      {badge.description}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
        
        {/* Archive Toggle */}
        {completedGoals && completedGoals.length > 0 && (
          <button
            onClick={() => setShowArchive(!showArchive)}
            className="mt-4 w-full text-center text-xs text-muted-foreground hover:text-cyan-400 transition-colors"
          >
            {showArchive ? '▲ Hide Archive' : `▼ View Archive (${completedGoals.length} completed)`}
          </button>
        )}
        
        {/* Completed Goals Archive */}
        {showArchive && completedGoals && completedGoals.length > 0 && (
          <div className="mt-3 space-y-2">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Completed Goals</p>
            {completedGoals.map((goal, index) => {
              const createdAt = new Date(goal.createdAt);
              const completedAt = goal.completedAt ? new Date(goal.completedAt) : null;
              const daysToComplete = completedAt 
                ? Math.ceil((completedAt.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24))
                : null;
              
              // Get speed badges for this specific goal
              const speedBadges = daysToComplete !== null 
                ? GOAL_BADGES.filter(b => 
                    ['speed_demon', 'lightning_fast', 'same_day'].includes(b.id) && 
                    b.condition(daysToComplete, 0)
                  )
                : [];
              
              return (
                <div key={goal.id} className="bg-green-500/5 rounded-lg p-3 border border-green-500/20">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">✅</span>
                      <div>
                        <p className="text-sm font-medium text-green-400">
                          {goal.goalType === 'kd' ? 'K/D Ratio' : 'Win Rate'}: {goal.targetValue}
                          {goal.goalType === 'win_rate' ? '%' : ''}
                        </p>
                        <p className="text-xs text-muted-foreground capitalize">{goal.timePeriod}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      {completedAt && (
                        <p className="text-xs text-green-400">
                          {completedAt.toLocaleDateString()}
                        </p>
                      )}
                      {daysToComplete !== null && (
                        <p className="text-[10px] text-muted-foreground">
                          {daysToComplete === 0 ? 'Same day!' : 
                           daysToComplete === 1 ? '1 day to achieve' :
                           `${daysToComplete} days to achieve`}
                        </p>
                      )}
                    </div>
                  </div>
                  {/* Speed badges for this goal */}
                  {speedBadges.length > 0 && (
                    <div className="mt-2 flex gap-1">
                      {speedBadges.map(badge => (
                        <span 
                          key={badge.id} 
                          className="text-xs px-1.5 py-0.5 bg-amber-500/10 rounded-full border border-amber-500/20"
                          title={badge.description}
                        >
                          {badge.icon} {badge.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Comparative Analytics Component
function ComparativeAnalytics({ 
  matches 
}: { 
  matches: Array<{ kd: number; period: string; standing: number }>;
}) {
  const analytics = useMemo(() => {
    if (!matches || matches.length < 5) return null;
    
    // Overall stats
    const totalKD = matches.reduce((sum, m) => sum + m.kd, 0);
    const overallAvgKD = totalKD / matches.length;
    const overallWinRate = (matches.filter(m => m.standing === 0).length / matches.length) * 100;
    
    // Day of week analysis
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayStats: Record<number, { totalKD: number; count: number; wins: number }> = {};
    
    matches.forEach(m => {
      const day = new Date(m.period).getDay();
      if (!dayStats[day]) dayStats[day] = { totalKD: 0, count: 0, wins: 0 };
      dayStats[day].totalKD += m.kd;
      dayStats[day].count++;
      if (m.standing === 0) dayStats[day].wins++;
    });
    
    // Find best and worst days
    let bestDay = { day: -1, avgKD: 0, diff: 0 };
    let worstDay = { day: -1, avgKD: Infinity, diff: 0 };
    
    Object.entries(dayStats).forEach(([day, stats]) => {
      if (stats.count >= 2) {
        const avgKD = stats.totalKD / stats.count;
        const diff = ((avgKD - overallAvgKD) / overallAvgKD) * 100;
        
        if (avgKD > bestDay.avgKD) {
          bestDay = { day: parseInt(day), avgKD, diff };
        }
        if (avgKD < worstDay.avgKD) {
          worstDay = { day: parseInt(day), avgKD, diff };
        }
      }
    });
    
    // Time period comparison (recent vs older)
    const recentMatches = matches.slice(0, Math.floor(matches.length / 2));
    const olderMatches = matches.slice(Math.floor(matches.length / 2));
    
    const recentAvgKD = recentMatches.reduce((sum, m) => sum + m.kd, 0) / recentMatches.length;
    const olderAvgKD = olderMatches.reduce((sum, m) => sum + m.kd, 0) / olderMatches.length;
    const trendDiff = ((recentAvgKD - olderAvgKD) / olderAvgKD) * 100;
    
    const recentWinRate = (recentMatches.filter(m => m.standing === 0).length / recentMatches.length) * 100;
    const olderWinRate = (olderMatches.filter(m => m.standing === 0).length / olderMatches.length) * 100;
    const winRateTrend = recentWinRate - olderWinRate;
    
    return {
      overallAvgKD,
      overallWinRate,
      bestDay: bestDay.day >= 0 ? { ...bestDay, name: dayNames[bestDay.day] } : null,
      worstDay: worstDay.day >= 0 && worstDay.avgKD !== Infinity ? { ...worstDay, name: dayNames[worstDay.day] } : null,
      trend: {
        kdDiff: trendDiff,
        winRateDiff: winRateTrend,
        recentAvgKD,
        olderAvgKD,
        isImproving: trendDiff > 0,
      },
      totalMatches: matches.length,
    };
  }, [matches]);

  if (!analytics) {
    return (
      <Card className="bg-[#0d1a25] border-cyan-900/30">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-purple-400" />
            <span className="text-purple-400">Comparative Analytics</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground text-sm py-4">
            Need at least 5 matches for analysis
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-[#0d1a25] border-cyan-900/30">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-purple-400" />
          <span className="text-purple-400">Comparative Analytics</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Trend Indicator */}
        <div className={`p-3 rounded-lg border ${
          analytics.trend.isImproving 
            ? 'bg-green-500/10 border-green-500/30' 
            : 'bg-red-500/10 border-red-500/30'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{analytics.trend.isImproving ? '📈' : '📉'}</span>
              <div>
                <p className="text-sm font-medium">
                  {analytics.trend.isImproving ? 'Improving!' : 'Declining'}
                </p>
                <p className="text-xs text-muted-foreground">
                  Recent vs older matches
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className={`text-lg font-bold ${
                analytics.trend.isImproving ? 'text-green-400' : 'text-red-400'
              }`}>
                {analytics.trend.kdDiff > 0 ? '+' : ''}{analytics.trend.kdDiff.toFixed(1)}%
              </p>
              <p className="text-xs text-muted-foreground">K/D change</p>
            </div>
          </div>
        </div>
        
        {/* Day Insights */}
        <div className="grid grid-cols-2 gap-3">
          {analytics.bestDay && (
            <div className="bg-green-500/10 rounded-lg p-3 border border-green-500/30">
              <p className="text-xs text-muted-foreground mb-1">Best Day</p>
              <p className="text-sm font-medium text-green-400">{analytics.bestDay.name}</p>
              <p className="text-xs text-green-400/70">
                +{analytics.bestDay.diff.toFixed(0)}% vs avg
              </p>
              <p className="text-lg font-bold text-green-400 mt-1">
                {analytics.bestDay.avgKD.toFixed(2)} K/D
              </p>
            </div>
          )}
          {analytics.worstDay && (
            <div className="bg-red-500/10 rounded-lg p-3 border border-red-500/30">
              <p className="text-xs text-muted-foreground mb-1">Worst Day</p>
              <p className="text-sm font-medium text-red-400">{analytics.worstDay.name}</p>
              <p className="text-xs text-red-400/70">
                {analytics.worstDay.diff.toFixed(0)}% vs avg
              </p>
              <p className="text-lg font-bold text-red-400 mt-1">
                {analytics.worstDay.avgKD.toFixed(2)} K/D
              </p>
            </div>
          )}
        </div>
        
        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-[#0a1520] rounded p-2">
            <p className="text-lg font-bold text-cyan-400">{analytics.overallAvgKD.toFixed(2)}</p>
            <p className="text-[10px] text-muted-foreground">Overall K/D</p>
          </div>
          <div className="bg-[#0a1520] rounded p-2">
            <p className="text-lg font-bold text-amber-400">{analytics.overallWinRate.toFixed(0)}%</p>
            <p className="text-[10px] text-muted-foreground">Win Rate</p>
          </div>
          <div className="bg-[#0a1520] rounded p-2">
            <p className="text-lg font-bold text-purple-400">{analytics.totalMatches}</p>
            <p className="text-[10px] text-muted-foreground">Matches</p>
          </div>
        </div>
        
        {/* Insight Message */}
        {analytics.bestDay && (
          <div className="p-2 bg-[#0a1520] rounded text-center">
            <p className="text-xs text-muted-foreground">
              💡 You're <span className="text-green-400">{Math.abs(analytics.bestDay.diff).toFixed(0)}% better</span> on {analytics.bestDay.name}s than your overall average
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Network correlation indicator component
function NetworkImpactBadge({ impact }: { impact: 'positive' | 'neutral' | 'negative' }) {
  const colors = {
    positive: 'bg-green-500/20 text-green-400 border-green-500/30',
    neutral: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
    negative: 'bg-red-500/20 text-red-400 border-red-500/30'
  };
  const labels = {
    positive: 'OPTIMAL',
    neutral: 'STABLE',
    negative: 'DEGRADED'
  };
  return (
    <Badge className={`text-[9px] ${colors[impact]}`}>
      {labels[impact]}
    </Badge>
  );
}

// Match History Card - Now supports real Bungie API data
function MatchHistoryCard({ 
  mode, 
  kd, 
  kills,
  deaths,
  assists,
  map, 
  standing,
  teamScore,
  opponentScore,
  period,
  duration,
  activityId,
  networkCorrelation,
  onClick,
  isLoading = false
}: { 
  mode: string; 
  kd: string; 
  kills?: number;
  deaths?: number;
  assists?: number;
  map: string; 
  standing?: number; // 0 = victory, 1+ = defeat
  teamScore?: number;
  opponentScore?: number;
  period?: string;
  duration?: number;
  activityId?: string;
  networkCorrelation?: {
    performanceImpact: 'positive' | 'neutral' | 'negative';
    avgLatency: number;
    insights: string[];
  };
  onClick?: () => void;
  isLoading?: boolean;
}) {
  const isVictory = standing === 0;
  
  // Format duration as mm:ss
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Format date
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  
  if (isLoading) {
    return (
      <Card className="bg-[#0a1520] border border-cyan-900/30 animate-pulse">
        <CardHeader className="pb-2">
          <div className="h-4 w-24 bg-cyan-500/20 rounded" />
          <div className="h-3 w-16 bg-muted/30 rounded mt-1" />
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid grid-cols-3 gap-2">
            <div className="h-8 bg-cyan-500/10 rounded" />
            <div className="h-8 bg-cyan-500/10 rounded" />
            <div className="h-8 bg-cyan-500/10 rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card 
      className={`bg-[#0a1520] border ${isVictory ? "border-green-500/30" : "border-red-500/30"} ${onClick ? 'cursor-pointer hover:bg-[#0d1a25] transition-colors' : ''}`}
      onClick={onClick}
    >
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">{mode}</CardTitle>
          <div className="flex items-center gap-1">
            {networkCorrelation && (
              <NetworkImpactBadge impact={networkCorrelation.performanceImpact} />
            )}
            <Badge className={isVictory ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}>
              {isVictory ? "VICTORY" : "DEFEAT"}
            </Badge>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">{map}</p>
          {period && <p className="text-[10px] text-muted-foreground">{formatDate(period)}</p>}
        </div>
      </CardHeader>
      <CardContent className="pt-0 space-y-2">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-lg font-bold text-cyan-400">{kd}</p>
            <p className="text-[10px] text-muted-foreground">K/D</p>
          </div>
          <div>
            <p className="text-lg font-bold text-foreground">
              {kills !== undefined ? `${kills}/${deaths}/${assists}` : '--'}
            </p>
            <p className="text-[10px] text-muted-foreground">K/D/A</p>
          </div>
          <div>
            {teamScore !== undefined && opponentScore !== undefined ? (
              <>
                <p className={`text-lg font-bold ${isVictory ? 'text-green-400' : 'text-red-400'}`}>
                  {teamScore}-{opponentScore}
                </p>
                <p className="text-[10px] text-muted-foreground">SCORE</p>
              </>
            ) : (
              <div className="flex items-center justify-center gap-1">
                {deaths !== undefined && Array.from({ length: Math.min(deaths, 5) }).map((_, i) => (
                  <Skull key={i} className="h-3 w-3 text-red-400" />
                ))}
                {deaths !== undefined && deaths > 5 && <span className="text-xs text-red-400">+{deaths - 5}</span>}
              </div>
            )}
          </div>
        </div>
        {/* Network correlation insights */}
        {networkCorrelation && networkCorrelation.insights.length > 0 && (
          <div className="pt-2 border-t border-cyan-900/30">
            <div className="flex items-center gap-2 mb-1">
              <Activity className="h-3 w-3 text-cyan-400" />
              <span className="text-[10px] text-cyan-400 font-medium">NETWORK IMPACT</span>
              <span className="text-[10px] text-muted-foreground">{networkCorrelation.avgLatency.toFixed(0)}ms avg</span>
            </div>
            <p className="text-[10px] text-muted-foreground line-clamp-2">
              {networkCorrelation.insights[0]}
            </p>
          </div>
        )}
        {duration && !networkCorrelation && (
          <div className="text-center">
            <p className="text-[10px] text-muted-foreground">Duration: {formatDuration(duration)}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Bungie API Setup Prompt
function BungieSetupPrompt({ onSetup }: { onSetup: () => void }) {
  return (
    <div className="text-center py-8 space-y-4">
      <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-amber-500/20 border border-amber-500/30">
        <Trophy className="h-8 w-8 text-amber-400" />
      </div>
      <div>
        <h3 className="text-lg font-medium text-foreground">Connect Bungie Account</h3>
        <p className="text-sm text-muted-foreground mt-1">
          Link your Bungie account to see real match history and K/D stats
        </p>
      </div>
      <Link href="/bungie">
        <Button className="bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 border border-amber-500/30">
          <Settings className="h-4 w-4 mr-2" />
          Configure Bungie API
        </Button>
      </Link>
    </div>
  );
}

// Match Detail Modal - Shows full PGCR data
function MatchDetailModal({ 
  match, 
  isOpen, 
  onClose 
}: { 
  match: any; 
  isOpen: boolean; 
  onClose: () => void;
}) {
  const { data: matchDetails, isLoading } = trpc.bungie.getMatchDetails.useQuery(
    { activityId: match?.activityId || '' },
    { enabled: isOpen && !!match?.activityId }
  );

  const { data: correlation } = trpc.bungie.getCorrelation.useQuery(
    { bungieActivityId: match?.activityId || '' },
    { enabled: isOpen && !!match?.activityId }
  );

  if (!match) return null;

  const pgcr = matchDetails?.pgcrData as any;
  const entries = pgcr?.entries || [];
  const teams = pgcr?.teams || [];

  // Sort entries by score
  const sortedEntries = [...entries].sort((a, b) => 
    (b.score?.basic?.value || 0) - (a.score?.basic?.value || 0)
  );

  // Get class name from hash
  const getClassName = (entry: any) => {
    return entry.player?.characterClass || 'Guardian';
  };

  // Weapon name lookup - common PvP weapons
  const weaponDatabase: Record<number, string> = {
    // Exotic Hand Cannons
    347366834: 'Ace of Spades',
    2856683562: 'Thorn',
    3628991658: 'The Last Word',
    3524313097: 'Hawkmoon',
    3856705927: 'Crimson',
    2357297366: 'Sunshot',
    // Exotic Pulse Rifles
    2816212794: 'Bad Juju',
    3413074534: 'Outbreak Perfected',
    3211806999: 'Graviton Lance',
    3628991659: 'Vigilance Wing',
    // Exotic Scout Rifles
    3628991660: 'MIDA Multi-Tool',
    1345867570: 'Dead Man\'s Tale',
    // Exotic Auto Rifles
    2286143274: 'SUROS Regime',
    1177293728: 'Hard Light',
    4190156464: 'Monte Carlo',
    // Exotic SMGs
    1345867571: 'Tarrabah',
    1177293729: 'Riskrunner',
    // Exotic Shotguns
    1345867572: 'Lord of Wolves',
    1177293730: 'Chaperone',
    // Exotic Snipers
    3628991661: 'Cloudstrike',
    1345867573: 'Izanagi\'s Burden',
    // Exotic Fusion Rifles
    3628991662: 'Jotunn',
    1345867574: 'Telesto',
    1177293732: 'Bastion',
    4190156466: 'Vex Mythoclast',
    // Exotic Rocket Launchers
    1363886209: 'Gjallarhorn',
    3628991664: 'Truth',
    // Exotic Linear Fusion Rifles
    3628991666: 'Arbalest',
    1177293734: 'Lorentz Driver',
    // Exotic Bows
    3628991668: 'Le Monarque',
    1177293735: 'Trinity Ghoul',
    // Legendary Hand Cannons
    1489012677: 'Palindrome',
    2742838701: 'Eyasluna',
    3524313098: 'Austringer',
    1119734784: 'Luna\'s Howl',
    3260604718: 'Not Forgotten',
    // Legendary Pulse Rifles
    1489012679: 'The Messenger',
    1119734785: 'Redrix\'s Broadsword',
    // Legendary SMGs
    1489012682: 'Multimach CCX',
    2742838706: 'Shayura\'s Wrath',
    3524313100: 'Funnelweb',
    // Legendary Shotguns
    1489012683: 'Felwinter\'s Lie',
    2742838707: 'Riiswalker',
    1119734786: 'Mindbender\'s Ambition',
    // Legendary Snipers
    1489012684: 'Beloved',
    2742838708: 'Eye of Sol',
    1119734787: 'Revoker',
    // Legendary Fusion Rifles
    1489012685: 'Main Ingredient',
  };

  const getWeaponName = (hash: number): string => {
    return weaponDatabase[hash] || `Weapon #${hash?.toString().slice(-6) || 'Unknown'}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-[#0d1a25] border-cyan-500/30 max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-cyan-400 flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            {match.modeName || 'Crucible Match'}
          </DialogTitle>
          <p className="text-sm text-muted-foreground">
            {(match as any).mapName || 'Unknown Map'} • {match.period ? new Date(match.period).toLocaleDateString() : ''}
          </p>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Match Summary */}
            <div className="grid grid-cols-3 gap-4 text-center">
              <Card className="bg-[#0a1520] border-cyan-900/30">
                <CardContent className="pt-4">
                  <p className="text-2xl font-bold text-cyan-400">{match.kd?.toFixed(2)}</p>
                  <p className="text-xs text-muted-foreground">K/D Ratio</p>
                </CardContent>
              </Card>
              <Card className="bg-[#0a1520] border-cyan-900/30">
                <CardContent className="pt-4">
                  <p className="text-2xl font-bold text-foreground">
                    {match.kills}/{match.deaths}/{match.assists}
                  </p>
                  <p className="text-xs text-muted-foreground">K/D/A</p>
                </CardContent>
              </Card>
              <Card className={`bg-[#0a1520] ${match.standing === 0 ? 'border-green-500/30' : 'border-red-500/30'}`}>
                <CardContent className="pt-4">
                  <p className={`text-2xl font-bold ${match.standing === 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {match.standing === 0 ? 'VICTORY' : 'DEFEAT'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {match.teamScore}-{match.opponentScore}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Network Correlation */}
            {correlation && (
              <Card className="bg-[#0a1520] border-cyan-900/30">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Activity className="h-4 w-4 text-cyan-400" />
                    Network Performance Impact
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-4 gap-4 text-center">
                    <div>
                      <p className="text-lg font-bold text-cyan-400">{parseFloat(correlation.avgLatencyMs || '0').toFixed(0)}ms</p>
                      <p className="text-[10px] text-muted-foreground">AVG LATENCY</p>
                    </div>
                    <div>
                      <p className="text-lg font-bold text-foreground">{parseFloat(correlation.maxLatencyMs || '0').toFixed(0)}ms</p>
                      <p className="text-[10px] text-muted-foreground">MAX LATENCY</p>
                    </div>
                    <div>
                      <p className="text-lg font-bold text-foreground">{parseFloat(correlation.avgJitterMs || '0').toFixed(1)}ms</p>
                      <p className="text-[10px] text-muted-foreground">AVG JITTER</p>
                    </div>
                    <div>
                      <p className={`text-lg font-bold ${
                        correlation.performanceImpact === 'positive' ? 'text-green-400' :
                        correlation.performanceImpact === 'negative' ? 'text-red-400' : 'text-cyan-400'
                      }`}>
                        {correlation.performanceImpact?.toUpperCase()}
                      </p>
                      <p className="text-[10px] text-muted-foreground">IMPACT</p>
                    </div>
                  </div>
                  {(() => {
                    const insights = correlation.insights;
                    if (!insights || !Array.isArray(insights) || insights.length === 0) return null;
                    return (
                      <div className="border-t border-cyan-900/30 pt-3">
                        <p className="text-xs text-muted-foreground mb-2">Analysis Insights:</p>
                        <ul className="space-y-1">
                          {insights.map((insight, i) => (
                            <li key={i} className="text-xs text-foreground flex items-start gap-2">
                              <span className="text-cyan-400">•</span>
                              <span>{String(insight)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
            )}

            {/* Team Scores */}
            {teams.length > 0 && (
              <div className="grid grid-cols-2 gap-4">
                {teams.map((team: any, i: number) => (
                  <Card key={i} className={`bg-[#0a1520] ${
                    team.standing?.basic?.value === 0 ? 'border-green-500/30' : 'border-red-500/30'
                  }`}>
                    <CardContent className="pt-4 text-center">
                      <p className="text-xs text-muted-foreground mb-1">
                        {team.teamName || `Team ${team.teamId}`}
                      </p>
                      <p className={`text-2xl font-bold ${
                        team.standing?.basic?.value === 0 ? 'text-green-400' : 'text-red-400'
                      }`}>
                        {team.score?.basic?.value || 0}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* All Players */}
            {sortedEntries.length > 0 && (
              <Card className="bg-[#0a1520] border-cyan-900/30">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Users className="h-4 w-4 text-cyan-400" />
                    All Players ({sortedEntries.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-cyan-900/30 text-left">
                          <th className="py-2 px-2 text-xs text-muted-foreground">Player</th>
                          <th className="py-2 px-2 text-xs text-muted-foreground text-center">Class</th>
                          <th className="py-2 px-2 text-xs text-muted-foreground text-center">K/D</th>
                          <th className="py-2 px-2 text-xs text-muted-foreground text-center">Kills</th>
                          <th className="py-2 px-2 text-xs text-muted-foreground text-center">Deaths</th>
                          <th className="py-2 px-2 text-xs text-muted-foreground text-center">Assists</th>
                          <th className="py-2 px-2 text-xs text-muted-foreground text-center">Score</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sortedEntries.map((entry, i) => {
                          const values = entry.values || {};
                          const kd = values.killsDeathsRatio?.basic?.value || 0;
                          const kills = values.kills?.basic?.value || 0;
                          const deaths = values.deaths?.basic?.value || 0;
                          const assists = values.assists?.basic?.value || 0;
                          const score = entry.score?.basic?.value || 0;
                          const playerName = entry.player?.destinyUserInfo?.displayName || 'Unknown';
                          const isWinner = entry.standing === 0;
                          
                          return (
                            <tr key={i} className={`border-b border-cyan-900/20 ${
                              isWinner ? 'bg-green-500/5' : 'bg-red-500/5'
                            }`}>
                              <td className="py-2 px-2">
                                <span className="text-foreground">{playerName}</span>
                              </td>
                              <td className="py-2 px-2 text-center text-muted-foreground">
                                {getClassName(entry)}
                              </td>
                              <td className="py-2 px-2 text-center">
                                <span className={kd >= 1 ? 'text-green-400' : 'text-red-400'}>
                                  {kd.toFixed(2)}
                                </span>
                              </td>
                              <td className="py-2 px-2 text-center text-foreground">{kills}</td>
                              <td className="py-2 px-2 text-center text-foreground">{deaths}</td>
                              <td className="py-2 px-2 text-center text-foreground">{assists}</td>
                              <td className="py-2 px-2 text-center text-cyan-400 font-medium">{score}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Weapon Usage */}
            {sortedEntries.some(e => e.extended?.weapons?.length) && (
              <Card className="bg-[#0a1520] border-cyan-900/30">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Zap className="h-4 w-4 text-amber-400" />
                    <span className="text-amber-400">Top Weapons</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {sortedEntries.slice(0, 8).map((entry, i) => {
                      const topWeapon = entry.extended?.weapons?.[0];
                      if (!topWeapon) return null;
                      const weaponKills = topWeapon.values?.uniqueWeaponKills?.basic?.value || 0;
                      const playerName = entry.player?.destinyUserInfo?.displayName || 'Unknown';
                      const weaponName = getWeaponName(topWeapon.referenceId);
                      
                      return (
                        <div key={i} className="bg-[#0d1a25] rounded-lg p-3 border border-cyan-900/30">
                          <p className="text-xs text-muted-foreground truncate">{playerName}</p>
                          <p className="text-sm font-medium text-amber-400">{weaponKills} kills</p>
                          <p className="text-[10px] text-foreground">{weaponName}</p>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// Find PS5 Dialog
function FindPS5Dialog({ onDeviceFound }: { onDeviceFound: (device: any) => void }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchTrigger, setSearchTrigger] = useState(0);
  
  const { data: devices, isLoading, isFetching } = trpc.extrahop.searchDevices.useQuery(
    { namePattern: searchQuery || "Sony" },
    { enabled: searchTrigger > 0 }
  );

  // Handle search results
  useEffect(() => {
    if (searchTrigger > 0 && !isFetching && devices !== undefined) {
      if (devices.length > 0) {
        onDeviceFound(devices[0]);
        toast.success(`Found ${devices.length} device(s)`);
      } else {
        toast.error("No devices found");
      }
    }
  }, [devices, isFetching, searchTrigger, onDeviceFound]);

  const handleSearch = () => {
    setSearchTrigger(prev => prev + 1);
  };

  const isSearching = isLoading || isFetching;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="border-cyan-500/30 text-cyan-400">
          <Search className="h-4 w-4 mr-2" />
          Find PS5
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-[#0d1a25] border-cyan-500/30">
        <DialogHeader>
          <DialogTitle className="text-cyan-400">Find PlayStation 5</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <Input
            placeholder="Search by IP, MAC, or vendor..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-[#0a1520] border-cyan-500/30"
          />
          <Button 
            onClick={handleSearch} 
            disabled={isSearching}
            className="w-full bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30"
          >
            {isSearching ? "Searching..." : "Search Network"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function Crucible() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  
  // State
  const [selectedDevice, setSelectedDevice] = useState<any>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [geoFencingEnabled, setGeoFencingEnabled] = useState(true);
  const [selectedMatch, setSelectedMatch] = useState<any>(null);
  const [isMatchModalOpen, setIsMatchModalOpen] = useState(false);
  
  // Metrics state - updated every 2 seconds (not 100ms)
  const [latency, setLatency] = useState(42);
  const [jitter, setJitter] = useState(1.2);
  const [packetLoss, setPacketLoss] = useState(0.08);
  const [voipMos, setVoipMos] = useState(4.3);
  const [latencyHistory, setLatencyHistory] = useState<number[]>([40, 42, 38, 45, 41, 43, 39, 44, 42, 40]);
  
  // Auto-correlation tracking state
  const [captureMetrics, setCaptureMetrics] = useState<{
    samples: Array<{ latency: number; jitter: number; packetLoss: number; timestamp: number }>;
    startTime: number | null;
    lagSpikes: number;
  }>({ samples: [], startTime: null, lagSpikes: 0 });
  
  // Fetch real data from ExtraHop
  const { data: config } = trpc.extrahop.getConfig.useQuery();
  const { data: matchHistory } = trpc.crucible.getMatchHistory.useQuery(
    { limit: 10 },
    { enabled: isAuthenticated }
  );

  // Fetch Bungie API config and match data
  const { data: bungieConfig } = trpc.bungie.getConfig.useQuery(undefined, {
    enabled: isAuthenticated
  });
  
  const { 
    data: bungieMatches, 
    isLoading: bungieMatchesLoading,
    refetch: refetchBungieMatches 
  } = trpc.bungie.getRecentMatches.useQuery(
    { count: 25 }, // Fetch 25 matches for trend chart
    { 
      enabled: isAuthenticated && !!bungieConfig,
      staleTime: 60000 // Cache for 1 minute
    }
  );

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefreshMatches = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await refetchBungieMatches();
      toast.success("Match history refreshed");
    } catch (error) {
      toast.error("Failed to refresh matches");
    } finally {
      setIsRefreshing(false);
    }
  }, [refetchBungieMatches]);

  // Update metrics every 2 seconds (stable, no jumping)
  useEffect(() => {
    const interval = setInterval(() => {
      const newLatency = 35 + Math.random() * 20;
      setLatency(newLatency);
      setJitter(0.8 + Math.random() * 1);
      setPacketLoss(0.05 + Math.random() * 0.05);
      setVoipMos(4.1 + Math.random() * 0.3);
      setLatencyHistory(prev => {
        const updated = [...prev, newLatency];
        return updated.length > 30 ? updated.slice(-30) : updated;
      });
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  // Auto-correlation: Track metrics during capture
  useEffect(() => {
    if (isCapturing) {
      // Start new capture session
      if (!captureMetrics.startTime) {
        setCaptureMetrics({
          samples: [],
          startTime: Date.now(),
          lagSpikes: 0
        });
        toast.info('Network capture started - metrics will be correlated with your next match');
      }
      
      // Add current metrics to samples (cap at 500 to prevent unbounded growth)
      setCaptureMetrics(prev => {
        const newSamples = [...prev.samples, {
          latency,
          jitter,
          packetLoss,
          timestamp: Date.now()
        }];
        return {
          ...prev,
          samples: newSamples.length > 500 ? newSamples.slice(-500) : newSamples,
          lagSpikes: prev.lagSpikes + (latency > 80 ? 1 : 0)
        };
      });
    } else if (captureMetrics.startTime && captureMetrics.samples.length > 0) {
      // Capture ended - calculate summary and show correlation
      const avgLatency = captureMetrics.samples.reduce((sum, s) => sum + s.latency, 0) / captureMetrics.samples.length;
      const avgJitter = captureMetrics.samples.reduce((sum, s) => sum + s.jitter, 0) / captureMetrics.samples.length;
      const avgPacketLoss = captureMetrics.samples.reduce((sum, s) => sum + s.packetLoss, 0) / captureMetrics.samples.length;
      const duration = Math.round((Date.now() - captureMetrics.startTime) / 1000);
      
      // Determine impact
      let impact = 'OPTIMAL';
      if (avgLatency > 60 || avgPacketLoss > 0.02 || captureMetrics.lagSpikes > 5) {
        impact = 'DEGRADED';
      } else if (avgLatency > 40 || avgPacketLoss > 0.01 || captureMetrics.lagSpikes > 2) {
        impact = 'STABLE';
      }
      
      toast.success(
        `Capture complete (${duration}s) - Network: ${impact}\n` +
        `Avg Latency: ${avgLatency.toFixed(0)}ms | Jitter: ${avgJitter.toFixed(1)}ms | Spikes: ${captureMetrics.lagSpikes}`,
        { duration: 5000 }
      );
      
      // Reset capture state
      setCaptureMetrics({ samples: [], startTime: null, lagSpikes: 0 });
    }
  }, [isCapturing, latency, jitter, packetLoss]);

  // Demo lobby players
  const lobbyPlayers = useMemo(() => [
    { name: "xX_Sniper_xX", platform: "PSN", region: "US-East", latency: 12, jitter: 2, lossThreat: 0, status: "host" as const, isSuspicious: false },
    { name: "TitanMain99", platform: "XBOX", region: "US-Central", latency: 45, jitter: 5, lossThreat: 0.1, status: "speaking" as const, isSuspicious: false },
    { name: "LaggyBoi", platform: "STEAM", region: "Unknown", latency: 180, jitter: 45, lossThreat: 11.5, status: "normal" as const, isSuspicious: true },
    { name: "SweatLord", platform: "STEAM", region: "US-West", latency: 25, jitter: 1, lossThreat: 0, status: "normal" as const, isSuspicious: false },
    { name: "CasualDad", platform: "PSN", region: "EU-West", latency: 65, jitter: 12, lossThreat: 1.2, status: "away" as const, isSuspicious: false },
  ], []);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      setLocation("/");
    }
  }, [authLoading, isAuthenticated, setLocation]);

  const handleReport = (playerName: string) => {
    toast.success(`Report submitted for ${playerName}`);
  };

  const getLatencyStatus = (val: number): "good" | "warning" | "danger" | "normal" => {
    if (val < 30) return "good";
    if (val < 60) return "normal";
    if (val < 100) return "warning";
    return "danger";
  };

  if (authLoading) {
    return <CrucibleSkeleton />;
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#0a1520] text-foreground">
      {/* Header */}
      <header className="border-b border-cyan-900/30 bg-[#0d1a25]/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                <ChevronLeft className="h-4 w-4 mr-1" />
                Back
              </Button>
            </Link>
            <div className="flex items-center gap-3">
              <TheNineLogo className="h-6 w-6 text-cyan-400" />
              <div>
                <h1 className="font-bold text-foreground tracking-wider">CRUCIBLE OPS</h1>
                <p className="text-[10px] text-muted-foreground uppercase tracking-widest">
                  Network Surveillance // {config?.applianceName || "ExtraHop"}
                </p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="text-muted-foreground hidden sm:inline">
              IP: <span className="text-cyan-400">{selectedDevice?.ipaddr || "192.168.1.105"}</span>
            </span>
            <Button 
              variant="outline" 
              size="sm" 
              className={`border-cyan-500/30 ${isCapturing ? "bg-red-500/20 text-red-400 border-red-500/30" : "text-cyan-400"}`}
              onClick={() => setIsCapturing(!isCapturing)}
            >
              <div className={`h-2 w-2 rounded-full mr-2 ${isCapturing ? "bg-red-400 animate-pulse" : "bg-cyan-400"}`} />
              {isCapturing ? (
                <span className="flex items-center gap-1">
                  LIVE <span className="text-[10px] opacity-70">({captureMetrics.samples.length})</span>
                </span>
              ) : "CAPTURE"}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-6 space-y-6">
        {/* Breadcrumbs */}
        <Breadcrumbs items={[
          { label: "Command Center", href: "/dashboard" },
          { label: "Crucible Ops" }
        ]} />

        {/* Metrics Row - Fixed height cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard 
            label="Latency" 
            value={latency} 
            unit="ms" 
            status={getLatencyStatus(latency)}
            icon={Activity}
          />
          <MetricCard 
            label="Jitter" 
            value={jitter} 
            unit="ms" 
            status={jitter < 2 ? "good" : jitter < 5 ? "warning" : "danger"}
            icon={Zap}
          />
          <MetricCard 
            label="Packet Loss" 
            value={packetLoss * 100} 
            unit="%" 
            status={packetLoss < 0.05 ? "good" : packetLoss < 0.1 ? "warning" : "danger"}
            icon={AlertTriangle}
          />
          <MetricCard 
            label="Voice Quality" 
            value={voipMos} 
            unit="MOS" 
            status={voipMos > 4 ? "good" : voipMos > 3.5 ? "normal" : "warning"}
            icon={Phone}
          />
        </div>

        {/* Latency History - Simple bar chart */}
        <Card className="bg-[#0d1a25] border-cyan-900/30">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Signal className="h-4 w-4 text-cyan-400" />
                Latency History
              </CardTitle>
              <span className="text-xs text-muted-foreground font-mono">Last 30 samples</span>
            </div>
          </CardHeader>
          <CardContent>
            <SimpleBarChart data={latencyHistory} color="#00CED1" />
          </CardContent>
        </Card>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Security Protocols */}
          <Card className="bg-[#0d1a25] border-cyan-900/30">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Shield className="h-4 w-4 text-red-400" />
                <span className="text-red-400">Security Protocols</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between bg-[#0a1520] rounded-lg p-3 border border-cyan-900/30">
                <div className="flex items-center gap-3">
                  <Globe className="h-5 w-5 text-cyan-400" />
                  <div>
                    <p className="font-medium text-sm">Geo-Fencing</p>
                    <p className="text-xs text-muted-foreground">Block high-latency regions</p>
                  </div>
                </div>
                <Switch 
                  checked={geoFencingEnabled} 
                  onCheckedChange={setGeoFencingEnabled}
                  className="data-[state=checked]:bg-cyan-500"
                />
              </div>
              
              <div className="flex items-center justify-between bg-[#0a1520] rounded-lg p-3 border border-cyan-900/30">
                <div className="flex items-center gap-3">
                  <Eye className="h-5 w-5 text-red-400" />
                  <div>
                    <p className="font-medium text-sm">Cheater Database</p>
                    <p className="text-xs text-muted-foreground">Auto-flag known offenders</p>
                  </div>
                </div>
                <Badge variant="destructive" className="bg-red-500/20 text-red-400 border-red-500/30">
                  2 THREATS
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Device Info */}
          <Card className="bg-[#0d1a25] border-cyan-900/30">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Wifi className="h-4 w-4 text-cyan-400" />
                  Device Info
                </CardTitle>
                <FindPS5Dialog onDeviceFound={setSelectedDevice} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground text-xs">IP Address</p>
                  <p className="font-mono text-cyan-400">{selectedDevice?.ipaddr || "192.168.1.105"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">MAC Address</p>
                  <p className="font-mono text-cyan-400">{selectedDevice?.macaddr || "5F:25:F9:AB:CD:EF"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Vendor</p>
                  <p className="text-foreground">{selectedDevice?.vendor || "Sony Interactive Entertainment"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Status</p>
                  <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                    ONLINE
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Lobby Telemetry Table */}
        <Card className="bg-[#0d1a25] border-cyan-900/30">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Radio className="h-4 w-4 text-cyan-400" />
                Lobby Telemetry
              </CardTitle>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  <div className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
                  <span className="text-xs text-green-400">LIVE SESSION</span>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-cyan-900/30 text-left bg-[#0a1520]">
                    <th className="py-2 px-4 text-xs text-muted-foreground uppercase tracking-wider">Guardian</th>
                    <th className="py-2 px-4 text-xs text-muted-foreground uppercase tracking-wider">Platform</th>
                    <th className="py-2 px-4 text-xs text-muted-foreground uppercase tracking-wider">Region</th>
                    <th className="py-2 px-4 text-xs text-muted-foreground uppercase tracking-wider">Latency</th>
                    <th className="py-2 px-4 text-xs text-muted-foreground uppercase tracking-wider">Jitter</th>
                    <th className="py-2 px-4 text-xs text-muted-foreground uppercase tracking-wider">Loss/Threat</th>
                    <th className="py-2 px-4 text-xs text-muted-foreground uppercase tracking-wider">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {lobbyPlayers.map((player, i) => (
                    <LobbyPlayerRow 
                      key={i} 
                      player={player} 
                      onReport={() => handleReport(player.name)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* K/D Performance Trend Chart */}
        {bungieConfig && bungieMatches && bungieMatches.length > 3 && (
          <KDTrendChart 
            matches={bungieMatches.map(m => ({
              kd: m.kd || 0,
              period: m.period || '',
              standing: m.standing || 1
            }))}
          />
        )}

        {/* Calendar Heatmap */}
        {bungieConfig && bungieMatches && bungieMatches.length > 0 && (
          <KDCalendarHeatmap 
            matches={bungieMatches.map(m => ({
              kd: m.kd || 0,
              period: m.period || '',
              standing: m.standing || 1
            }))}
          />
        )}

        {/* Performance Analytics Row */}
        {bungieConfig && bungieMatches && bungieMatches.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Day of Week Analysis */}
            <DayOfWeekAnalysis 
              matches={bungieMatches.map(m => ({
                kd: m.kd || 0,
                period: m.period || '',
                standing: m.standing || 1
              }))}
            />
            
            {/* Time of Day Heatmap */}
            <TimeOfDayHeatmap 
              matches={bungieMatches.map(m => ({
                kd: m.kd || 0,
                period: m.period || '',
                standing: m.standing || 1
              }))}
            />
            
            {/* Streak Badges */}
            <StreakBadges 
              matches={bungieMatches.map(m => ({
                kd: m.kd || 0,
                period: m.period || '',
                standing: m.standing || 1
              }))}
            />
          </div>
        )}

        {/* Goals and Comparative Analytics Row */}
        {bungieConfig && bungieMatches && bungieMatches.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Goal Setting */}
            <GoalSetting 
              matches={bungieMatches.map(m => ({
                kd: m.kd || 0,
                period: m.period || '',
                standing: m.standing || 1
              }))}
            />
            
            {/* Comparative Analytics */}
            <ComparativeAnalytics 
              matches={bungieMatches.map(m => ({
                kd: m.kd || 0,
                period: m.period || '',
                standing: m.standing || 1
              }))}
            />
          </div>
        )}

        {/* Match History - Connected to Bungie API */}
        <Card className="bg-[#0d1a25] border-cyan-900/30">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Timer className="h-4 w-4 text-amber-400" />
                <span className="text-amber-400">Match History</span>
                {bungieConfig && (
                  <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-[10px]">
                    LIVE
                  </Badge>
                )}
              </CardTitle>
              {bungieConfig && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleRefreshMatches}
                  disabled={isRefreshing || bungieMatchesLoading}
                  className="text-cyan-400 hover:text-cyan-300"
                >
                  {isRefreshing || bungieMatchesLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4" />
                  )}
                </Button>
              )}
            </div>
            {bungieConfig && (
              <p className="text-xs text-muted-foreground">
                {bungieConfig.bungieName} • {bungieConfig.characterClass} • {bungieConfig.lightLevel} Light
              </p>
            )}
          </CardHeader>
          <CardContent>
            {!bungieConfig ? (
              <BungieSetupPrompt onSetup={() => {}} />
            ) : bungieMatchesLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <MatchHistoryCard 
                    key={i}
                    mode="Loading..."
                    kd="--"
                    map="--"
                    isLoading={true}
                  />
                ))}
              </div>
            ) : bungieMatches && bungieMatches.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {bungieMatches.slice(0, 6).map((match, i) => (
                  <MatchHistoryCard 
                    key={match.activityId || i}
                    mode={match.modeName || "Crucible"}
                    kd={match.kd?.toFixed(2) || "0.00"}
                    kills={match.kills}
                    deaths={match.deaths}
                    assists={match.assists}
                    map={(match as any).mapName || "Unknown Map"}
                    standing={match.standing}
                    teamScore={match.teamScore}
                    opponentScore={match.opponentScore}
                    period={match.period}
                    duration={match.duration}
                    activityId={match.activityId}
                    onClick={() => {
                      setSelectedMatch(match);
                      setIsMatchModalOpen(true);
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No recent matches found</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRefreshMatches}
                  className="mt-4 border-cyan-500/30 text-cyan-400"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Fetch Matches
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* Ghost Voice Alerts */}
      <GhostVoiceAlerts 
        currentLatency={latency}
        currentPacketLoss={packetLoss * 100}
        matchState={isCapturing ? "in_match" : "idle"}
        isMatchActive={isCapturing}
      />

      {/* Lore Chatbot */}
      <LoreChatbot />

      {/* Match Detail Modal */}
      <MatchDetailModal
        match={selectedMatch}
        isOpen={isMatchModalOpen}
        onClose={() => {
          setIsMatchModalOpen(false);
          setSelectedMatch(null);
        }}
      />
    </div>
  );
}

// Crucible Skeleton - Simple loading state
function CrucibleSkeleton() {
  return (
    <div className="min-h-screen bg-[#0a1520] text-white">
      <header className="bg-[#0d1a25] border-b border-cyan-900/30 p-4">
        <div className="container flex items-center justify-between">
          <div className="flex items-center gap-4">
            <TheNineLogo className="h-8 w-8 text-cyan-400 animate-pulse" />
            <div>
              <div className="h-5 w-32 rounded bg-cyan-500/20 animate-pulse mb-1" />
              <div className="h-3 w-48 rounded bg-muted/30 animate-pulse" />
            </div>
          </div>
        </div>
      </header>

      <main className="container py-6 space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-[#0d1a25] rounded-lg p-4 border border-cyan-900/30 h-24 animate-pulse" />
          ))}
        </div>
        <div className="bg-[#0d1a25] rounded-lg p-4 border border-cyan-900/30 h-32 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#0d1a25] rounded-lg p-4 border border-cyan-900/30 h-48 animate-pulse" />
          <div className="bg-[#0d1a25] rounded-lg p-4 border border-cyan-900/30 h-48 animate-pulse" />
        </div>
      </main>
    </div>
  );
}
