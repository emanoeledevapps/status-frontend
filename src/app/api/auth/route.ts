import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { password } = await request.json();
    const correctPassword = process.env.DASHBOARD_PASSWORD;

    // Se o usuário esqueceu de criar a variável no .env, aceitaremos a senha "demo" provisoriamente
    const isPasswordValid = correctPassword 
      ? password === correctPassword 
      : password === 'demo';

    if (isPasswordValid) {
      const response = NextResponse.json({ success: true });
      
      // Criar cookie de sessão com duração de 1 dia
      response.cookies.set({
        name: 'session_token',
        value: 'authenticated',
        httpOnly: true, // Mais seguro
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 
      });

      return response;
    }

    return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
