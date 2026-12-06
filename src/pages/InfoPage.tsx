/**
 * Static info pages — Routes: /about · /contact · /terms
 * NOTE: the texts below are PLACEHOLDER drafts (not legally reviewed); replace them with the final content.
 */
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, MessageSquare } from "lucide-react";
import { useAuth } from "../context/AuthContext";

type Key = "about" | "contact" | "terms";
const CONTENT: Record<Key, { title: string; sections: { h: string; p: string[] }[] }> = {
  about: {
    title: "درباره فیتوپیا",
    sections: [
      { h: "فیتوپیا چیست؟", p: ["فیتوپیا یک پلتفرم دسترسی به باشگاه‌های ورزشی است. با یک اشتراک می‌توانید در باشگاه‌های همکار تمرین کنید، بدون اینکه در هر باشگاه جداگانه ثبت‌نام کنید."] },
      { h: "چطور کار می‌کند؟", p: ["باشگاه‌های اطراف را روی نقشه پیدا می‌کنید، اشتراک مناسب را می‌خرید و هنگام ورود به باشگاه یک کد ۵رقمی نشان می‌دهید. با تأیید باشگاه، یک اعتبار از اشتراک شما کم می‌شود."] },
      { h: "هدف ما", p: ["می‌خواهیم ورزش‌کردن ساده‌تر و در دسترس‌تر شود: انتخاب آزادانه‌ی باشگاه و رشته، شفافیت در اعتبار و هزینه، و تجربه‌ای بدون کاغذبازی."] },
    ],
  },
  contact: {
    title: "تماس با ما",
    sections: [
      { h: "پشتیبانی", p: ["سریع‌ترین راه ارتباط با ما ثبت تیکت در بخش پشتیبانی اپ است. پاسخ در همان صفحه نمایش داده می‌شود."] },
      { h: "همکاری باشگاه‌ها", p: ["اگر مدیر باشگاه هستید و می‌خواهید به فیتوپیا بپیوندید، از طریق تیکت پشتیبانی با موضوع «همکاری» به ما پیام دهید."] },
      { h: "راه‌های دیگر", p: ["شماره تماس و نشانی دفتر به‌زودی در این صفحه اعلام می‌شود."] },
    ],
  },
  terms: {
    title: "قوانین و مقررات فیتوپیا",
    sections: [
      { h: "حساب کاربری", p: ["هر شماره موبایل یک حساب دارد و مسئولیت استفاده از حساب با صاحب آن است. اطلاعات پروفایل باید واقعی باشد."] },
      { h: "اشتراک و اعتبار", p: ["هر اشتراک تعداد مشخصی اعتبار ورود و مدت اعتبار دارد. هر ورودِ تأییدشده توسط باشگاه یک اعتبار کم می‌کند. اعتبار استفاده‌نشده پس از پایان مدت اشتراک منقضی می‌شود.", "اگر هنگام داشتن اشتراک فعال اشتراک دیگری بخرید، اشتراک جدید رزرو می‌شود و پس از پایان اشتراک فعلی فعال خواهد شد."] },
      { h: "کد ورود", p: ["کد ورود ۵رقمی و یک‌بارمصرف است و مدت محدودی اعتبار دارد. کد را فقط به پذیرش همان باشگاه نشان دهید و در اختیار دیگران قرار ندهید."] },
      { h: "قوانین باشگاه‌ها", p: ["هر باشگاه قوانین داخلی خود را دارد (ساعت کاری، پوشش، محدودیت جنسیتی رشته‌ها). رعایت آن‌ها الزامی است و باشگاه می‌تواند در صورت تخلف از پذیرش خودداری کند."] },
      { h: "حریم خصوصی", p: ["اطلاعات شما فقط برای ارائه‌ی خدمات فیتوپیا استفاده می‌شود و بدون اجازه‌ی شما در اختیار دیگران قرار نمی‌گیرد."] },
      { h: "تغییر قوانین", p: ["این متن پیش‌نویس است و ممکن است به‌روزرسانی شود. نسخه‌ی نهایی در همین صفحه منتشر خواهد شد."] },
    ],
  },
};

export function InfoPage({ page }: { page: Key }) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const c = CONTENT[page];
  useEffect(() => { document.title = `FITOPIA | ${c.title}`; }, [c.title]);
  return (
    <div className="min-h-dvh bg-[var(--fx-canvas)] px-4 pb-10 pt-[max(1rem,env(safe-area-inset-top))] text-right" dir="rtl">
      <div className="mx-auto w-full max-w-lg space-y-4">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => navigate(-1)} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white" aria-label="بازگشت"><ArrowRight size={20} aria-hidden /></button>
          <h1 className="fx-page-title font-extrabold">{c.title}</h1>
        </div>
        {c.sections.map((s) => (
          <section key={s.h} className="space-y-2 rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] p-4">
            <h2 className="text-sm font-bold text-white">{s.h}</h2>
            {s.p.map((t, i) => <p key={i} className="text-[13px] leading-7 text-white/70">{t}</p>)}
          </section>
        ))}
        {page === "contact" && isAuthenticated ? (
          <button type="button" onClick={() => navigate("/support")} className="btn btn-primary inline-flex min-h-12 w-full items-center justify-center gap-2 text-sm font-bold"><MessageSquare size={17} aria-hidden /> ثبت تیکت پشتیبانی</button>
        ) : null}
      </div>
    </div>
  );
}
