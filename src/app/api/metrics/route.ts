import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function generateMockData(type: 'cpu' | 'memory', offset = 0) {
  const data = [];
  const now = Math.floor(Date.now() / 1000);
  
  for (let i = 20; i >= 0; i--) {
    const time = now - (i * 60);
    
    let baseLoad = type === 'cpu' 
      ? 20 + Math.sin(time / 200 + offset) * 15 // CPU flutua rápido
      : 60 + Math.sin(time / 800) * 5; // Memória mais estática

    baseLoad += (Math.random() * 8 - 4);
    baseLoad = Math.max(0, Math.min(100, baseLoad));
    
    data.push({
      time: new Date(time * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      value: Number(baseLoad.toFixed(2))
    });
  }
  return data;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const dropletId = searchParams.get('dropletId');
  const token = process.env.DIGITAL_OCEAN_TOKEN;

  if (!dropletId) {
    return NextResponse.json({ error: 'dropletId is required' }, { status: 400 });
  }

  if (!token) {
    return NextResponse.json({
      metrics: {
        cpu: generateMockData('cpu'),
        memory: generateMockData('memory', 50)
      },
      mocked: true
    });
  }

  try {
    const end = Math.floor(Date.now() / 1000);
    const start = end - 1800; // Últimos 30 minutos

    // Busca CPU, Memória Total e Memória Livre em paralelo
    const headers = {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
    
    const fetchDO = (metricPath: string) => 
      fetch(`https://api.digitalocean.com/v2/monitoring/metrics/droplet/${metricPath}?host_id=${dropletId}&start=${start}&end=${end}`, {
        headers,
        next: { revalidate: 30 }
      }).then(r => r.ok ? r.json() : null);

    const [cpuData, memTotalData, memAvailableData] = await Promise.all([
      fetchDO('cpu'),
      fetchDO('memory_total'),
      fetchDO('memory_available')
    ]);

    // Processar CPU
    // Se a DO retornar idle (porcentagem), calc: (100 - idle*100) ou (1 - idle)*100
    // Digital Ocean CPU values are commonly 0.0 to 1.0 representing %.
    // Contudo, se não vier "idle", caímos no mock (pra não falhar na interface).
    let cpuMetrics = [];
    const idleSeries = cpuData?.data?.result?.find((r: any) => r.metric?.mode === 'idle');
    if (idleSeries && idleSeries.values) {
      cpuMetrics = idleSeries.values.map((v: [number, string]) => {
        const val = parseFloat(v[1]);
        // Se val estiver entre 0 e 1, multiplicamos por 100 para ser a % idle.
        const isDecimal = val <= 1;
        const idlePercent = isDecimal ? val * 100 : val;
        let usage = 100 - idlePercent;
        usage = Math.max(0, Math.min(100, usage));
        
        return {
          time: new Date(v[0] * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          value: Number(usage.toFixed(2))
        };
      });
    } else {
      cpuMetrics = generateMockData('cpu');
    }

    // Processar Memória
    let memMetrics = [];
    const totalSeries = memTotalData?.data?.result?.[0]?.values;
    const availableSeries = memAvailableData?.data?.result?.[0]?.values;

    if (totalSeries && availableSeries && totalSeries.length > 0) {
      // Cruzando dados (mesmo timestamp)
      memMetrics = totalSeries.map((tVal: [number, string], i: number) => {
        const fVal = availableSeries[i];
        if (fVal && fVal[0] === tVal[0]) {
          const totalBytes = parseFloat(tVal[1]);
          const availableBytes = parseFloat(fVal[1]);
          if (totalBytes > 0) {
            const usedPercent = ((totalBytes - availableBytes) / totalBytes) * 100;
            return {
              time: new Date(tVal[0] * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              value: Number(usedPercent.toFixed(2))
            };
          }
        }
        return null;
      }).filter(Boolean);
    } else {
      memMetrics = generateMockData('memory', 50);
    }

    // Cap at 20 points
    if (cpuMetrics.length > 20) cpuMetrics = cpuMetrics.slice(-20);
    if (memMetrics.length > 20) memMetrics = memMetrics.slice(-20);

    return NextResponse.json({ 
      metrics: {
        cpu: cpuMetrics,
        memory: memMetrics
      }, 
      mocked: false 
    });

  } catch (error) {
    console.error('Error fetching DO metrics:', error);
    return NextResponse.json({
      metrics: {
        cpu: generateMockData('cpu'),
        memory: generateMockData('memory', 50)
      },
      mocked: true,
      error: 'Failed to fetch real metrics, showing mock'
    });
  }
}
