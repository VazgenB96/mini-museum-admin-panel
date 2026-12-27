import { NextResponse } from 'next/server';
import {
  ConflictError,
  createComponent,
  listComponents,
  ValidationError,
} from '@/lib/db';
import type { CreateComponentInput } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const components = await listComponents();
    return NextResponse.json({ components });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load components';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CreateComponentInput;
    const component = await createComponent(body);
    return NextResponse.json({ component }, { status: 201 });
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if (err instanceof ConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    const message = err instanceof Error ? err.message : 'Failed to create component';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
