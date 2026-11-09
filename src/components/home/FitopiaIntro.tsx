import { CreditCard, Dumbbell, KeyRound, MapPin, Sparkles, Ticket, type LucideIcon } from "lucide-react";

const SECTIONS: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Sparkles, title: "معرفی فیتوپیا", body: "فیتوپیا راه ساده‌ی پیدا کردن و استفاده از باشگاه‌های ورزشی است. به‌جای ثبت‌نام جداگانه در هر باشگاه، با یک اشتراک وارد باشگاه‌های همکار می‌شوید." },
  { icon: MapPin, title: "دسترسی به باشگاه‌های متنوع", body: "باشگاه‌های اطراف خود را روی نقشه ببینید، آدرس، امکانات و ساعت کار را مقایسه کنید و با مسیریابی نشان مستقیم به آن‌ها برسید." },
  { icon: Dumbbell, title: "انتخاب رشته ورزشی", body: "هر باشگاه رشته‌ها، مربیان و برنامه‌ی کلاس‌ها را مشخص کرده است. محدودیت جنسیتی هر رشته را هم قبل از رفتن می‌بینید." },
  { icon: Ticket, title: "اشتراک‌های ورزشی", body: "اشتراک‌ها بر اساس مدت، تعداد اعتبار و باشگاه‌های شامل‌شده تعریف می‌شوند. اشتراک مناسب را انتخاب کنید و فهرست باشگاه‌هایش را قبل از خرید ببینید." },
  { icon: KeyRound, title: "مدیریت اعتبار", body: "هر ورود تأییدشده یک اعتبار از اشتراک شما کم می‌کند. کد ۵رقمی را در باشگاه نشان می‌دهید؛ اعتبار باقی‌مانده، انقضا و تاریخچه‌ی استفاده همیشه در دسترس است." },
  { icon: CreditCard, title: "تجربه ساده و هوشمند", body: "کشف باشگاه با نقشه، ورود دیجیتال با کد و به‌روزرسانی آنی وضعیت اعتبار — بدون کارت فیزیکی و بدون کاغذبازی." },
];

export function FitopiaIntro() {
  return (
    <section aria-labelledby="fitopia-intro-title" className="space-y-3 pt-2">
      <div className="space-y-1 text-right">
        <h2 id="fitopia-intro-title" className="text-lg font-extrabold text-white">فیتوپیا چیست؟</h2>
        <p className="text-xs leading-6 text-white/60">دسترسی ساده به باشگاه‌های ورزشی، با یک اشتراک.</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {SECTIONS.map(({ icon: Icon, title, body }) => (
          <article key={title} className="rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] p-4 text-right">
            <div className="mb-2.5 flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"><Icon size={18} aria-hidden /></span>
              <h3 className="text-sm font-bold text-white">{title}</h3>
            </div>
            <p className="text-[13px] leading-7 text-white/65">{body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
