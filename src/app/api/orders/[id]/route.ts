import { NextResponse } from 'next/server';
import { deleteOrder, NotFoundError } from '@/lib/db';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const url = new URL(request.url);
    const restoreParam = url.searchParams.get('restoreStock');
    const restoreStock = restoreParam !== 'false';

    const result = await deleteOrder(decodeURIComponent(id), { restoreStock });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof NotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    const message = err instanceof Error ? err.message : 'Failed to delete order';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
