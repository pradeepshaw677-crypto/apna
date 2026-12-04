import React, { useState, useEffect, useMemo } from 'react';
import { X, Check, Percent } from 'lucide-react';
import { Coupon } from '../types';
import { AVAILABLE_COUPONS } from '../data/products';
import confetti from 'canvas-confetti';

interface PopupSettings {
  popupEnabled?: boolean;
  popupCode?: string;
  popupHeadline?: string;
  popupSubtext?: string;
  popupMinOrder?: number;
  popupBgColor?: string;
  popupAccentColor?: string;
  popupTextColor?: string;
}

interface PromoNotificationToastProps {
  onApplyCoupon: (coupon: Coupon) => void;
  appliedCoupon: Coupon | null;
  coupons?: Coupon[];
  settings?: PopupSettings;
}

export const PromoNotificationToast: React.FC<PromoNotificationToastProps> = ({
  onApplyCoupon,
  appliedCoupon,
  coupons,
  settings,
}) => {
  const [currentCouponIndex, setCurrentCouponIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  const enabled = settings?.popupEnabled !== false;
  const liveCoupons = useMemo(
    () => (Array.isArray(coupons) && coupons.length > 0 ? coupons : AVAILABLE_COUPONS),
    [coupons],
  );

  // Admin-promoted popup takes priority; otherwise rotate the live coupons.
  const promoItems = useMemo(() => {
    const code = String(settings?.popupCode || '').trim().toUpperCase();
    if (code) {
      const matched = liveCoupons.find((coupon) => coupon.code === code);
      const percentMatch = String(settings?.popupSubtext || '').match(/(\d+)\s*%/);
      const discountValue = matched ? matched.discountValue : Number(percentMatch?.[1] || 10);
      return [
        {
          coupon: matched || {
            code,
            discountType: 'percentage' as const,
            discountValue,
            minOrderValue: Number(settings?.popupMinOrder) || 0,
            description: String(settings?.popupSubtext || settings?.popupHeadline || 'Special offer'),
          },
          headline: String(settings?.popupHeadline || settings?.popupSubtext || 'Special Offer'),
          subtext: String(settings?.popupSubtext || matched?.description || ''),
          minOrder: Number(settings?.popupMinOrder ?? matched?.minOrderValue ?? 0),
        },
      ];
    }
    return liveCoupons.map((coupon) => ({
      coupon,
      headline: String(settings?.popupHeadline || 'Special Offer'),
      subtext: coupon.description,
      minOrder: coupon.minOrderValue,
    }));
  }, [liveCoupons, settings?.popupCode, settings?.popupHeadline, settings?.popupSubtext, settings?.popupMinOrder]);

  useEffect(() => {
    if (!enabled) return;
    const timer = setTimeout(() => {
      if (!isDismissed) setIsVisible(true);
    }, 2500);
    let interval: number | undefined;
    if (promoItems.length > 1) {
      interval = window.setInterval(() => {
        setCurrentCouponIndex((prev) => (prev + 1) % promoItems.length);
      }, 12000);
    }
    return () => {
      clearTimeout(timer);
      if (interval) window.clearInterval(interval);
    };
  }, [isDismissed, enabled, promoItems.length]);

  if (!enabled || isDismissed || !isVisible || promoItems.length === 0) return null;

  const active = promoItems[currentCouponIndex % promoItems.length] || promoItems[0];
  const activeCoupon = active.coupon;
  const isCurrentlyApplied = appliedCoupon?.code === activeCoupon.code;

  const bg = settings?.popupBgColor || '#0f172a';
  const accent = settings?.popupAccentColor || '#fbbf24';
  const text = settings?.popupTextColor || '#ffffff';

  const handleApply = () => {
    onApplyCoupon(activeCoupon);
    try {
      confetti({
        particleCount: 40,
        spread: 70,
        origin: { y: 0.85 },
        colors: [accent, '#fb923c', '#e11d48', '#8b5cf6'],
      });
    } catch {}
  };

  return (
    <div className="fixed bottom-20 sm:bottom-6 left-3 right-3 sm:left-6 sm:right-auto z-40 max-w-sm w-auto sm:w-full mx-auto sm:mx-0 animate-slideUp">
      <div
        className="p-3.5 rounded-2xl shadow-2xl flex items-center gap-3 relative overflow-hidden group border"
        style={{ backgroundColor: bg, color: text, borderColor: `${accent}66` }}
      >
        <div className="absolute top-0 right-0 w-24 h-24 rounded-full blur-xl pointer-events-none" style={{ backgroundColor: `${accent}26` }} />

        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-md font-black"
          style={{ background: `linear-gradient(135deg, ${accent}, #f97316)`, color: bg }}
        >
          <Percent className="w-5 h-5 stroke-[2.5]" />
        </div>

        <div className="flex-1 min-w-0 pr-6">
          <div className="flex items-center gap-1.5">
            <span
              className="font-mono text-xs font-black px-2 py-0.5 rounded border"
              style={{ color: accent, backgroundColor: `${accent}1f`, borderColor: `${accent}4d` }}
            >
              {activeCoupon.code}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">
              {active.headline || 'Special Offer'}
            </span>
          </div>
          <p className="text-xs font-bold truncate mt-1" style={{ color: text }}>
            {active.subtext || active.headline}
          </p>
          <p className="text-[10px] opacity-60">Min order: ₹{active.minOrder || 0}</p>
        </div>

        <div>
          {isCurrentlyApplied ? (
            <span
              className="inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-1.5 rounded-xl border"
              style={{ color: accent, borderColor: `${accent}66`, backgroundColor: `${accent}14` }}
            >
              <Check className="w-3.5 h-3.5" />
              <span>Applied</span>
            </span>
          ) : (
            <button
              onClick={handleApply}
              className="px-3 py-1.5 rounded-xl text-xs font-black shadow-md active:scale-95 transition-all cursor-pointer whitespace-nowrap"
              style={{ background: accent, color: bg }}
            >
              Apply
            </button>
          )}
        </div>

        <button
          onClick={() => setIsDismissed(true)}
          className="absolute top-2 right-2 p-1 rounded-full cursor-pointer transition-colors hover:bg-white/10"
          style={{ color: text }}
          title="Dismiss notification"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
