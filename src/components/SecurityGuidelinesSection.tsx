import {
  AlertTriangle,
  Copy,
  ExternalLink,
  Globe,
  Handshake,
  Lock,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { getTelegramUrl, normalizeTelegramHandle, type Language } from '../types';

interface SecurityGuidelinesSectionProps {
  lang: Language;
  onCopyText: (value: string) => void;
  brandName?: string;
  officialTelegramHandle?: string;
  founderName?: string;
  founderTitle?: string;
}

export function SecurityGuidelinesSection({
  lang,
  onCopyText,
  brandName = 'International Earning Pay',
  officialTelegramHandle = '@International_Earning_Pay',
  founderName,
  founderTitle = 'Founder & CEO',
}: SecurityGuidelinesSectionProps) {
  const bn = lang === 'bn';
  const telegramHandle = normalizeTelegramHandle(officialTelegramHandle);
  const telegramUrl = getTelegramUrl(telegramHandle);
  const resolvedFounder =
    founderName?.trim() ||
    (bn ? 'ক্যাপ্টেন ডিএম মোঃ হাবিবুর রহমান' : 'Captain DM Md. Habibur Rahman');

  const sections = bn
    ? [
        {
          id: 'device',
          icon: Lock,
          accent: 'bg-[#E3F2EC] text-[#064C3F]',
          title: '🔐 ১. অ্যাকাউন্ট ও ডিভাইস সুরক্ষা নির্দেশনা:',
          items: [
            {
              heading: 'টু-ফ্যাক্টর অথেনটিকেশন (2FA) চালু রাখুন:',
              body: 'আপনার টেলিগ্রাম (Telegram), ইমেইল (Gmail) এবং বাইনান্স (Binance) অ্যাকাউন্টে অবশ্যই 2-Step Verification (2FA) এবং শক্তিশালী পাসওয়ার্ড ব্যবহার করুন।',
            },
            {
              heading: 'পিন, পাসওয়ার্ড ও ওটিপি (OTP) গোপন রাখুন:',
              body: 'আপনার বিকাশ (bKash), নগদ (Nagad), রকেট (Rocket), ব্যাংক অ্যাকাউন্ট বা বাইনান্সের পিন, পাসওয়ার্ড কিংবা ওটিপি কোড কখনোই কারও সাথে শেয়ার করবেন না। মনে রাখবেন, আমাদের কোনো অ্যাডমিন বা সাপোর্ট প্রতিনিধি কখনোই আপনার কাছে পিন, পাসওয়ার্ড বা ওটিপি চাইবে না।',
            },
            {
              heading: 'অপরিচিত ডিভাইসে লগইন এড়িয়ে চলুন:',
              body: 'অন্য কারও মোবাইল বা কম্পিউটার থেকে আপনার টেলিগ্রাম বা ফাইন্যান্সিয়াল অ্যাকাউন্টে লগইন করবেন না। প্রয়োজনে ব্যবহারের পরপরই লগআউট করুন।',
            },
            {
              heading: 'স্ক্রিন শেয়ারিং থেকে বিরত থাকুন:',
              body: 'অপরিচিত কারও সাথে কল চলাকালীন মোবাইলের স্ক্রিন শেয়ার (Screen Share) করবেন না, এতে আপনার গোপন তথ্য ও ওটিপি ফাঁস হয়ে যেতে পারে।',
            },
          ],
        },
        {
          id: 'transaction',
          icon: Handshake,
          accent: 'bg-[#FEF3C7] text-[#92400E]',
          title: '🤝 ২. লেনদেন ও যোগাযোগ সংক্রান্ত নির্দেশনা:',
          items: [
            {
              heading: 'একমাত্র অফিশিয়াল সাপোর্টে যোগাযোগ করুন:',
              body: `আমাদের একমাত্র অফিশিয়াল টেলিগ্রাম সাপোর্ট হলো ${telegramHandle}। এর বাইরে অন্য কোনো আইডি, গ্রুপ বা ইনবক্সে কেউ আগে থেকে মেসেজ দিয়ে লেনদেন করতে চাইলে তা এড়িয়ে চলুন। (মনে রাখবেন, আমরা কখনোই ইউজারকে আগে থেকে ইনবক্সে মেসেজ দিই না)।`,
            },
            {
              heading: 'ইউজারনেম ভালোভাবে যাচাই করুন:',
              body: `প্রতারকরা হুবহু আমাদের লোগো ও নাম ব্যবহার করে ফেক আইডি খুলতে পারে। তাই মেসেজ দেওয়ার আগে বানান ও ইউজারনেম (${telegramHandle}) শতভাগ নিশ্চিত হয়ে নিন।`,
            },
            {
              heading: 'প্রতিবার নতুন নম্বর নিশ্চিত হোন:',
              body: 'ডলার কেনা-বেচার পূর্বে প্রতিবার আমাদের অফিশিয়াল সাপোর্ট থেকে বর্তমান রেট এবং টাকা বা ডলার পাঠানোর নম্বর/ওয়ালেট অ্যাড্রেস জেনে নিন। আগের সেভ করা কোনো নম্বরে না জেনে টাকা পাঠাবেন না।',
            },
            {
              heading: 'পেমেন্টের প্রমাণ সংরক্ষণ করুন:',
              body: 'লেনদেন সম্পন্ন করার পর ট্রানজেকশন আইডি (TrxID) এবং পেমেন্টের স্পষ্ট স্ক্রিনশট সংরক্ষণ করে আমাদের অফিশিয়াল সাপোর্টে পাঠান। এডিট করা বা ভুয়া স্ক্রিনশট প্রদান করলে অ্যাকাউন্ট স্থায়ীভাবে ব্লক করা হবে।',
            },
            {
              heading: 'নিজস্ব অ্যাকাউন্ট থেকে লেনদেন করুন:',
              body: 'নিরাপত্তার স্বার্থে আপনার নিজের বিকাশ, নগদ, রকেট বা ব্যাংক অ্যাকাউন্ট থেকে লেনদেন করার চেষ্টা করুন। তৃতীয় পক্ষের (Third-party) অ্যাকাউন্ট ব্যবহার করে লেনদেন করলে ভেরিফিকেশনের প্রয়োজন হতে পারে।',
            },
          ],
        },
        {
          id: 'phishing',
          icon: Globe,
          accent: 'bg-[#E0F2FE] text-[#075985]',
          title: '🌐 ৩. অনলাইন প্রতারণা ও ফিশিং প্রতিরোধ নির্দেশনা:',
          items: [
            {
              heading: 'সন্দেহজনক লিংকে ক্লিক করবেন না:',
              body: 'টেলিগ্রাম, হোয়াটসঅ্যাপ বা মেসেঞ্জারে আসা কোনো অপরিচিত লিংক, বোনাস অফার বা ফিশিং লিংকে ক্লিক করবেন না।',
            },
            {
              heading: 'অস্বাভাবিক রেটের লোভে পড়বেন না:',
              body: 'বাজারদরের চেয়ে অস্বাভাবিক বেশি বা কম রেটে কেউ ডলার কেনা-বেচার অফার দিলে বুঝবেন সেটি নিশ্চিত প্রতারণার ফাঁদ।',
            },
            {
              heading: 'টেলিগ্রাম প্রাইভেসি সেটিংস ঠিক রাখুন:',
              body: 'আপনার টেলিগ্রামের Settings > Privacy and Security অপশনে গিয়ে ফোন নম্বর হাইড (Nobody) রাখুন এবং অপরিচিত কেউ যেন আপনাকে যেকোনো গ্রুপে অ্যাড করতে না পারে তা বন্ধ করে রাখুন।',
            },
          ],
        },
      ]
    : [
        {
          id: 'device',
          icon: Lock,
          accent: 'bg-[#E3F2EC] text-[#064C3F]',
          title: '🔐 1. Account & Device Protection Guidelines:',
          items: [
            {
              heading: 'Enable Two-Factor Authentication (2FA):',
              body: 'Always enable 2-Step Verification (2FA) and use a strong password on your Telegram, Gmail, and Binance accounts.',
            },
            {
              heading: 'Keep PIN, Password & OTP Private:',
              body: 'Never share your bKash, Nagad, Rocket, bank, or Binance PIN, password, or OTP code with anyone. Our admins or support agents will never ask you for your PIN, password, or OTP.',
            },
            {
              heading: 'Avoid Logging In on Unknown Devices:',
              body: 'Do not sign in to your Telegram or financial accounts from someone else’s phone or computer. If unavoidable, log out immediately after use.',
            },
            {
              heading: 'Avoid Screen Sharing:',
              body: 'Never share your mobile screen during a call with an unknown person, as this can expose your confidential data and OTP codes.',
            },
          ],
        },
        {
          id: 'transaction',
          icon: Handshake,
          accent: 'bg-[#FEF3C7] text-[#92400E]',
          title: '🤝 2. Transaction & Communication Guidelines:',
          items: [
            {
              heading: 'Contact Only Official Support:',
              body: `Our only official Telegram support handle is ${telegramHandle}. Ignore any other ID, group, or unsolicited DM offering transactions (we never message users first in DMs).`,
            },
            {
              heading: 'Verify the Username Carefully:',
              body: `Scammers may copy our logo and name to create fake accounts. Double-check the exact spelling and username (${telegramHandle}) before messaging.`,
            },
            {
              heading: 'Confirm Current Number Before Every Transfer:',
              body: 'Always verify the current rate and payment number/wallet address from official support before buying or selling USD. Never send money to a previously saved number without checking.',
            },
            {
              heading: 'Keep Payment Proof:',
              body: 'After completing a payment, save the Transaction ID (TrxID) and a clear screenshot and submit them to official support. Submitting edited or fake screenshots will result in a permanent ban.',
            },
            {
              heading: 'Transact From Your Own Account:',
              body: 'For security, use your own bKash, Nagad, Rocket, or bank account. Using third-party accounts may require additional verification.',
            },
          ],
        },
        {
          id: 'phishing',
          icon: Globe,
          accent: 'bg-[#E0F2FE] text-[#075985]',
          title: '🌐 3. Fraud & Phishing Prevention Guidelines:',
          items: [
            {
              heading: 'Do Not Click Suspicious Links:',
              body: 'Never click unfamiliar links, fake bonus offers, or phishing URLs received on Telegram, WhatsApp, or Messenger.',
            },
            {
              heading: 'Avoid Unrealistic Rate Offers:',
              body: 'Anyone offering USD buy/sell rates unusually higher or lower than market rates is running a scam trap.',
            },
            {
              heading: 'Secure Your Telegram Privacy Settings:',
              body: 'Go to Telegram Settings > Privacy and Security, set your phone number visibility to Nobody, and restrict unknown users from adding you to groups.',
            },
          ],
        },
      ];

  return (
    <div className="pt-4 border-t border-[#E4EFEA] space-y-4">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-[#053E34] via-[#064C3F] to-[#0B6B53] p-4 text-white shadow-sm space-y-2.5">
        <div className="flex items-start gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-[#F4C553]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <h4 className="text-sm sm:text-[15px] font-extrabold leading-snug">
            {bn
              ? '🛡️ জরুরি নিরাপত্তা নির্দেশিকা: আপনার অ্যাকাউন্ট ও লেনদেন শতভাগ সুরক্ষিত রাখুন! 🔒'
              : '🛡️ Urgent Security Guidelines: Keep Your Account & Transactions 100% Safe! 🔒'}
          </h4>
        </div>

        <div className="space-y-1.5 text-xs leading-relaxed text-emerald-50/95">
          <p className="font-semibold text-[#FDE68A]">
            {bn
              ? 'সম্মানিত ইউজারবৃন্দ, আসসালামু আলাইকুম ও আন্তরিক শুভেচ্ছা।'
              : 'Respected Users, Assalamu Alaikum & Warm Greetings.'}
          </p>
          <p>
            {bn
              ? 'International Earning Pay সর্বদা আপনাদের কষ্টার্জিত অর্থ এবং ব্যক্তিগত তথ্যের সর্বোচ্চ নিরাপত্তাকে প্রাধান্য দেয়। বর্তমান সময়ে অনলাইন প্ল্যাটফর্মে প্রতারক চক্রের দৌরাত্ম্য বেড়ে যাওয়ায়, আপনাদের অ্যাকাউন্ট ও লেনদেন সম্পূর্ণ ঝুঁকিমুক্ত রাখতে নিচের ধারাবাহিক ও বিস্তারিত নির্দেশনাবলি কঠোরভাবে মেনে চলার জন্য অনুরোধ করা হচ্ছে:'
              : 'International Earning Pay always prioritizes the highest security of your hard-earned funds and personal information. Due to rising online scams, please strictly follow the detailed guidelines below to keep your account and transactions risk-free:'}
          </p>
        </div>
      </div>

      {/* Numbered Guideline Sections */}
      <div className="space-y-3">
        {sections.map((section) => {
          const SectionIcon = section.icon;
          return (
            <div
              key={section.id}
              className="rounded-2xl border border-[#E3EEE9] bg-[#F8FBFA] p-4 space-y-3"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${section.accent}`}
                >
                  <SectionIcon className="h-4 w-4" />
                </span>
                <h5 className="text-xs sm:text-sm font-extrabold text-[#0B221D] leading-snug">
                  {section.title}
                </h5>
              </div>

              <ul className="space-y-2.5">
                {section.items.map((item) => (
                  <li
                    key={item.heading}
                    className="rounded-xl bg-white border border-[#E8F1ED] p-3 text-xs leading-relaxed text-[#2D453E]"
                  >
                    <p className="font-bold text-[#064C3F]">{item.heading}</p>
                    <p className="mt-0.5 text-[#415750]">{item.body}</p>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {/* Emergency Warning */}
      <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 space-y-2 text-xs leading-relaxed">
        <div className="flex items-center gap-2 font-extrabold text-[#B42318]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{bn ? '⚠️ জরুরি সতর্কবার্তা:' : '⚠️ Urgent Warning:'}</span>
        </div>
        <p className="text-[#7F1D1D]">
          {bn
            ? `উপরোক্ত নির্দেশনাবলি অমান্য করে বা আমাদের অফিশিয়াল সাপোর্ট (${telegramHandle}) ব্যতীত অন্য কারও মাধ্যমে লেনদেন করে কোনো ইউজার প্রতারিত হলে ${brandName} কর্তৃপক্ষ কোনোভাবেই দায়ী থাকবে না।`
            : `${brandName} will not be liable if any user is scammed after ignoring the guidelines above or transacting with anyone other than our official support (${telegramHandle}).`}
        </p>
        <p className="font-semibold text-[#991B1B]">
          {bn
            ? 'আপনাদের সচেতনতাই আমাদের সম্মিলিত নিরাপত্তার মূল চাবিকাঠি। নিরাপদ থাকুন, সচেতন থাকুন এবং আমাদের সাথে নিশ্চিন্তে লেনদেন করুন।'
            : 'Your awareness is the key to our collective security. Stay alert, stay safe, and transact confidently with us.'}
        </p>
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
            <p className="text-[11px] font-semibold text-[#546E66]">
              {bn ? '👉 Official Telegram Support:' : '👉 Official Telegram Support:'}
            </p>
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

        <div className="pt-1 text-xs leading-relaxed text-[#2D453E] border-t border-[#D6E8E0]">
          <p className="text-[#546E66]">{bn ? 'ধন্যবাদান্তে ও শুভেচ্ছান্তে,' : 'With thanks and best regards,'}</p>
          <p className="font-extrabold text-[#064C3F] mt-0.5">{resolvedFounder}</p>
          <p className="text-[11px] font-semibold text-[#415750]">
            {founderTitle} · {brandName}
          </p>
        </div>
      </div>
    </div>
  );
}
