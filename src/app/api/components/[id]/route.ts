import { NextResponse } from 'next/server';
import { deleteImage } from '@/lib/cloudinary';
import {
  ConflictError,
  deleteComponent,
  getComponentById,
  NotFoundError,
  updateComponent,
  ValidationError,
} from '@/lib/db';
import type { UpdateComponentInput } from '@/types';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const component = await getComponentById(decodeURIComponent(id));
    if (!component) {
      return NextResponse.json({ error: `Component ${id} not found` }, { status: 404 });
    }
    return NextResponse.json({ component });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load component';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as UpdateComponentInput;
    const { component, previousPhotoPublicId } = await updateComponent(
      decodeURIComponent(id),
      body
    );

    if (previousPhotoPublicId) {
      void deleteImage(previousPhotoPublicId);
    }

    return NextResponse.json({ component });
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if (err instanceof NotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof ConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    const message = err instanceof Error ? err.message : 'Failed to update component';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const deleted = await deleteComponent(decodeURIComponent(id));

    if (deleted.photoPublicId) {
      void deleteImage(deleted.photoPublicId);
    }

    return NextResponse.json({ deletedId: deleted.id });
  } catch (err) {
    if (err instanceof NotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    const message = err instanceof Error ? err.message : 'Failed to delete component';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
