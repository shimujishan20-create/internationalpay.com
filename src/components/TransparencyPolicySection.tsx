import {
  BadgeCheck,
  Copy,
  CreditCard,
  ExternalLink,
  Headphones,
  Lock,
  Send,
  Sparkles,
  Zap,
} from 'lucide-react';
import { getTelegramUrl, normalizeTelegramHandle, type Language } from '../types';

interface TransparencyPolicySectionProps {
  lang: Language;
  onCopyText: (value: string) => void;
  brandName?: string;
  officialTelegramHandle?: string;
  founderName?: string;
  founderTitle?: string;
  policyStatement?: string;
}

export function TransparencyPolicySection({
  lang,
  onCopyText,
  brandName = 'International Earning Pay',
  officialTelegramHandle = '@International_Earning_Pay',
  founderName,
  founderTitle = 'Founder & CEO',
  policyStatement,
}: TransparencyPolicySectionProps) {
  const bn = lang === 'bn';
  const telegramHandle = normalizeTelegramHandle(officialTelegramHandle);
  const telegramUrl = getTelegramUrl(telegramHandle);
  const resolvedFounder =
    founderName?.trim() ||
    (bn ? 'ক্যাপ্টেন ডিএম মোঃ হাবিবুর রহমান' : 'Captain DM Md. Habibur Rahman');
  const resolvedStatement =
    policyStatement?.trim() ||
    (bn
      ? 'International Earning Pay সর্বদা শতভাগ সততা ও স্বচ্ছতার সাথে প্রতিটি লেনদেন সম্পন্ন করে। আমাদের প্রতিষ্ঠানটি আন্তর্জাতিকভাবে বাইনান্স (Binance) কর্তৃপক্ষ এবং বাংলাদেশের বিকাশ (bKash), নগদ (Nagad), রকেট (Rocket) ও ব্যাংক ট্রান্সফার ব্যবস্থার প্রচলিত নিয়মকানুন ও নির্দেশনা যথাযথভাবে অনুসরণ করে পরিচালিত হয়। তাই আপনারা কোনো ধরনের দুশ্চিন্তা ছাড়াই সম্পূর্ণ নিরাপদে আপনাদের লেনদেন সম্পন্ন করতে পারবেন।'
      : 'International Earning Pay always completes every transaction with 100% honesty and transparency. Our organization operates in strict compliance with international Binance standards as well as the established rules and guidelines of Bangladesh’s bKash, Nagad, Rocket, and bank transfer systems—so you can transact safely with complete peace of mind.');

  const highlights = bn
    ? [
        {
          icon: Zap,
          accent: 'bg-[#FEF3C7] text-[#92400E]',
          text: '⚡️ সর্বোচ্চ দ্রুততার সাথে পেমেন্ট কনফার্মেশন।',
        },
        {
          icon: Lock,
          accent: 'bg-[#E3F2EC] text-[#064C3F]',
          text: '🔒 শতভাগ নিরাপদ, স্বচ্ছ ও নিয়মতান্ত্রিক লেনদেনের নিশ্চয়তা।',
        },
        {
          icon: CreditCard,
          accent: 'bg-[#E0F2FE] text-[#075985]',
          text: '💳 বিকাশ, নগদ, রকেট এবং ব্যাংক ট্রান্সফারের সহজ সুবিধা।',
        },
        {
          icon: Headphones,
          accent: 'bg-[#EDE9FE] text-[#5B21B6]',
          text: '🤝 সার্বক্ষণিক ও আন্তরিক কাস্টমার সাপোর্ট।',
        },
      ]
    : [
        {
          icon: Zap,
          accent: 'bg-[#FEF3C7] text-[#92400E]',
          text: '⚡️ Ultra-fast payment confirmation on every verified transaction.',
        },
        {
          icon: Lock,
          accent: 'bg-[#E3F2EC] text-[#064C3F]',
          text: '🔒 100% secure, transparent, and policy-compliant transaction guarantee.',
        },
        {
          icon: CreditCard,
          accent: 'bg-[#E0F2FE] text-[#075985]',
          text: '💳 Convenient bKash, Nagad, Rocket, and bank transfer support.',
        },
        {
          icon: Headphones,
          accent: 'bg-[#EDE9FE] text-[#5B21B6]',
          text: '🤝 Dedicated, round-the-clock customer support.',
        },
      ];

  return (
    <div className="space-y-4">
      {/* Main Policy Hero Card */}
      <div className="rounded-2xl bg-gradient-to-br from-[#053E34] via-[#064C3F] to-[#0B6B53] p-4 sm:p-5 text-white shadow-sm space-y-2.5">
        <div className="flex items-start gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-[#F4C553]">
            <BadgeCheck className="h-5 w-5" />
          </span>
          <h4 className="text-sm sm:text-base font-extrabold leading-snug pt-1">
            {bn
              ? 'আমাদের স্বচ্ছতা ও পরিচালনা নীতিমালা:'
              : 'Our Transparency & Operational Policy:'}
          </h4>
        </div>

        <p className="text-xs sm:text-[13px] leading-relaxed text-emerald-50/95">
          {resolvedStatement}
        </p>
      </div>

      {/* Highlights Section */}
      <div className="rounded-2xl border border-[#E3EEE9] bg-[#F8FBFA] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#92400E]">
            <Sparkles className="h-4 w-4" />
          </span>
          <h5 className="text-xs sm:text-sm font-extrabold text-[#0B221D]">
            {bn ? '🌟 আমাদের বিশেষত্বসমূহ:' : '🌟 Our Key Highlights:'}
          </h5>
        </div>

        <ul className="space-y-2">
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.text}
                className="flex items-center gap-3 rounded-xl bg-white border border-[#E8F1ED] p-3 text-xs sm:text-[13px] font-semibold text-[#1F352E]"
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.accent}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="leading-snug">{item.text}</span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Official Telegram Support & Founder Signature */}
      <div className="rounded-2xl border border-[#D4E7DF] bg-[#ECF5F1] p-4 space-y-3">
        <p className="text-xs font-bold text-[#0B221D]">
          {bn
            ? '📩 যেকোনো প্রয়োজনে বা লেনদেনের জন্য সরাসরি যোগাযোগ করুন:'
            : '📩 Contact us directly for any assistance or transactions:'}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white border border-[#D6E8E0] p-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#546E66]">👉 Telegram Support:</p>
            <p className="text-xs sm:text-sm font-extrabold text-[#064C3F] truncate">
              {telegramHandle}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onCopyText(telegramHandle)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#E3F2EC] hover:bg-[#D3EAE0] px-2.5 text-[11px] font-bold text-[#064C3F] cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{bn ? 'কপি' : 'Copy'}</span>
            </button>
            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#0B6B53] hover:bg-[#085743] px-3 text-[11px] font-bold text-white"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{bn ? 'খুলুন' : 'Open'}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-[#2D453E]">
          {bn
            ? 'আমাদের সাথে থাকার জন্য এবং আমাদের ওপর আস্থা রাখার জন্য আপনাদের সকলকে আবারও আন্তরিক ধন্যবাদ ও অভিনন্দন। আপনাদের সফলতা ও সমৃদ্ধি কামনা করছি।'
            : `Thank you again for staying with us and placing your trust in ${brandName}. We wish you continued success and prosperity.`}
        </p>

        <div className="pt-2 text-xs leading-relaxed text-[#2D453E] border-t border-[#D6E8E0]">
          <p className="text-[#546E66]">
            {bn ? 'ধন্যবাদান্তে ও শুভেচ্ছান্তে,' : 'With thanks and best regards,'}
          </p>
          <p className="font-extrabold text-[#064C3F] mt-0.5">{resolvedFounder}</p>
          <p className="text-[11px] font-semibold text-[#415750]">{founderTitle}</p>
          <p className="text-[11px] font-bold text-[#0B6B53]">{brandName} Team</p>
        </div>
      </div>
    </div>
  );
}
