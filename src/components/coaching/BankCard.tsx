/** Iranian bank card visual — colour and name come from the card's BIN (first digits), like real Iranian cards. */
export const BANKS: Record<string, { name: string; from: string; to: string; ink?: string }> = {
  melli: { name: "بانک ملی", from: "#0f3f86", to: "#1e63c7" },
  sepah: { name: "بانک سپه", from: "#0a2f5c", to: "#e2a400" },
  tosee_saderat: { name: "بانک توسعه صادرات", from: "#0b5e3b", to: "#2aa36b" },
  sanat_madan: { name: "بانک صنعت و معدن", from: "#173f6b", to: "#3a7fbf" },
  keshavarzi: { name: "بانک کشاورزی", from: "#1d6b2a", to: "#7cbf3a" },
  maskan: { name: "بانک مسکن", from: "#b35a00", to: "#f39a1e" },
  post: { name: "پست‌بانک", from: "#0d6b3c", to: "#36b37e" },
  tosee_taavon: { name: "بانک توسعه تعاون", from: "#0e5c63", to: "#2fa6ad" },
  eghtesad_novin: { name: "بانک اقتصاد نوین", from: "#4a1f6e", to: "#8e4fc2" },
  parsian: { name: "بانک پارسیان", from: "#7a1022", to: "#c23a4d" },
  pasargad: { name: "بانک پاسارگاد", from: "#1b1b1b", to: "#3a3a3a", ink: "#f2c200" },
  karafarin: { name: "بانک کارآفرین", from: "#0f5a37", to: "#58b26b" },
  saman: { name: "بانک سامان", from: "#0077b8", to: "#2fb3e8" },
  sina: { name: "بانک سینا", from: "#123d7a", to: "#2d7bd1" },
  sarmayeh: { name: "بانک سرمایه", from: "#3a2a12", to: "#a07a3a" },
  ayandeh: { name: "بانک آینده", from: "#5b2a0e", to: "#c4622a" },
  shahr: { name: "بانک شهر", from: "#8a0f16", to: "#e03a3a" },
  dey: { name: "بانک دی", from: "#00585f", to: "#14a3a8" },
  saderat: { name: "بانک صادرات", from: "#0c2a6b", to: "#2747a8" },
  mellat: { name: "بانک ملت", from: "#9e0b1f", to: "#e3283f" },
  tejarat: { name: "بانک تجارت", from: "#123a7a", to: "#3b6fd1" },
  refah: { name: "بانک رفاه", from: "#0a5260", to: "#2a9aa6" },
  ansar: { name: "بانک انصار", from: "#1e4d2b", to: "#4e9a5b" },
  iran_zamin: { name: "بانک ایران‌زمین", from: "#4b2a6b", to: "#9b6ad1" },
  resalat: { name: "بانک رسالت", from: "#1a5b8a", to: "#47a2d9" },
  mehr_iran: { name: "بانک مهر ایران", from: "#0f6b4f", to: "#2fc28f" },
  gardeshgari: { name: "بانک گردشگری", from: "#7a2a10", to: "#e0753a" },
  hekmat: { name: "بانک حکمت", from: "#163a5f", to: "#4b84b8" },
  kosar: { name: "مؤسسه کوثر", from: "#2a4b2a", to: "#6aa36a" },
  melal: { name: "مؤسسه ملل", from: "#34306b", to: "#6c66c2" },
  noor: { name: "مؤسسه نور", from: "#5b4a0e", to: "#c9a82a" },
  khavarmianeh: { name: "بانک خاورمیانه", from: "#1f3b4d", to: "#4f86a6" },
};
// BIN (6 digits) → bank code; mirrors the backend list so the card colours while typing.
const BIN: Record<string, string> = {
  "603799": "melli", "589210": "sepah", "627648": "tosee_saderat", "207177": "tosee_saderat", "627961": "sanat_madan",
  "603770": "keshavarzi", "639217": "keshavarzi", "628023": "maskan", "627760": "post", "502908": "tosee_taavon",
  "627412": "eghtesad_novin", "622106": "parsian", "639194": "parsian", "627884": "parsian", "502229": "pasargad",
  "639347": "pasargad", "627488": "karafarin", "502910": "karafarin", "621986": "saman", "639346": "sina", "639607": "sarmayeh",
  "636214": "ayandeh", "502806": "shahr", "504706": "shahr", "502938": "dey", "603769": "saderat", "610433": "mellat",
  "991975": "mellat", "627353": "tejarat", "585983": "tejarat", "589463": "refah", "627381": "ansar", "505785": "iran_zamin",
  "504172": "resalat", "606373": "mehr_iran", "505416": "gardeshgari", "636949": "hekmat", "505801": "kosar", "606256": "melal",
  "507677": "noor", "585947": "khavarmianeh",
};
export function bankOf(cardNumber: string): string {
  const d = (cardNumber || "").replace(/\D/g, "");
  if (BIN[d.slice(0, 6)]) return BIN[d.slice(0, 6)];
  const four = Object.entries(BIN).filter(([b]) => b.startsWith(d.slice(0, 4)) && d.length >= 4).map(([, c]) => c);
  return new Set(four).size === 1 ? four[0] : "";
}
export const toLatinDigits = (s: string) => s.replace(/[۰-۹]/g, (c) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(c))).replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c)));
export const groupCard = (d: string) => d.replace(/\D/g, "").slice(0, 16).replace(/(.{4})(?=.)/g, "$1 ");

export function BankCardView({ number, holder, bankCode, sheba, compact, children }: {
  number: string; holder?: string; bankCode?: string; sheba?: string; compact?: boolean; children?: React.ReactNode;
}) {
  const code = bankCode || bankOf(number);
  const b = BANKS[code] ?? { name: number.replace(/\D/g, "").length >= 6 ? "بانک نامشخص" : "شمارهٔ کارت", from: "#2a2a2e", to: "#4a4a52" };
  return (
    <div className={`bank-card ${compact ? "compact" : ""}`} dir="rtl" style={{ background: `linear-gradient(135deg, ${b.from}, ${b.to})`, color: b.ink ?? "#fff" }}>
      <div className="flex items-start justify-between gap-2">
        <span className="text-[0.9rem] font-extrabold">{b.name}</span>
        <span className="chip" aria-hidden />
      </div>
      <p dir="ltr" className="bank-card-number num">{groupCard(number) || "•••• •••• •••• ••••"}</p>
      <div className="flex items-end justify-between gap-2">
        <span className="min-w-0 truncate text-[0.85rem] font-semibold opacity-95">{holder || "نام دارندهٔ کارت"}</span>
        {sheba ? <span dir="ltr" className="truncate text-[0.62rem] opacity-80">{sheba}</span> : null}
      </div>
      {children}
    </div>
  );
}
