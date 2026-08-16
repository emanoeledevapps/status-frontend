"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { 
  ArrowLeft,
  Server, 
  Cpu, 
  HardDrive, 
  MemoryStick, 
  Activity, 
  Power, 
  PowerOff,
  Globe,
  Tag,
  Clock,
  AlertCircle
} from "lucide-react";
import { AreaChart, Area, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";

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
  created_at: string;
}

export default function DropletDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  
  const [droplet, setDroplet] = useState<Droplet | null>(null);
  const [metrics, setMetrics] = useState<{ cpu: any[]; memory: any[] }>({ cpu: [], memory: [] });
  const [loading, setLoading] = useState(true);

  // Load Data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const dropRes = await fetch('/api/droplets');
        const dropData = await dropRes.json();
        const found = dropData.droplets?.find((d: any) => d.id.toString() === id);
        if (found) setDroplet(found);

        const metRes = await fetch(`/api/metrics?dropletId=${id}`);
        const metData = await metRes.json();
        if (metRes.ok) {
          setMetrics(metData.metrics);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950 text-white">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-blue-500"></div>
      </div>
    );
  }

  if (!droplet) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-white gap-4">
        <AlertCircle className="w-12 h-12 text-rose-500" />
        <h2 className="text-2xl font-bold">Droplet Not Found</h2>
        <button onClick={() => router.push('/dashboard')} className="px-4 py-2 bg-blue-600 rounded-lg hover:bg-blue-500 transition">Go Back</button>
      </div>
    );
  }

  const isActive = droplet.status === "active";
  const latestCpu = metrics.cpu.length > 0 ? metrics.cpu[metrics.cpu.length - 1].value : 0;
  const latestMem = metrics.memory.length > 0 ? metrics.memory[metrics.memory.length - 1].value : 0;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-8 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        
        {/* Navigation / Header */}
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="p-2 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-800 transition-colors">
            <ArrowLeft className="w-5 h-5 text-slate-400" />
          </Link>
          <div className="flex-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
              {droplet.name}
              <div className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase border ${
                isActive ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-rose-500/10 text-rose-400 border-rose-500/20"
              }`}>
                {isActive ? "Active" : "Offline"}
              </div>
            </h1>
          </div>
        </div>

        {/* Specs Overview */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800 flex items-center gap-4">
            <div className="p-3 bg-blue-500/10 rounded-xl"><Globe className="w-5 h-5 text-blue-400" /></div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Region & IP</p>
              <p className="font-semibold">{droplet.region} <span className="text-slate-400 text-xs ml-1">({droplet.ip})</span></p>
            </div>
          </div>
          <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800 flex items-center gap-4">
            <div className="p-3 bg-indigo-500/10 rounded-xl"><Cpu className="w-5 h-5 text-indigo-400" /></div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Processor</p>
              <p className="font-semibold">{droplet.vcpus} vCPU Core(s)</p>
            </div>
          </div>
          <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800 flex items-center gap-4">
            <div className="p-3 bg-purple-500/10 rounded-xl"><MemoryStick className="w-5 h-5 text-purple-400" /></div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Memory</p>
              <p className="font-semibold">{droplet.memory / 1024} GB RAM</p>
            </div>
          </div>
          <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800 flex items-center gap-4">
            <div className="p-3 bg-sky-500/10 rounded-xl"><HardDrive className="w-5 h-5 text-sky-400" /></div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Storage</p>
              <p className="font-semibold">{droplet.disk} GB SSD</p>
            </div>
          </div>
        </div>

        {/* Detailed Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4">
          
          {/* CPU Chart Panel */}
          <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 blur-3xl"></div>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2">
                  <Activity className="w-5 h-5 text-blue-400" /> CPU Usage History
                </h3>
                <p className="text-xs text-slate-500">Real-time load average</p>
              </div>
              <div className="text-2xl font-black text-blue-400">{latestCpu}%</div>
            </div>
            
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metrics.cpu} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="cpuGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="time" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} domain={[0, 100]} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }}
                    itemStyle={{ color: '#3b82f6', fontWeight: 'bold' }}
                  />
                  <Area type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#cpuGradient)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* RAM Chart Panel */}
          <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/5 blur-3xl"></div>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2">
                  <MemoryStick className="w-5 h-5 text-purple-400" /> RAM Usage History
                </h3>
                <p className="text-xs text-slate-500">Percentage of total memory</p>
              </div>
              <div className="text-2xl font-black text-purple-400">{latestMem}%</div>
            </div>
            
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metrics.memory} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="memGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="time" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} domain={[0, 100]} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }}
                    itemStyle={{ color: '#a855f7', fontWeight: 'bold' }}
                  />
                  <Area type="monotone" dataKey="value" stroke="#a855f7" strokeWidth={3} fillOpacity={1} fill="url(#memGradient)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>

      </div>
    </main>
  );
}
