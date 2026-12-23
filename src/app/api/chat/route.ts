import { NextResponse } from 'next/server';
import { queryLangflow } from '@/lib/langflowAdapter';

const MAX_MESSAGE_LENGTH = 1500;
const MAX_SESSION_ID_LENGTH = 128;
const UNAVAILABLE_MESSAGE =
  'Asisten sedang tidak dapat dihubungi saat ini. Silakan coba lagi.';

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: 'Permintaan tidak valid.' },
      { status: 400 }
    );
  }

  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return NextResponse.json(
      { error: 'Permintaan tidak valid.' },
      { status: 400 }
    );
  }

  const { message, session_id: sessionId } = body as Record<string, unknown>;

  if (
    typeof message !== 'string' ||
    message.trim().length === 0 ||
    message.length > MAX_MESSAGE_LENGTH
  ) {
    return NextResponse.json(
      { error: 'Pesan tidak valid atau melebihi batas karakter.' },
      { status: 400 }
    );
  }

  if (
    typeof sessionId !== 'string' ||
    sessionId.trim().length === 0 ||
    sessionId.length > MAX_SESSION_ID_LENGTH
  ) {
    return NextResponse.json(
      { error: 'Sesi percakapan tidak valid.' },
      { status: 400 }
    );
  }

  const result = await queryLangflow(message.trim(), sessionId.trim());

  if (!result.ok) {
    return NextResponse.json({ error: UNAVAILABLE_MESSAGE }, { status: 503 });
  }

  return NextResponse.json({ reply: result.reply }, { status: 200 });
}
