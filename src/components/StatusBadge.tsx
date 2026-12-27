'use client';

import type { ComponentDetail } from '@/types';
import { getComponentStatus, isLowStock } from '@/lib/constants';

interface StatusBadgeProps {
  component: Pick<ComponentDetail, 'count' | 'onWay'>;
  showLowTag?: boolean;
}

export function StatusBadge({ component, showLowTag = true }: StatusBadgeProps) {
  const status = getComponentStatus(component);

  if (status === 'In Stock') {
    const low = showLowTag && isLowStock(component);
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/70">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          In Stock
        </span>
        {low && (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9.5px] font-semibold bg-[#F7F1E3] text-[#9A783C] border border-[#B59150]/30">
            Low
          </span>
        )}
      </span>
    );
  }

  if (status === 'On The Way') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F7F1E3] text-[#9A783C] border border-[#B59150]/35 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-[#B59150]" />
        On The Way
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-rose-50 text-rose-600 border border-rose-200/70 whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
      Out Stock
    </span>
  );
}

interface ComponentThumbProps {
  component: Pick<ComponentDetail, 'id' | 'title' | 'photoUrl'>;
  sizeClass?: string;
}

export function ComponentThumb({
  component,
  sizeClass = 'w-9 h-9',
}: ComponentThumbProps) {
  if (component.photoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={component.photoUrl}
        alt={component.title}
        className={`${sizeClass} rounded-lg object-cover border border-[#2F4838]/15 shrink-0`}
      />
    );
  }

  const prefix = component.id.split('-')[0] || component.id.slice(0, 2);
  return (
    <div
      className={`${sizeClass} rounded-lg bg-[#EDF2EE] border border-[#2F4838]/15 text-[#2F4838] flex items-center justify-center font-serif font-semibold text-xs tracking-wider shrink-0`}
    >
      {prefix}
    </div>
  );
}
