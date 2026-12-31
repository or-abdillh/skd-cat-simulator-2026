export type SubtestKey = 'TWK' | 'TIU' | 'TKP';

export type OptionKey = 'A' | 'B' | 'C' | 'D' | 'E';

export const SUBTEST_ORDER: SubtestKey[] = ['TWK', 'TIU', 'TKP'];

export const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D', 'E'];

export const SUBTEST_LABELS: Record<SubtestKey, string> = {
  TWK: 'Tes Wawasan Kebangsaan',
  TIU: 'Tes Intelegensia Umum',
  TKP: 'Tes Karakteristik Pribadi',
};

export const OFFICIAL_STANDARD_2026: Record<
  SubtestKey,
  {
    jumlahSoal: number;
    skorMaksimal: number;
    passingGrade: number;
    sistemPenilaian: string;
  }
> = {
  TWK: {
    jumlahSoal: 30,
    skorMaksimal: 150,
    passingGrade: 65,
    sistemPenilaian: 'Benar +5, Salah/Kosong 0',
  },
  TIU: {
    jumlahSoal: 35,
    skorMaksimal: 175,
    passingGrade: 80,
    sistemPenilaian: 'Benar +5, Salah/Kosong 0',
  },
  TKP: {
    jumlahSoal: 45,
    skorMaksimal: 225,
    passingGrade: 166,
    sistemPenilaian: 'Skala 1-5, Kosong 0',
  },
};

export const OFFICIAL_TARGET_AMAN = 425;
export const OFFICIAL_DURASI_MENIT = 100;
export const OFFICIAL_REGULASI = 'Keputusan Menteri PANRB Nomor 674 Tahun 2026';

export type ExamMode = 'strict' | 'practice';

export type FontSizePreference = 'sm' | 'md' | 'lg';

export type ErrorLogFilter = 'all' | 'wrong_twk_tiu' | 'tkp_lt_5' | 'flagged';

export interface QuestionTableData {
  caption?: string;
  headers?: string[];
  rows: string[][];
}

export interface ScoreRule {
  correct: number;
  incorrect: number;
}

export interface NormalizedQuestion {
  id: number;
  subtest: SubtestKey;
  submateri: string;
  question: string;
  table?: QuestionTableData;
  options: Record<OptionKey, string>;
  answerKey?: OptionKey;
  scoreRule?: ScoreRule;
  optionScores?: Record<OptionKey, number>;
  maxScore: number;
  explanation: string;
}

export interface SubtestMetadata {
  jumlahSoalStandar: number;
  jumlahSoalAktif: number;
  skorMaksimalAktif: number;
  passingGrade: number;
  sistemPenilaian: string;
}

export interface ExamPackage {
  id: string;
  isDefault: boolean;
  isTemporary?: boolean;
  savedAt: string;
  sourceName?: string;
  title: string;
  acuanRegulasi: string;
  durasiMenit: number;
  targetAman: number;
  passingGradeKumulatif: number;
  skorMaksimalTotal: number;
  subtestMeta: Record<SubtestKey, SubtestMetadata>;
  sections: Record<SubtestKey, NormalizedQuestion[]>;
  availableSections: SubtestKey[];
  flatQuestions: NormalizedQuestion[];
  totalQuestions: number;
  isFullStandard: boolean;
}

export interface StoredPackageRecord {
  id: string;
  savedAt: string;
  sourceName?: string;
  rawJson: unknown;
}

export interface ExamSession {
  packageId: string;
  status: 'in_progress' | 'completed';
  mode: ExamMode;
  answers: Record<string, OptionKey>;
  flagged: Record<string, boolean>;
  currentIndex: number;
  remainingSeconds: number;
  durationSeconds: number;
  elapsedSeconds: number;
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
  autoSubmitted?: boolean;
}

export interface SubtestScoreSummary {
  subtest: SubtestKey;
  label: string;
  questionCount: number;
  standardCount: number;
  answeredCount: number;
  emptyCount: number;
  flaggedCount: number;
  earnedScore: number;
  maxScore: number;
  passingGrade: number;
  passedPg: boolean;
  isSubtestComplete: boolean;
  correctCount: number;
  wrongCount: number;
  tkpOptimalCount: number;
  tkpSuboptimalCount: number;
}

export interface ErrorLogItem {
  index: number;
  question: NormalizedQuestion;
  userAnswer?: OptionKey;
  isEmpty: boolean;
  isFlagged: boolean;
  earnedScore: number;
  maxScore: number;
  isCorrect: boolean;
  isTkpLessThanFive: boolean;
}

export interface ScoringResult {
  totalScore: number;
  maxTotalScore: number;
  targetAman: number;
  gapToTarget: number;
  totalQuestions: number;
  answeredCount: number;
  emptyCount: number;
  flaggedCount: number;
  wrongTwkTiuCount: number;
  tkpLessThanFiveCount: number;
  elapsedSeconds: number;
  isFullStandard: boolean;
  overallPassedPg: boolean | null;
  subtests: SubtestScoreSummary[];
  items: ErrorLogItem[];
}

export type ValidationResult =
  | { valid: true; examPackage: ExamPackage }
  | { valid: false; errors: string[] };
