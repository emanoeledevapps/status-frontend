"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { 
  Server, 
  Cpu, 
  HardDrive, 
  MemoryStick, 
  Activity, 
  Power, 
  PowerOff,
  Globe,
  Tag,
  AlertCircle,
  ArrowRight
} from "lucide-react";
import { AreaChart, Area, ResponsiveContainer, Tooltip } from "recharts";

interface Droplet {
  id: number;
  name: string;
  memory: number;
  vcpus: number;
  disk: number;
  status: string;
  region: string;
  ip: string;
  tags: string[];
}

// Sub-componente para o Card
function DropletCard({ droplet }: { droplet: Droplet }) {
  const [metrics, setMetrics] = useState<{ cpu: any[]; memory: any[] }>({ cpu: [], memory: [] });
  const [loading, setLoading] = useState(true);
  const isActive = droplet.status === "active";

  useEffect(() => {
    let isMounted = true;
    const fetchMetrics = async () => {
      try {
        const res = await fetch(`/api/metrics?dropletId=${droplet.id}`);
        const data = await res.json();
        if (res.ok && isMounted) {
          setMetrics(data.metrics || { cpu: [], memory: [] });
        }
      } catch (err) {
        console.error("Failed to fetch metrics", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchMetrics();
    const interval = setInterval(fetchMetrics, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [droplet.id]);

  const latestCpu = metrics.cpu.length > 0 ? metrics.cpu[metrics.cpu.length - 1].value : 0;
  const latestMem = metrics.memory.length > 0 ? metrics.memory[metrics.memory.length - 1].value : 0;

  return (
    <Link href={`/droplets/${droplet.id}`}>
      <div className="group relative bg-slate-900/60 backdrop-blur-md border border-slate-800 hover:border-slate-700 rounded-3xl p-5 sm:p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-blue-900/20 overflow-hidden flex flex-col h-full cursor-pointer">
        {/* Glow */}
        <div className={`absolute -inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-500 blur-2xl ${isActive ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>

        {/* Header Compacto */}
        <div className="relative z-10 flex justify-between items-start mb-4">
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-100 group-hover:text-blue-300 transition-colors flex items-center gap-2">
              {droplet.name}
            </h3>
            <div className="flex items-center gap-2 text-slate-400 text-xs mt-1">
              <Globe className="w-3.5 h-3.5" />
              <span>{droplet.region}</span>
              <span className="text-slate-600">•</span>
              <span className="font-mono bg-slate-800/80 px-1.5 py-0.5 rounded text-slate-300">
                {droplet.ip}
              </span>
            </div>
          </div>
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border backdrop-blur-md ${
            isActive ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-rose-500/10 text-rose-400 border-rose-500/20"
          }`}>
            {isActive ? <Power className="w-3 h-3" /> : <PowerOff className="w-3 h-3" />}
            {isActive ? "ON" : "OFF"}
          </div>
        </div>

        {/* Real-time Charts (CPU and RAM Side-by-Side) */}
        <div className="relative z-10 grid grid-cols-2 gap-3 mb-4">
          {/* CPU Box */}
          <div className="h-20 bg-slate-950/40 rounded-lg overflow-hidden border border-slate-800/50 relative">
            <div className="absolute top-1.5 left-2 text-[10px] font-semibold text-slate-400 flex items-center gap-1 z-10">
              <Cpu className="w-3 h-3 text-blue-400" /> CPU 
              <span className="text-slate-200">{latestCpu}%</span>
            </div>
            {loading && metrics.cpu.length === 0 ? null : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metrics.cpu} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id={`cpu_${droplet.id}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <Tooltip cursor={false} content={<></>} />
                  <Area type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={1.5} fillOpacity={1} fill={`url(#cpu_${droplet.id})`} isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* RAM Box */}
          <div className="h-20 bg-slate-950/40 rounded-lg overflow-hidden border border-slate-800/50 relative">
            <div className="absolute top-1.5 left-2 text-[10px] font-semibold text-slate-400 flex items-center gap-1 z-10">
              <MemoryStick className="w-3 h-3 text-purple-400" /> RAM 
              <span className="text-slate-200">{latestMem}%</span>
            </div>
            {loading && metrics.memory.length === 0 ? null : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metrics.memory} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id={`mem_${droplet.id}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#a855f7" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <Tooltip cursor={false} content={<></>} />
                  <Area type="monotone" dataKey="value" stroke="#a855f7" strokeWidth={1.5} fillOpacity={1} fill={`url(#mem_${droplet.id})`} isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Specs Minimal Footer */}
        <div className="relative z-10 flex items-center justify-between mt-auto border-t border-slate-800 pt-3">
          <div className="flex flex-wrap gap-2 sm:gap-3 text-[10px] text-slate-400 uppercase tracking-wider font-medium">
            <span className="flex items-center gap-1"><Cpu className="w-3 h-3 text-slate-500" /> {droplet.vcpus} vCPU</span>
            <span className="flex items-center gap-1"><MemoryStick className="w-3 h-3 text-slate-500" /> {droplet.memory / 1024} GB</span>
            <span className="flex items-center gap-1"><HardDrive className="w-3 h-3 text-slate-500" /> {droplet.disk} GB</span>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-blue-400 transition-colors transform group-hover:translate-x-1" />
        </div>
      </div>
    </Link>
  );
}

export default function DashboardPage() {
  const [droplets, setDroplets] = useState<Droplet[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMocked, setIsMocked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/droplets");
      const data = await res.json();
      
      if (res.ok) {
        setDroplets(data.droplets || []);
        setIsMocked(data.mocked || false);
        setError(null);
      } else {
        setError(data.error || "Failed to load droplets");
      }
    } catch (err) {
      console.error("Error fetching data:", err);
      setError("Network error occurred");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, []);

  if (loading && droplets.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950 text-white">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const totalDroplets = droplets.length;
  const activeDroplets = droplets.filter((d) => d.status === "active").length;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-8 font-sans selection:bg-blue-500/30">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 bg-white/5 backdrop-blur-xl border border-white/10 p-6 sm:p-8 rounded-3xl shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>
          
          <div className="relative z-10 space-y-2">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-500/20 rounded-xl border border-blue-500/30 text-blue-400">
                <Server className="w-6 h-6" />
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-br from-white to-slate-400 bg-clip-text text-transparent">
                Infrastructure
              </h1>
            </div>
            <p className="text-slate-400 text-sm font-medium">Monitoring DigitalOcean Droplets in real-time.</p>
          </div>

          <div className="relative z-10 flex flex-col items-end gap-3 w-full md:w-auto">
            <div className="flex items-center gap-3 bg-slate-900/80 px-4 py-2.5 rounded-xl border border-slate-700">
              <span className="relative flex h-3 w-3">
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.8)]"></span>
              </span>
              <span className="text-sm font-semibold text-slate-200">
                {activeDroplets} / {totalDroplets} Active
              </span>
            </div>
            {isMocked && (
              <div className="flex items-center gap-2 text-xs text-amber-400/80 bg-amber-400/10 px-3 py-1.5 rounded-lg border border-amber-400/20">
                <AlertCircle className="w-3 h-3" /> Demo Mode
              </div>
            )}
          </div>
        </header>

        {error && (
          <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 px-4 py-3 rounded-xl flex items-center gap-3">
            <AlertCircle className="w-5 h-5" />
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Droplets Grid */}
        <section>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {droplets.map((droplet) => (
              <DropletCard key={droplet.id} droplet={droplet} />
            ))}
          </div>
        </section>

      </div>
    </main>
  );
}
