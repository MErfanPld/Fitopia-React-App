import { parseDescription } from "../utils/richText";

/** Renders API descriptions via typed blocks (plain React elements, no dangerouslySetInnerHTML). RTL, readable leading. */
export function RichText({ text }: { text: string | null | undefined }) {
  const blocks = parseDescription(text);
  if (blocks.length === 0) return <p className="text-sm text-white/60">توضیحاتی ثبت نشده است.</p>;
  return (
    <div className="space-y-3 text-right text-[14px] leading-8 text-white/75" dir="rtl">
      {blocks.map((b, i) => {
        if (b.type === "heading") return <h3 key={i} className="pt-1 text-[15px] font-extrabold text-white">{b.text}</h3>;
        if (b.type === "list") {
          const L = b.ordered ? "ol" : "ul";
          return (
            <L key={i} className={`space-y-1.5 pe-1 ${b.ordered ? "list-decimal" : "list-disc"} ps-5 marker:text-primary`}>
              {b.items.map((it, k) => <li key={k}>{it}</li>)}
            </L>
          );
        }
        return <p key={i}>{b.text}</p>;
      })}
    </div>
  );
}
