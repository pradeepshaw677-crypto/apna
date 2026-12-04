import React from 'react';
import { Sparkles, ShoppingBag } from 'lucide-react';
import type { SiteLook } from '../data/siteContent';

interface LookbookSectionProps {
  looks: SiteLook[];
  title?: string;
  subtitle?: string;
  onOpenLook: (look: SiteLook) => void;
  onOpenProductLink: (link: string) => void;
}

const formatPrice = (value: number) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

export const LookbookSection: React.FC<LookbookSectionProps> = ({
  looks,
  title = 'Shop the Lookbook',
  subtitle = 'Model looks with shoppable products — swipe to explore',
  onOpenLook,
  onOpenProductLink,
}) => {
  const activeLooks = looks.filter((look) => look && (look.image || look.name));
  if (activeLooks.length === 0) return null;

  return (
    <section className="w-full py-6">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <h2 className="text-lg font-black tracking-tight text-slate-900 sm:text-xl">{title}</h2>
            </div>
            {subtitle && <p className="mt-0.5 text-xs font-semibold text-slate-500">{subtitle}</p>}
          </div>
          <span className="hidden rounded-full bg-slate-900 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-white sm:inline">
            {activeLooks.length} looks
          </span>
        </div>

        <div className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {activeLooks.map((look, index) => {
            const sequence = look.sequence || String(index + 1).padStart(2, '0');
            const linked = Array.isArray(look.linkedProducts) ? look.linkedProducts : [];
            return (
              <article
                key={look.id || `${look.name}-${index}`}
                className="group w-[168px] shrink-0 snap-start overflow-hidden border border-slate-200 bg-white shadow-sm transition hover:shadow-lg sm:w-[208px]"
                style={{ borderRadius: 'var(--ab-card-radius, 22px)' }}
              >
                <button
                  type="button"
                  onClick={() => onOpenLook(look)}
                  className="relative block w-full cursor-pointer overflow-hidden bg-gradient-to-br from-slate-100 via-slate-50 to-slate-200"
                  style={{ aspectRatio: '3 / 4' }}
                  aria-label={`Open look ${sequence}`}
                >
                  {look.image ? (
                    <img
                      src={look.image}
                      alt={look.name || `Look ${sequence}`}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-contain p-2 transition duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-slate-400">
                      No image
                    </span>
                  )}
                  <span className="absolute left-2 top-2 rounded-full bg-slate-950/80 px-2 py-0.5 text-[10px] font-black tracking-widest text-white backdrop-blur">
                    LOOK {sequence}
                  </span>
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent px-3 pb-2 pt-10 text-left">
                    <span className="block truncate text-sm font-black text-white">{look.name || `Look ${sequence}`}</span>
                    {look.subtitle && (
                      <span className="block truncate text-[10px] font-semibold text-white/75">{look.subtitle}</span>
                    )}
                  </span>
                </button>

                {linked.length > 0 && (
                  <div className="space-y-1.5 border-t border-slate-100 bg-white p-2">
                    {linked.slice(0, 3).map((product, productIndex) => (
                      <button
                        key={`${look.id}-${productIndex}`}
                        type="button"
                        onClick={() => product.link && onOpenProductLink(product.link)}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-1.5 text-left transition hover:border-amber-300 hover:bg-amber-50"
                      >
                        {product.image ? (
                          <img
                            src={product.image}
                            alt={product.title || 'Product'}
                            loading="lazy"
                            className="h-9 w-9 shrink-0 rounded-lg object-cover"
                          />
                        ) : (
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-slate-300">
                            <ShoppingBag className="h-4 w-4" />
                          </span>
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[11px] font-bold text-slate-900">
                            {product.title || 'Product'}
                          </span>
                          <span className="flex items-center gap-1 text-[10px] font-bold">
                            <span className="text-slate-900">{formatPrice(product.price)}</span>
                            {Number(product.discountPercent) > 0 && (
                              <span className="text-emerald-600">{Number(product.discountPercent)}% off</span>
                            )}
                          </span>
                        </span>
                      </button>
                    ))}
                    {linked.length > 3 && (
                      <button
                        type="button"
                        onClick={() => onOpenLook(look)}
                        className="w-full cursor-pointer rounded-lg bg-slate-900 py-1 text-[10px] font-black uppercase tracking-wider text-white hover:bg-slate-800"
                      >
                        +{linked.length - 3} more
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
