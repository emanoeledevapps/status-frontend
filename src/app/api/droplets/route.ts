import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const token = process.env.DIGITAL_OCEAN_TOKEN;

  if (!token) {
    // Retorna dados mockados se não houver token, para manter o dashboard demonstrativo funcionando
    return NextResponse.json({
      droplets: [
        {
          id: 1,
          name: 'web-production-01',
          memory: 2048,
          vcpus: 2,
          disk: 50,
          status: 'active',
          region: 'New York 1',
          ip: '104.236.32.182',
          tags: ['production', 'web'],
        },
        {
          id: 2,
          name: 'database-primary',
          memory: 4096,
          vcpus: 4,
          disk: 100,
          status: 'active',
          region: 'New York 1',
          ip: '104.236.32.183',
          tags: ['production', 'db'],
        },
        {
          id: 3,
          name: 'staging-env',
          memory: 1024,
          vcpus: 1,
          disk: 25,
          status: 'off',
          region: 'London 1',
          ip: '178.62.204.14',
          tags: ['staging'],
        }
      ],
      mocked: true,
    });
  }

  try {
    const response = await fetch('https://api.digitalocean.com/v2/droplets', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      next: { revalidate: 15 } // Cache revalidation a cada 15s para evitar exceder rate limit
    });

    if (!response.ok) {
      throw new Error(`DigitalOcean API responded with status: ${response.status}`);
    }

    const data = await response.json();
    
    // Simplificar e tipar os dados retornados
    const droplets = data.droplets.map((d: any) => ({
      id: d.id,
      name: d.name,
      memory: d.memory,
      vcpus: d.vcpus,
      disk: d.disk,
      status: d.status,
      region: d.region.name,
      ip: d.networks?.v4?.[0]?.ip_address || 'N/A',
      tags: d.tags || [],
    }));

    return NextResponse.json({ droplets, mocked: false });
  } catch (error) {
    console.error('Error fetching DO droplets:', error);
    return NextResponse.json({ error: 'Failed to fetch droplets' }, { status: 500 });
  }
}
