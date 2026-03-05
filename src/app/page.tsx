"use client";

import { useEffect, useState } from "react";

interface Api {
  id: string;
  name: string;
  url: string;
  active: boolean;
}

interface Log {
  id: string;
  apiId: string;
  status: number;
  responseTime: number;
  success: boolean;
  error?: string;
  createdAt: string;
  api: Api;
}

export default function StatusPage() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [apis, setApis] = useState<Api[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [logsRes, apisRes] = await Promise.all([
        fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/logs`),
        fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/apis`),
      ]);
      const logsData = await logsRes.json();
      const apisData = await apisRes.json();
      setLogs(logsData);
      setApis(apisData);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900 text-white">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto">
        <header className="mb-8 sm:mb-12 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
              API Status Monitor
            </h1>
            <p className="text-sm sm:text-base text-slate-400 mt-1 sm:mt-2">
              Real-time monitoring and historical logs
            </p>
          </div>
          <div className="px-3 py-1.5 sm:px-4 sm:py-2 bg-slate-900 rounded-lg border border-slate-800 flex items-center gap-2">
            <span className="relative flex h-2 w-2 sm:h-3 sm:w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 sm:h-3 sm:w-3 bg-emerald-500"></span>
            </span>
            <span className="text-xs sm:text-sm font-medium">Live Updates</span>
          </div>
        </header>

        {/* Current Status Cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-8 sm:mb-12">
          {apis.map((api) => {
            const apiLogs = logs
              .filter((l) => l.apiId === api.id)
              .slice(0, 20)
              .reverse();
            const lastLog = apiLogs[apiLogs.length - 1];
            const isUp = lastLog?.success ?? true;

            // Uptime calculation based on the visible 20 points
            const successCount = apiLogs.filter((log) => log.success).length;
            const uptimePercentage =
              apiLogs.length > 0
                ? ((successCount / apiLogs.length) * 100).toFixed(1)
                : "100.0";

            return (
              <div
                key={api.id}
                className="p-5 sm:p-6 bg-slate-900 rounded-xl border border-slate-800 shadow-xl flex flex-col h-full"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="overflow-hidden pr-2">
                    <h3 className="text-lg sm:text-xl font-bold truncate">
                      {api.name}
                    </h3>
                    <p className="text-[10px] sm:text-xs text-slate-500 truncate max-w-[150px] sm:max-w-[180px]">
                      {api.url}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-1 rounded-md text-[9px] sm:text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${
                      isUp
                        ? "bg-emerald-500/10 text-emerald-400"
                        : "bg-rose-500/10 text-rose-400"
                    }`}
                  >
                    {isUp ? "Operational" : "Degraded"}
                  </span>
                </div>

                {/* Uptime Bar (Last 20 points) */}
                <div className="mt-2 sm:mt-4 flex flex-col gap-2">
                  <div className="flex justify-between items-center text-[9px] sm:text-[10px] text-slate-500 font-medium uppercase tracking-tight">
                    <span>Last 20 checks</span>
                    <span
                      className={
                        Number(uptimePercentage) < 100
                          ? "text-amber-400"
                          : "text-emerald-400"
                      }
                    >
                      {uptimePercentage}% Uptime
                    </span>
                  </div>
                  <div className="flex gap-[2px] sm:gap-[3px] h-5 sm:h-6 items-end">
                    {Array.from({ length: 20 }).map((_, i) => {
                      const logIndex = i - (20 - apiLogs.length);
                      const log = logIndex >= 0 ? apiLogs[logIndex] : null;

                      return (
                        <div
                          key={i}
                          className={`flex-1 rounded-sm transition-all duration-300 ${
                            !log
                              ? "bg-slate-800 h-1.5"
                              : log.success
                                ? "bg-emerald-500 h-4 sm:h-5 hover:bg-emerald-400"
                                : "bg-rose-500 h-5 sm:h-6 hover:bg-rose-400"
                          }`}
                          title={
                            log
                              ? `${new Date(log.createdAt).toLocaleString()} - ${log.status} (${log.responseTime}ms)`
                              : "No data"
                          }
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-end justify-between mt-auto pt-5 sm:pt-6">
                  <div className="text-slate-400 text-xs sm:text-sm">
                    Latency:{" "}
                    <span className="text-white font-mono">
                      {lastLog?.responseTime || "0"}ms
                    </span>
                  </div>
                  <div className="text-slate-400 text-xs sm:text-sm">
                    Status:{" "}
                    <span
                      className={`font-mono ${isUp ? "text-emerald-400" : "text-rose-400"}`}
                    >
                      {lastLog?.status || "N/A"}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* Historical Logs Table */}
        <section>
          <h2 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 text-slate-200">
            Recent Activity
          </h2>
          <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900 shadow-xl overflow-x-auto">
            <table className="w-full text-left min-w-[500px]">
              <thead>
                <tr className="bg-slate-800/50 text-slate-400 text-[10px] sm:text-sm">
                  <th className="p-3 sm:p-4 font-semibold">Service</th>
                  <th className="p-3 sm:p-4 font-semibold">Status</th>
                  <th className="p-3 sm:p-4 font-semibold">Response Time</th>
                  <th className="p-3 sm:p-4 font-semibold">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {logs.slice(0, 15).map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-slate-800/30 transition-colors text-xs sm:text-base"
                  >
                    <td className="p-3 sm:p-4 font-medium">{log.api.name}</td>
                    <td className="p-3 sm:p-4">
                      <span
                        className={`flex items-center gap-2 ${log.success ? "text-emerald-400" : "text-rose-400"}`}
                      >
                        <div
                          className={`h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full ${log.success ? "bg-emerald-400" : "bg-rose-400"}`}
                        ></div>
                        {log.status}
                      </span>
                    </td>
                    <td className="p-3 sm:p-4 text-slate-400 font-mono text-[10px] sm:text-sm">
                      {log.responseTime}ms
                    </td>
                    <td className="p-3 sm:p-4 text-slate-500 text-[10px] sm:text-sm">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
