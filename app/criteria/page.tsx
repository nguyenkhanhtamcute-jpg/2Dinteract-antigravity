"use client";

import { useLanguage } from "@/components/language-provider";
import { BANDS, MODE_CRITERIA, SCORE_RULES } from "@/lib/criteria";

const COPY = {
  en: {
    title: "How your score is calculated",
    lead: "Every score is a sum of named criteria with fixed weights. Nothing is hidden: these are the exact rules the app uses today.",
    modes: { turn: "Turn-based and One-by-one", part2: "Speaking Part 2" },
    weight: "of score",
    rulesTitle: "Caps and penalties",
    bandsTitle: "What the number means",
    noteTitle: "Good to know",
    note: "The score is computed by fixed rules in your browser, not by AI. It checks length, pace, fillers, key phrases and a list of common word-for-word mistakes. It does not yet judge grammar or meaning in depth.",
  },
  vi: {
    title: "Điểm của em được tính thế nào",
    lead: "Mỗi điểm là tổng của các tiêu chí có tên và trọng số rõ ràng. Không có gì ẩn: đây là đúng các quy tắc app đang dùng.",
    modes: { turn: "Luân phiên và Phát từng câu", part2: "Speaking Part 2" },
    weight: "tổng điểm",
    rulesTitle: "Giới hạn và điểm trừ",
    bandsTitle: "Ý nghĩa của con số",
    noteTitle: "Cần biết",
    note: "Điểm được tính bằng quy tắc cố định ngay trên trình duyệt, không phải bằng AI. App kiểm tra độ dài, tốc độ, từ đệm, cụm từ gợi ý và danh sách lỗi dịch từng chữ phổ biến. App chưa đánh giá sâu ngữ pháp hay ý nghĩa.",
  },
} as const;

export default function CriteriaPage() {
  const { lang } = useLanguage();
  const c = COPY[lang];

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{c.title}</h1>
        <p className="mt-2 text-muted-foreground">{c.lead}</p>
      </header>

      {MODE_CRITERIA.map(({ mode, criteria }) => (
        <section key={mode} aria-labelledby={`mode-${mode}`}>
          <h2 id={`mode-${mode}`} className="text-lg font-semibold text-foreground">
            {c.modes[mode]}
          </h2>
          <ul className="mt-4 divide-y rounded-lg border bg-card">
            {criteria.map((item) => (
              <li key={item.id} className="grid gap-1 p-5 sm:grid-cols-[7rem_1fr] sm:gap-6">
                <p className="text-2xl font-bold tabular-nums text-primary">
                  {item.weight}%
                  <span className="block text-xs font-medium text-muted-foreground">{c.weight}</span>
                </p>
                <div>
                  <h3 className="font-semibold text-foreground">{item[lang].name}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-foreground/85">{item[lang].how}</p>
                  <p className="mt-2 rounded-md bg-muted px-3 py-2 text-sm leading-relaxed text-muted-foreground">
                    {item[lang].scale}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section aria-labelledby="rules-heading">
        <h2 id="rules-heading" className="text-lg font-semibold text-foreground">{c.rulesTitle}</h2>
        <ul className="mt-4 space-y-2 text-sm leading-relaxed text-foreground/85">
          {SCORE_RULES.map((rule) => (
            <li key={rule.en} className="rounded-lg border bg-card px-4 py-3">{rule[lang]}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="bands-heading">
        <h2 id="bands-heading" className="text-lg font-semibold text-foreground">{c.bandsTitle}</h2>
        <dl className="mt-4 grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-3">
          {BANDS.map((band) => (
            <div key={band.min} className="bg-card p-4">
              <dt className={`text-xl font-bold tabular-nums ${band.tone}`}>{band.min === 0 ? "0–59" : band.min === 60 ? "60–79" : "80–100"}</dt>
              <dd className="mt-1 text-sm text-foreground/85">{band[lang]}</dd>
            </div>
          ))}
        </dl>
      </section>

      <aside className="rounded-lg bg-accent px-5 py-4 text-sm leading-relaxed text-accent-foreground">
        <p className="font-semibold">{c.noteTitle}</p>
        <p className="mt-1">{c.note}</p>
      </aside>
    </div>
  );
}
