import { NextResponse } from 'next/server';
import {
  DEFAULT_TTL_SECONDS,
  MAX_PASTE_BYTES,
  MAX_TTL_SECONDS,
  MIN_TTL_SECONDS,
} from '@/lib/constants';
import { createPaste } from '@/lib/paste';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';

interface CreatePasteBody {
  content?: unknown;
  ttlSeconds?: unknown;
}

export async function POST(request: Request) {
  const ip = getClientIp(request);

  try {
    const rate = await checkRateLimit(ip);
    const rateHeaders = {
      'X-RateLimit-Limit': String(rate.limit),
      'X-RateLimit-Remaining': String(rate.remaining),
      'X-RateLimit-Reset': String(rate.reset),
    };

    if (!rate.allowed) {
      const retryAfter = Math.max(1, Math.ceil((rate.reset - Date.now()) / 1000));
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait a moment before publishing again.' },
        {
          status: 429,
          headers: {
            ...rateHeaders,
            'Retry-After': String(retryAfter),
          },
        }
      );
    }

    let body: CreatePasteBody;
    try {
      body = (await request.json()) as CreatePasteBody;
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400, headers: rateHeaders }
      );
    }

    const { content, ttlSeconds: rawTtl } = body;

    if (typeof content !== 'string' || content.trim().length === 0) {
      return NextResponse.json(
        { error: 'Paste content cannot be empty.' },
        { status: 400, headers: rateHeaders }
      );
    }

    const byteLength = Buffer.byteLength(content, 'utf8');
    if (byteLength > MAX_PASTE_BYTES) {
      return NextResponse.json(
        {
          error: `Paste size (${(byteLength / 1024).toFixed(1)} KB) exceeds the 200 KB limit.`,
        },
        { status: 413, headers: rateHeaders }
      );
    }

    let ttlSeconds = DEFAULT_TTL_SECONDS;
    if (rawTtl !== undefined) {
      if (
        typeof rawTtl !== 'number' ||
        !Number.isInteger(rawTtl) ||
        rawTtl < MIN_TTL_SECONDS ||
        rawTtl > MAX_TTL_SECONDS
      ) {
        return NextResponse.json(
          {
            error: `Expiry duration must be an integer between ${MIN_TTL_SECONDS}s (1 minute) and ${MAX_TTL_SECONDS}s (30 days).`,
          },
          { status: 400, headers: rateHeaders }
        );
      }
      ttlSeconds = rawTtl;
    }

    const paste = await createPaste(content, ttlSeconds);

    return NextResponse.json(
      {
        id: paste.id,
        url: `/${paste.id}`,
        createdAt: paste.createdAt,
        expiresAt: paste.expiresAt,
        ttlSeconds,
      },
      { status: 201, headers: rateHeaders }
    );
  } catch (error) {
    console.error('[POST /api/paste] failed:', error);
    return NextResponse.json(
      { error: 'Unable to publish paste right now. Please try again.' },
      { status: 500 }
    );
  }
}
