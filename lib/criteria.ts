/**
 * Public description of how scores are computed. Keep in sync with
 * lib/scoring.ts: the numbers below are the real weights and thresholds.
 */
export interface Criterion {
  id: string;
  weight: number; // share of the final score, in percent
  en: { name: string; how: string; scale: string };
  vi: { name: string; how: string; scale: string };
}

export interface ModeCriteria {
  mode: "turn" | "part2";
  criteria: Criterion[];
}

const naturalness: Criterion = {
  id: "naturalness",
  weight: 40,
  en: {
    name: "Naturalness",
    how: "Length of the answer (40%), speaking pace (25%) and filler words such as um, uh, you know (35%).",
    scale: "10–45 words = full length score. 90–170 words per minute = full pace score. Each filler lowers the filler score by 500 / total words points.",
  },
  vi: {
    name: "Độ tự nhiên",
    how: "Độ dài câu trả lời (40%), tốc độ nói (25%) và từ đệm như um, uh, you know (35%).",
    scale: "10–45 từ = đủ điểm độ dài. 90–170 từ/phút = đủ điểm tốc độ. Mỗi từ đệm trừ (500 / tổng số từ) điểm ở phần từ đệm.",
  },
};

export const MODE_CRITERIA: ModeCriteria[] = [
  {
    mode: "turn",
    criteria: [
      naturalness,
      {
        id: "context",
        weight: 30,
        en: {
          name: "Answers the question",
          how: "How many content words of the question appear in your answer, plus a bonus for using a key phrase.",
          scale: "Starts at 35, up to +50 for matching the question's words, +20 for any key phrase. Answers under 4 words are capped at 40.",
        },
        vi: {
          name: "Đúng trọng tâm",
          how: "Câu trả lời có dùng các từ chính của câu hỏi không, cộng thêm điểm nếu dùng cụm từ gợi ý.",
          scale: "Khởi điểm 35, tối đa +50 nếu khớp từ của câu hỏi, +20 nếu dùng cụm từ gợi ý. Câu dưới 4 từ bị giới hạn tối đa 40.",
        },
      },
      {
        id: "phrases",
        weight: 30,
        en: {
          name: "Key phrases",
          how: "The unit lists useful phrases (for example “a balanced diet”). Using them shows topic vocabulary.",
          scale: "No phrase = 28, one phrase = 86, two or more = 100.",
        },
        vi: {
          name: "Cụm từ gợi ý",
          how: "Mỗi Unit có vài cụm từ hay (ví dụ “a balanced diet”). Dùng được chúng cho thấy em nắm từ vựng của chủ đề.",
          scale: "Không dùng cụm nào = 28, một cụm = 86, từ hai cụm trở lên = 100.",
        },
      },
    ],
  },
  {
    mode: "part2",
    criteria: [
      {
        id: "development",
        weight: 30,
        en: {
          name: "Idea development",
          how: "Whether the talk is long enough and spread over several sentences.",
          scale: "70+ words and 4+ sentences = 100. 40+ words and 3+ sentences = 88. 25+ words = 64. 12+ words = 46. Less = 32.",
        },
        vi: {
          name: "Phát triển ý",
          how: "Bài nói có đủ dài và trải qua nhiều câu không.",
          scale: "70+ từ và 4+ câu = 100. 40+ từ và 3+ câu = 88. 25+ từ = 64. 12+ từ = 46. Ít hơn = 32.",
        },
      },
      {
        id: "coherence",
        weight: 20,
        en: {
          name: "Coherence",
          how: "Linking words such as because, for example, however, as a result.",
          scale: "3+ linking words = 100, two = 86, one = 70. None but 3+ sentences = 56. Otherwise 42.",
        },
        vi: {
          name: "Mạch lạc",
          how: "Có dùng từ nối như because, for example, however, as a result không.",
          scale: "3+ từ nối = 100, hai từ = 86, một từ = 70. Không có từ nối nhưng 3+ câu = 56. Còn lại = 42.",
        },
      },
      {
        id: "phrases2",
        weight: 35,
        en: {
          name: "Key phrases",
          how: "Share of the unit's key phrases you used.",
          scale: "Score = phrases used / phrases listed × 100.",
        },
        vi: {
          name: "Cụm từ gợi ý",
          how: "Tỉ lệ cụm từ gợi ý của Unit mà em đã dùng.",
          scale: "Điểm = số cụm đã dùng / số cụm trong đề × 100.",
        },
      },
      {
        id: "fluency",
        weight: 15,
        en: {
          name: "Fluency",
          how: "Pace and filler words over the whole talk.",
          scale: "20+ words, 95–170 wpm and at most 2 fillers = 100. 4+ fillers, or faster than 190 or slower than 80 wpm = 48. Otherwise 74.",
        },
        vi: {
          name: "Độ trôi chảy",
          how: "Tốc độ và từ đệm trong cả bài nói.",
          scale: "20+ từ, 95–170 từ/phút và tối đa 2 từ đệm = 100. 4+ từ đệm, hoặc nhanh hơn 190 / chậm hơn 80 từ/phút = 48. Còn lại = 74.",
        },
      },
    ],
  },
];

export interface Rule {
  en: string;
  vi: string;
}

/** Caps and penalties applied after the weighted sum. */
export const SCORE_RULES: Rule[] = [
  {
    en: "Each word-for-word translation mistake (for example “open the light”) subtracts 14 points, and the turn can score at most 74.",
    vi: "Mỗi lỗi dịch từng chữ (ví dụ “open the light”) trừ 14 điểm, và lượt đó tối đa chỉ được 74 điểm.",
  },
  {
    en: "One-by-one mode: saying more than one sentence caps the score at 62.",
    vi: "Chế độ Phát từng câu: nói quá một câu thì tối đa 62 điểm.",
  },
  {
    en: "No words recognised = 0 points.",
    vi: "Không nhận được từ nào = 0 điểm.",
  },
];

export const BANDS = [
  { min: 80, en: "Strong answer", vi: "Trả lời rất tốt", tone: "text-success" },
  { min: 60, en: "Good, with a few fixes", vi: "Khá tốt, còn vài chỗ cần sửa", tone: "text-warning" },
  { min: 0, en: "Keep practising", vi: "Cần luyện thêm", tone: "text-destructive" },
];
