import { NextResponse } from 'next/server';
import { getPaste } from '@/lib/paste';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const paste = await getPaste(id);

    if (!paste) {
      return NextResponse.json(
        { error: 'Paste not found or expired.' },
        {
          status: 404,
          headers: { 'Cache-Control': 'no-store' },
        }
      );
    }

    return NextResponse.json(
      {
        id: paste.id,
        content: paste.content,
        createdAt: paste.createdAt,
        expiresAt: paste.expiresAt,
      },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  } catch (error) {
    console.error('[GET /api/paste/[id]] failed:', error);
    return NextResponse.json(
      { error: 'Unable to load paste.' },
      {
        status: 500,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  }
}
