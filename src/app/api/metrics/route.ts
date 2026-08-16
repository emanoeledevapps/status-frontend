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

    // Processar CPU via Delta Counters (DigitalOcean CPU metrics return total accumulated seconds per mode)
    let cpuMetrics: { time: string; value: number }[] = [];
    const cpuResult = cpuData?.data?.result || [];
    
    if (cpuResult.length > 0 && cpuResult[0].values.length > 1) {
      // Como os pontos vem alinhados no tempo (mesmos timestamps), iteramos pelo array de timestamps do primeiro mode
      const numPoints = cpuResult[0].values.length;
      
      for (let i = 1; i < numPoints; i++) {
        let prevTotal = 0;
        let currTotal = 0;
        let prevIdle = 0;
        let currIdle = 0;

        for (const modeData of cpuResult) {
          if (!modeData.values[i-1] || !modeData.values[i]) continue;
          
          const pVal = parseFloat(modeData.values[i-1][1]) || 0;
          const cVal = parseFloat(modeData.values[i][1]) || 0;
          
          prevTotal += pVal;
          currTotal += cVal;
          
          if (modeData.metric?.mode === 'idle') {
            prevIdle += pVal;
            currIdle += cVal;
          }
        }

        const deltaTotal = currTotal - prevTotal;
        const deltaIdle = currIdle - prevIdle;
        
        let usage = 0;
        if (deltaTotal > 0) {
           usage = (1 - (deltaIdle / deltaTotal)) * 100;
           usage = Math.max(0, Math.min(100, usage));
        }

        const timestamp = cpuResult[0].values[i][0];
        cpuMetrics.push({
          time: new Date(timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          value: Number(usage.toFixed(2))
        });
      }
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
