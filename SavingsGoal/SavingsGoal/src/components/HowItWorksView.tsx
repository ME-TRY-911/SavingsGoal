import { useState } from 'react';
import {
  ArrowRight,
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Flame,
  Plus,
  Share2,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { GoogleIcon } from './GoogleIcon';

const SHARE_CARD_IMAGE = '/src/assets/images/savebit_share_card_1797248674547.jpg';

type GuideLang = 'both' | 'en' | 'hi';

interface HowItWorksViewProps {
  onAddGoal: () => void;
  onGoToGoals: () => void;
}

interface StepItem {
  num: string;
  enTitle: string;
  hiTitle: string;
  enDesc: string;
  hiDesc: string;
  exampleEn: string;
  exampleHi: string;
}

const STEPS: StepItem[] = [
  {
    num: '01.',
    enTitle: 'Set Your INR Wishlist Goal & Target Date',
    hiTitle: 'अपना लक्ष्य (Goal) और तारीख चुनें',
    enDesc:
      'Add any item you want to buy (like an iPhone, Laptop, or Bike), enter its price in ₹, any amount you have already saved, and choose a target purchase date or quick chip (+1 Month to +1 Year).',
    hiDesc:
      'जो चीज़ आप खरीदना चाहते हैं (जैसे iPhone, Laptop, या Bike), उसका नाम, ₹ कीमत, पहले से बचाई गई राशि और खरीदने की तारीख (या +1 Month से +1 Year चिप) चुनें।',
    exampleEn: 'Live Calculator shows your exact Daily (₹/day), Weekly, and Monthly savings.',
    exampleHi: 'Live Calculator तुरंत दिखाता है कि आपको रोज़ (₹/day), हफ्ते और महीने में कितना बचाना है।',
  },
  {
    num: '02.',
    enTitle: 'Save Daily in One Tap & Grow Your Streak',
    hiTitle: 'रोज़ 1-Tap से सेव करें और Streak बढ़ाएं',
    enDesc:
      'Tap "Save Today’s ₹..." on your goal card once a day to log your saving, or use "+ Custom ₹" whenever you want to add extra money. Watch your 7-day dot timeline fill up and build your streak.',
    hiDesc:
      'हर दिन अपने गोल कार्ड पर "Save Today’s ₹..." दबाकर आज की बचत जोड़ें, या ज़्यादा पैसे जोड़ने के लिए "+ Custom ₹" का उपयोग करें। इससे आपकी 7-दिन की टाइमलाइन और Streak बढ़ती है।',
    exampleEn: 'Consistent daily logs light up green dots and grow your 🔥 Streak counter.',
    exampleHi: 'लगातार सेविंग करने पर हरे डॉट्स और 🔥 Streak काउंटर बढ़ते हैं।',
  },
  {
    num: '03.',
    enTitle: 'Missed a Day? Use "Skip / Kal" Smart Recovery',
    hiTitle: 'किसी दिन छूट जाए तो "Skip / Kal" चुनें',
    enDesc:
      'If you cannot save today, tap "Skip / Kal" instead of breaking motivation. Choose Auto Catch-Up Mode (keeps target date fixed and slightly increases daily ₹, with 1-click Backlog Catch Up) or +1 Day Extend Mode (keeps daily ₹ same and pushes date by 1 day).',
    hiDesc:
      'अगर किसी दिन बचत नहीं हो पाए तो "Skip / Kal" दबाएं। आप Auto Catch-Up Mode (तारीख वही रहेगी, बाकी दिनों का ₹/day अपने-आप अपडेट होगा + 1-click Catch Up बटन) या +1 Day Extend Mode (रोज़ की राशि वही रहेगी, तारीख 1 दिन आगे बढ़ जाएगी) चुन सकते हैं।',
    exampleEn: 'No guilt, no lost progress — your plan adapts automatically.',
    exampleHi: 'कोई टेंशन नहीं — आपका प्लान अपने-आप एडजस्ट हो जाता है।',
  },
  {
    num: '04.',
    enTitle: 'Save Per Account with Google Login & Celebrate 100%',
    hiTitle: 'Google Login से डेटा सेव रखें और 100% पूरा करें',
    enDesc:
      'Sign in with Google so your goals, streaks, and reminder preferences stay saved safely to your own account across devices. Hit 100% on any goal to trigger confetti and earn the Goal Achieved badge.',
    hiDesc:
      'Google Login करने पर आपके सारे गोल्स, स्ट्रीक और रिमाइंडर आपके खुद के अकाउंट में सुरक्षित रहते हैं। 100% लक्ष्य पूरा होते ही Confetti सेलिब्रेशन और Goal Achieved बैज मिलता है।',
    exampleEn: 'Every person’s wishlist data stays private and separate.',
    exampleHi: 'हर यूज़र का डेटा अलग और सुरक्षित रहता है।',
  },
];

export function HowItWorksView({ onAddGoal, onGoToGoals }: HowItWorksViewProps) {
  const [lang, setLang] = useState<GuideLang>('both');
  const [shareCopied, setShareCopied] = useState(false);

  const showEn = lang === 'both' || lang === 'en';
  const showHi = lang === 'both' || lang === 'hi';

  const handleShareApp = async () => {
    const shareUrl = window.location.origin;
    const shareTitle = 'SaveBit — INR Wishlist & Daily Savings Tracker';
    const shareText =
      'Turn big INR wishlist goals into small daily savings targets with 7-day streaks and smart skip recovery.';

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        const res = await fetch(SHARE_CARD_IMAGE);
        const blob = await res.blob();
        const file = new File([blob], 'savebit-share.jpg', {
          type: 'image/jpeg',
        });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: shareTitle,
            text: shareText,
            url: shareUrl,
            files: [file],
          });
          return;
        }
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // user cancelled or file share unsupported; fallback to link copy
      }
    }

    try {
      await navigator.clipboard?.writeText(shareUrl);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-6">
      {/* Intro & Language Switcher */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="max-w-2xl">
            {showEn && (
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                How SaveBit Works
              </h1>
            )}
            {showHi && (
              <p
                className={`font-display font-bold tracking-tight text-emerald-700 ${
                  showEn ? 'mt-1 text-lg sm:text-xl' : 'text-2xl sm:text-3xl text-slate-900'
                }`}
              >
                SaveBit कैसे काम करता है
              </p>
            )}
            {showEn && (
              <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                Turn big INR wishlist purchases into small, stress-free daily savings targets with smart missed-day recovery.
              </p>
            )}
            {showHi && (
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                अपने बड़े सपनों (जैसे Phone, Bike, Laptop, Travel) को छोटे-छोटे रोज़ाना ₹ बचत टारगेट में बदलें — बिना किसी तनाव के।
              </p>
            )}
          </div>

          {/* Language Toggle */}
          <div
            className="inline-flex w-fit shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1"
            role="group"
            aria-label="Language filter"
          >
            {(
              [
                { key: 'both', label: 'EN + हिंदी' },
                { key: 'en', label: 'English' },
                { key: 'hi', label: 'हिंदी' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setLang(opt.key)}
                className={`min-h-[38px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                  lang === opt.key
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onAddGoal}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>{lang === 'hi' ? 'नया Goal जोड़ें' : 'Add Your First Goal'}</span>
          </button>
          <button
            type="button"
            onClick={onGoToGoals}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <Target className="h-4 w-4 text-emerald-600" />
            <span>{lang === 'hi' ? 'Goals देखें' : 'Back to Wishlist'}</span>
          </button>
        </div>
      </div>

      {/* 4-Step Guide Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {STEPS.map((step) => (
          <article
            key={step.num}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div>
              <div className="font-mono text-xs font-bold text-emerald-700">
                STEP {step.num}
              </div>

              {showEn && (
                <h2 className="mt-1.5 font-display text-lg font-bold text-slate-900">
                  {step.enTitle}
                </h2>
              )}
              {showHi && (
                <h3
                  className={`font-display font-bold ${
                    showEn
                      ? 'mt-0.5 text-base text-emerald-800'
                      : 'mt-1.5 text-lg text-slate-900'
                  }`}
                >
                  {step.hiTitle}
                </h3>
              )}

              <div className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-600">
                {showEn && <p>{step.enDesc}</p>}
                {showHi && (
                  <p className={showEn ? 'border-t border-slate-100 pt-2.5 text-slate-700' : ''}>
                    {step.hiDesc}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-700">
              {showEn && <div>{step.exampleEn}</div>}
              {showHi && (
                <div className={showEn ? 'mt-1 text-slate-600' : ''}>
                  {step.exampleHi}
                </div>
              )}
            </div>
          </article>
        ))}
      </div>

      {/* Live Math Example & Skip Modes Comparison */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Skip / Kal Recovery Visual Comparison */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-base font-bold text-slate-900 sm:text-lg">
            {lang === 'hi'
              ? 'Example: ₹30,000 का Goal (30 दिन = ₹1,000/दिन)'
              : 'Example: ₹30,000 Goal in 30 Days (₹1,000/day)'}
          </h2>
          {lang === 'both' && (
            <p className="mt-0.5 text-xs font-medium text-emerald-700">
              उदाहरण: ₹30,000 का लक्ष्य 30 दिनों में = ₹1,000 प्रतिदिन
            </p>
          )}

          <div className="mt-4 space-y-3">
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <TrendingUp className="h-4 w-4 text-amber-600 shrink-0" />
                <span>
                  {lang === 'hi'
                    ? '1. Auto Catch-Up (तारीख वही रखें)'
                    : '1. Auto Catch-Up Mode (Keep Target Date)'}
                </span>
              </div>
              {showEn && (
                <p className="mt-1 text-xs text-slate-600">
                  Skip Day 1 → 29 days left → Rate updates from{' '}
                  <span className="font-mono font-semibold text-slate-900">₹1,000</span>{' '}
                  <ArrowRight className="inline h-3 w-3" />{' '}
                  <span className="font-mono font-semibold text-amber-700">₹1,035/day</span>.
                  Clear ₹1,000 backlog in 1 tap anytime to return to ₹1,000/day.
                </p>
              )}
              {showHi && (
                <p className="mt-1 text-xs text-slate-700">
                  1 दिन Skip करने पर बाकी 29 दिनों में ₹1,000 से बढ़कर{' '}
                  <span className="font-mono font-semibold text-amber-800">₹1,035/दिन</span> हो जाएगा।
                  जब चाहें 1-tap से ₹1,000 Backlog क्लियर कर सकते हैं।
                </p>
              )}
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <CalendarPlus className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>
                  {lang === 'hi'
                    ? '2. +1 Day Extend (रोज़ की राशि वही रखें)'
                    : '2. +1 Day Extend Mode (Keep Daily Amount Same)'}
                </span>
              </div>
              {showEn && (
                <p className="mt-1 text-xs text-slate-600">
                  Skip Day 1 → Target date moves forward by +1 day → Daily rate stays exact at{' '}
                  <span className="font-mono font-semibold text-emerald-700">₹1,000/day</span>.
                </p>
              )}
              {showHi && (
                <p className="mt-1 text-xs text-slate-700">
                  1 दिन Skip करने पर खरीदने की तारीख 1 दिन आगे बढ़ जाती है, और रोज़ की राशि{' '}
                  <span className="font-mono font-semibold text-emerald-700">₹1,000/दिन</span> ही रहती है।
                </p>
              )}
            </div>
          </div>
        </div>

        {/* 7-Day Dot Legend & Icons Guide */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-base font-bold text-slate-900 sm:text-lg">
            {lang === 'hi'
              ? 'Card Indicators का मतलब'
              : 'Understanding Card Indicators'}
          </h2>
          {lang === 'both' && (
            <p className="mt-0.5 text-xs font-medium text-emerald-700">
              कार्ड पर दिखने वाले निशान और रंगों का मतलब
            </p>
          )}

          <div className="mt-4 divide-y divide-slate-100 text-sm">
            <div className="flex items-center gap-3 py-2.5 first:pt-0">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
              </span>
              <div className="min-w-0">
                {showEn && (
                  <div className="font-semibold text-slate-900">
                    Green Check · Saved That Day
                  </div>
                )}
                {showHi && (
                  <div className="text-xs text-slate-600">
                    हरा टिक · उस दिन की बचत हो गई
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 py-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-white">
                K
              </span>
              <div className="min-w-0">
                {showEn && (
                  <div className="font-semibold text-slate-900">
                    Amber K · Skipped (Kal Save Karunga)
                  </div>
                )}
                {showHi && (
                  <div className="text-xs text-slate-600">
                    पीला K · उस दिन Skip किया (कल सेव करूँगा)
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 py-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-500" />
              <div className="min-w-0">
                {showEn && (
                  <div className="font-semibold text-slate-900">
                    Gray Dot · Pending / No Action Logged
                  </div>
                )}
                {showHi && (
                  <div className="text-xs text-slate-600">
                    ग्रे डॉट · अभी लॉग नहीं हुआ / पेंडिंग
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 py-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                <Flame className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                {showEn && (
                  <div className="font-semibold text-slate-900">
                    Streak &amp; Google Account Sync
                  </div>
                )}
                {showHi && (
                  <div className="text-xs text-slate-600">
                    लगातार बचत के दिन (Streak) और Google Account से बैकअप
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
              </span>
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
                <GoogleIcon className="h-3.5 w-3.5" />
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                <span>
                  {lang === 'hi'
                    ? 'Google Login से आपका डेटा सुरक्षित रहता है और 100% पर Confetti चलता है।'
                    : 'Google Login saves your data per account, and 100% triggers confetti.'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Share SaveBit Card & Forwarding Preview */}
      <div className="rounded-2xl border border-emerald-950/5 bg-white p-5 shadow-[0_4px_18px_-4px_rgba(16,185,129,0.08)] sm:p-6">
        <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="overflow-hidden rounded-xl border border-emerald-200/70 bg-emerald-50">
              <img
                src={SHARE_CARD_IMAGE}
                alt="SaveBit social link preview banner"
                referrerPolicy="no-referrer"
                className="aspect-video w-full object-cover"
              />
            </div>
          </div>

          <div className="md:col-span-7">
            <h2 className="font-display text-lg font-bold text-slate-900">
              {lang === 'hi'
                ? 'SaveBit लिंक और प्रीव्यू इमेज शेयर करें'
                : 'Share SaveBit Link & Preview Card'}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {showEn &&
                'When you forward this app link on WhatsApp, Telegram, or social media, this preview card automatically attaches with your link.'}
              {showEn && showHi && ' '}
              {showHi &&
                'जब आप इस ऐप का लिंक WhatsApp या Telegram पर फॉरवर्ड करेंगे, तो यह SaveBit कार्ड अपने-आप लिंक के साथ दिखाई देगा।'}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleShareApp}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 text-sm font-semibold text-white shadow-xs transition-all hover:from-emerald-600 hover:to-teal-700 whitespace-nowrap"
              >
                {shareCopied ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Link Copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4" />
                    <span>Share Link + Card</span>
                  </>
                )}
              </button>

              <a
                href={SHARE_CARD_IMAGE}
                download="savebit-preview.jpg"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
              >
                <Download className="h-4 w-4" />
                <span>Download Image</span>
              </a>

              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard?.writeText(window.location.origin);
                    setShareCopied(true);
                    window.setTimeout(() => setShareCopied(false), 2500);
                  } catch {
                    // ignore
                  }
                }}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
              >
                <Copy className="h-4 w-4" />
                <span>Copy Link</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
