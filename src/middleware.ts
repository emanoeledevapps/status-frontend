import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('session_token')?.value;

  // Protegendo todas as rotas debaixo de dashboard e droplets
  const isProtectedRoute = pathname.startsWith('/dashboard') || pathname.startsWith('/droplets');

  if (isProtectedRoute && !token) {
    // Redireciona para o login (home) caso não autenticado
    const loginUrl = new URL('/', request.url);
    return NextResponse.redirect(loginUrl);
  }

  // Opcional: Se o usuário estiver autenticado e tentar acessar a raiz (Login), redirecionar pro dashboard.
  if (pathname === '/' && token === 'authenticated') {
    const dashboardUrl = new URL('/dashboard', request.url);
    return NextResponse.redirect(dashboardUrl);
  }

  return NextResponse.next();
}

// Configurando os Matchers (onde o middleware vai rodar)
export const config = {
  matcher: ['/', '/dashboard/:path*', '/droplets/:path*'],
};
