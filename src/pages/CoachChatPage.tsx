/** گفتگو با مربی — Route: /my-coach/chat/:linkId (refreshes every few seconds). */
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowRight, Send } from "lucide-react";
import { coachingService, errorText, type ChatMessage } from "../services/coachingService";

const time = (iso: string) => new Date(iso).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit", hour12: false });

export function CoachChatPage() {
  const { linkId } = useParams();
  const id = Number(linkId);
  const navigate = useNavigate();
  const [msgs, setMsgs] = useState<ChatMessage[] | null>(null);
  const [name, setName] = useState("مربی");
  const [text, setText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    document.title = "FITOPIA | گفتگو با مربی";
    coachingService.chats().then((cs) => { const c = cs.find((x) => x.student_link === id); if (c) setName(c.coach_name); else navigate("/my-coach", { replace: true }); }).catch(() => undefined);
    const pull = () => coachingService.messages(id).then(setMsgs).catch((e) => setErr(errorText(e)));
    void pull();
    const t = setInterval(pull, 6000);
    return () => clearInterval(t);
  }, [id, navigate]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs?.length]);
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true); setErr(null);
    try { const m = await coachingService.send(id, text.trim()); setMsgs((xs) => [...(xs ?? []), m]); setText(""); }
    catch (x) { setErr(errorText(x)); } finally { setSending(false); }
  };
  return (
    <div className="flex h-dvh flex-col bg-[var(--fx-canvas)] text-right" dir="rtl">
      <header className="flex items-center gap-3 border-b border-white/10 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))]">
        <button type="button" onClick={() => navigate(-1)} className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white" aria-label="بازگشت"><ArrowRight size={20} /></button>
        <div><p className="font-extrabold text-white">{name}</p><p className="text-[10.5px] text-white/50">گفتگو با مربی</p></div>
      </header>
      <main className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {msgs == null ? <div className="skeleton h-24 rounded-2xl" aria-busy="true" /> : msgs.length === 0 ? <p className="py-10 text-center text-sm text-white/45">سؤال یا پیامتان را برای مربی بنویسید.</p> : null}
        {(msgs ?? []).map((m) => {
          const mine = m.sender_role === "student";
          return (
            <div key={m.id} className={`flex ${mine ? "justify-start" : "justify-end"}`}>
              <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-[15px] leading-7 ${mine ? "rounded-br-md bg-[var(--fx-brand)] text-black" : "rounded-bl-md bg-white/[0.08] text-white"}`}>
                <p className="whitespace-pre-line break-words">{m.text}</p>
                <p className="text-left text-[10.5px] opacity-60">{time(m.created_at)}{mine && m.read_at ? " ✓✓" : ""}</p>
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </main>
      {err ? <p role="alert" className="px-4 pb-1 text-xs text-[var(--fx-danger)]">{err}</p> : null}
      <form onSubmit={send} className="flex items-end gap-2 border-t border-white/10 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <textarea rows={1} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder="پیام…" aria-label="متن پیام"
          className="min-h-12 flex-1 resize-none rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-[15px] text-white placeholder:text-white/35 focus:border-[var(--fx-brand)] focus:outline-none" />
        <button type="submit" disabled={sending || !text.trim()} className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--fx-brand)] text-black disabled:opacity-40" aria-label="ارسال"><Send size={19} /></button>
      </form>
    </div>
  );
}
