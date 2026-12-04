import React from 'react';
import type { SiteSection, SiteSectionItem } from '../data/siteContent';

interface DynamicSectionsProps {
  sections: SiteSection[];
  placement: 'above_banner' | 'below_banner';
  onOpenLink: (link: string) => void;
}

const COL_CLASS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-2 sm:grid-cols-3',
  4: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
  5: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5',
  6: 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-6',
};

const gradientToCss = (value: string, fallback: string): string => {
  const hexes = String(value || '').match(/#[0-9a-fA-F]{3,8}/g);
  if (hexes && hexes.length >= 2) return `linear-gradient(135deg, ${hexes.join(', ')})`;
  return fallback;
};

const formatPrice = (value: number) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

const SectionCard: React.FC<{
  item: SiteSectionItem;
  index: number;
  borderColor: string;
  borderWidth: number;
  backgroundColor: string;
  radius: number;
  onOpenLink: (link: string) => void;
}> = ({ item, index, borderColor, borderWidth, backgroundColor, radius, onOpenLink }) => (
  <button
    type="button"
    onClick={() => item.link && onOpenLink(item.link)}
    className={`group relative flex flex-col overflow-hidden text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg ${
      item.link ? 'cursor-pointer' : 'cursor-default'
    }`}
    style={{
      border: `${Math.max(0, borderWidth)}px solid ${borderColor || '#e2e8f0'}`,
      borderRadius: `${radius}px`,
      backgroundColor: backgroundColor || '#ffffff',
    }}
  >
    <span className="relative block aspect-square w-full overflow-hidden bg-slate-100">
      {item.image ? (
        <img
          src={item.image}
          alt={item.title || `Card ${index + 1}`}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-[11px] font-bold text-slate-400">
          No image
        </span>
      )}
      {item.badge && (
        <span className="absolute left-2 top-2 rounded-full bg-slate-950/80 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white backdrop-blur">
          {item.badge}
        </span>
      )}
      {Number(item.discountPercent) > 0 && (
        <span className="absolute right-2 top-2 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-black text-white">
          {Number(item.discountPercent)}% off
        </span>
      )}
    </span>
    <span className="flex flex-1 flex-col gap-0.5 p-2.5">
      <span className="line-clamp-2 text-xs font-bold leading-snug text-slate-900">
        {item.title || `Card ${index + 1}`}
      </span>
      {item.subtitle && <span className="truncate text-[10px] font-semibold text-slate-500">{item.subtitle}</span>}
      {Number(item.price) > 0 && (
        <span className="mt-0.5 text-sm font-black text-slate-900">{formatPrice(item.price)}</span>
      )}
    </span>
  </button>
);

export const DynamicSections: React.FC<DynamicSectionsProps> = ({ sections, placement, onOpenLink }) => {
  const visible = sections.filter(
    (section) => section && section.placement === placement && Array.isArray(section.items) && section.items.length > 0,
  );
  if (visible.length === 0) return null;

  return (
    <>
      {visible.map((section, sectionIndex) => {
        const radius = Math.max(0, Number(section.cardRadius) || 18);
        const cardBorderWidth = Math.max(0, Number(section.cardBorderWidth ?? 1));
        const cardBgColor = section.cardBgColor || '#ffffff';
        const background = section.bgGradient
          ? gradientToCss(section.bgGradient, section.bgColor || '#ffffff')
          : section.bgColor || '#ffffff';
        const columns = Math.min(6, Math.max(1, Number(section.columns) || 4));
        const isRow = section.layout === 'row';
        return (
          <section
            key={section.id || `section-${sectionIndex}`}
            className="w-full py-5"
            style={{ background }}
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="mb-3 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-black tracking-tight text-slate-900 sm:text-xl">
                    {section.title}
                  </h2>
                  {section.subtitle && (
                    <p className="mt-0.5 truncate text-xs font-semibold text-slate-500">{section.subtitle}</p>
                  )}
                </div>
                <span className="hidden shrink-0 rounded-full bg-slate-900/90 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-white sm:inline">
                  {section.items.length} items
                </span>
              </div>

              {isRow ? (
                <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {section.items.map((item, index) => (
                    <div key={index} className="w-[148px] shrink-0 sm:w-[176px]">
                      <SectionCard
                        item={item}
                        index={index}
                        borderColor={section.cardBorderColor}
                        borderWidth={cardBorderWidth}
                        backgroundColor={cardBgColor}
                        radius={radius}
                        onOpenLink={onOpenLink}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className={`grid gap-3 ${COL_CLASS[columns] || COL_CLASS[4]}`}>
                  {section.items.map((item, index) => (
                    <SectionCard
                      key={index}
                      item={item}
                      index={index}
                      borderColor={section.cardBorderColor}
                      borderWidth={cardBorderWidth}
                      backgroundColor={cardBgColor}
                      radius={radius}
                      onOpenLink={onOpenLink}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      })}
    </>
  );
};
