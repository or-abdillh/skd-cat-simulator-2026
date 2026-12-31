import {
  ErrorLogFilter,
  ErrorLogItem,
  ExamPackage,
  ExamSession,
  NormalizedQuestion,
  OPTION_KEYS,
  OptionKey,
  ScoringResult,
  SUBTEST_LABELS,
  SubtestScoreSummary,
} from './types';

export function calculateQuestionScore(
  question: NormalizedQuestion,
  userAnswer?: OptionKey
): number {
  if (!userAnswer) return 0;
  if (question.optionScores) {
    return question.optionScores[userAnswer] ?? 0;
  }
  if (question.answerKey) {
    const correctVal = question.scoreRule?.correct ?? 5;
    const incorrectVal = question.scoreRule?.incorrect ?? 0;
    return userAnswer === question.answerKey ? correctVal : incorrectVal;
  }
  return 0;
}

export function evaluateExam(pkg: ExamPackage, session: ExamSession): ScoringResult {
  const items: ErrorLogItem[] = pkg.flatQuestions.map((question, index) => {
    const qKey = String(question.id);
    const userAnswer = session.answers[qKey];
    const isEmpty = !userAnswer;
    const isFlagged = Boolean(session.flagged[qKey]);
    const earnedScore = calculateQuestionScore(question, userAnswer);
    const isCorrect =
      question.subtest === 'TKP'
        ? !isEmpty && earnedScore >= question.maxScore
        : !isEmpty &&
          (question.answerKey ? userAnswer === question.answerKey : earnedScore >= question.maxScore);
    const isTkpLessThanFive = question.subtest === 'TKP' && earnedScore < 5;

    return {
      index,
      question,
      userAnswer,
      isEmpty,
      isFlagged,
      earnedScore,
      maxScore: question.maxScore,
      isCorrect,
      isTkpLessThanFive,
    };
  });

  const subtests: SubtestScoreSummary[] = pkg.availableSections.map((subtest) => {
    const subItems = items.filter((it) => it.question.subtest === subtest);
    const meta = pkg.subtestMeta[subtest];
    const earnedScore = subItems.reduce((acc, it) => acc + it.earnedScore, 0);
    const answeredCount = subItems.filter((it) => !it.isEmpty).length;
    const emptyCount = subItems.length - answeredCount;
    const flaggedCount = subItems.filter((it) => it.isFlagged).length;
    const correctCount = subItems.filter((it) => it.isCorrect).length;
    const wrongCount = subItems.length - correctCount;
    const tkpOptimalCount =
      subtest === 'TKP' ? subItems.filter((it) => it.earnedScore >= 5).length : 0;
    const tkpSuboptimalCount =
      subtest === 'TKP' ? subItems.filter((it) => it.earnedScore < 5).length : 0;
    const isSubtestComplete = subItems.length >= meta.jumlahSoalStandar;

    return {
      subtest,
      label: SUBTEST_LABELS[subtest],
      questionCount: subItems.length,
      standardCount: meta.jumlahSoalStandar,
      answeredCount,
      emptyCount,
      flaggedCount,
      earnedScore,
      maxScore: meta.skorMaksimalAktif,
      passingGrade: meta.passingGrade,
      passedPg: earnedScore >= meta.passingGrade,
      isSubtestComplete,
      correctCount,
      wrongCount,
      tkpOptimalCount,
      tkpSuboptimalCount,
    };
  });

  const totalScore = subtests.reduce((acc, s) => acc + s.earnedScore, 0);
  const answeredCount = items.filter((it) => !it.isEmpty).length;
  const emptyCount = items.length - answeredCount;
  const flaggedCount = items.filter((it) => it.isFlagged).length;
  const wrongTwkTiuCount = items.filter(
    (it) => (it.question.subtest === 'TWK' || it.question.subtest === 'TIU') && !it.isCorrect
  ).length;
  const tkpLessThanFiveCount = items.filter((it) => it.isTkpLessThanFive).length;

  const overallPassedPg = pkg.isFullStandard
    ? subtests.every((s) => s.passedPg)
    : null;

  return {
    totalScore,
    maxTotalScore: pkg.skorMaksimalTotal,
    targetAman: pkg.targetAman,
    gapToTarget: totalScore - pkg.targetAman,
    totalQuestions: pkg.totalQuestions,
    answeredCount,
    emptyCount,
    flaggedCount,
    wrongTwkTiuCount,
    tkpLessThanFiveCount,
    elapsedSeconds: session.elapsedSeconds,
    isFullStandard: pkg.isFullStandard,
    overallPassedPg,
    subtests,
    items,
  };
}

export function filterErrorLogItems(
  items: ErrorLogItem[],
  filter: ErrorLogFilter
): ErrorLogItem[] {
  switch (filter) {
    case 'wrong_twk_tiu':
      return items.filter(
        (it) => (it.question.subtest === 'TWK' || it.question.subtest === 'TIU') && !it.isCorrect
      );
    case 'tkp_lt_5':
      return items.filter((it) => it.isTkpLessThanFive);
    case 'flagged':
      return items.filter((it) => it.isFlagged);
    case 'all':
    default:
      return items;
  }
}

export function formatDurationClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationReadable(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs} detik`;
  if (secs === 0) return `${mins} menit`;
  return `${mins} menit ${secs} detik`;
}

const FILTER_TITLES: Record<ErrorLogFilter, string> = {
  all: 'Semua Soal',
  wrong_twk_tiu: 'Salah / Kosong TWK & TIU',
  tkp_lt_5: 'TKP Skor < 5',
  flagged: 'Ditandai Ragu-Ragu',
};

export function buildErrorLogTextExport(
  pkg: ExamPackage,
  session: ExamSession,
  result: ScoringResult,
  activeFilter: ErrorLogFilter,
  filteredItems: ErrorLogItem[]
): string {
  const lines: string[] = [];
  const sep = '='.repeat(76);
  const thinSep = '-'.repeat(76);

  lines.push(sep);
  lines.push('LAPORAN HASIL & ERROR LOG — SIMULATOR CAT BKN SKD CPNS 2026');
  lines.push(sep);
  lines.push(`Paket Soal       : ${pkg.title}`);
  lines.push(`Acuan Regulasi   : ${pkg.acuanRegulasi}`);
  lines.push(`Mode Simulasi    : ${session.mode === 'strict' ? 'Ujian Ketat' : 'Latihan'}`);
  lines.push(`Tipe Paket       : ${result.isFullStandard ? 'Paket Utuh (110 Soal)' : `Mode Latihan Parsial (${result.totalQuestions} Soal)`}`);
  lines.push(`Waktu Selesai    : ${session.completedAt ? new Date(session.completedAt).toLocaleString('id-ID') : '-'}`);
  lines.push(`Total Waktu      : ${formatDurationReadable(result.elapsedSeconds)}`);
  lines.push('');

  lines.push('RINGKASAN SKOR');
  lines.push(thinSep);
  lines.push(`Skor Total       : ${result.totalScore} / ${result.maxTotalScore}`);
  if (result.isFullStandard) {
    lines.push(
      `Status PG        : ${result.overallPassedPg ? 'LULUS PASSING GRADE (KONJUNGTIF)' : 'TIDAK LULUS PASSING GRADE'}`
    );
  } else {
    lines.push('Status PG        : MODE LATIHAN PARSIAL (Paket tidak mencakup 110 soal penuh)');
  }
  const gapLabel =
    result.gapToTarget >= 0
      ? `+${result.gapToTarget} poin di atas Target Aman (${result.targetAman})`
      : `Kurang ${Math.abs(result.gapToTarget)} poin dari Target Aman (${result.targetAman})`;
  lines.push(`Jarak ke ${result.targetAman}     : ${gapLabel}`);
  lines.push(`Terjawab         : ${result.answeredCount} / ${result.totalQuestions} (Kosong: ${result.emptyCount}, Ragu-ragu: ${result.flaggedCount})`);
  lines.push('');

  lines.push('RINCIAN PER SUBTES');
  lines.push(thinSep);
  for (const s of result.subtests) {
    const statusText = result.isFullStandard
      ? s.passedPg
        ? 'LULUS PG'
        : 'TIDAK LULUS PG'
      : s.isSubtestComplete
        ? s.passedPg
          ? 'MEMENUHI PG SUBTES'
          : 'DI BAWAH PG SUBTES'
        : 'PARSIAL';
    lines.push(
      `${s.subtest.padEnd(4)} | Skor: ${String(s.earnedScore).padStart(3)} / ${String(s.maxScore).padEnd(3)} | PG: >= ${String(s.passingGrade).padEnd(3)} | Soal: ${s.questionCount} (Kosong: ${s.emptyCount}) | Status: ${statusText}`
    );
  }
  lines.push('');

  lines.push(`ERROR LOG & PEMBAHASAN (Filter: ${FILTER_TITLES[activeFilter]} — ${filteredItems.length} soal)`);
  lines.push(sep);

  if (filteredItems.length === 0) {
    lines.push('Tidak ada soal pada kategori filter ini.');
  } else {
    for (const item of filteredItems) {
      const q = item.question;
      lines.push(
        `[Soal #${q.id}] ${q.subtest} — ${q.submateri}${item.isFlagged ? ' [RAGU-RAGU]' : ''}`
      );
      lines.push(`Pertanyaan: ${q.question}`);
      if (q.table) {
        if (q.table.caption) lines.push(`Tabel: ${q.table.caption}`);
        if (q.table.headers) lines.push(`| ${q.table.headers.join(' | ')} |`);
        for (const row of q.table.rows) {
          lines.push(`| ${row.join(' | ')} |`);
        }
      }
      lines.push(
        `Jawaban Anda : ${
          item.userAnswer ? `${item.userAnswer}. ${q.options[item.userAnswer]}` : '(Tidak dijawab / Kosong)'
        }`
      );
      lines.push(`Skor Diperoleh: ${item.earnedScore} / ${item.maxScore}`);

      if (q.optionScores) {
        const sortedOpts = [...OPTION_KEYS].sort(
          (a, b) => (q.optionScores![b] ?? 0) - (q.optionScores![a] ?? 0)
        );
        lines.push('Bobot Opsi   :');
        for (const k of sortedOpts) {
          lines.push(`  (${q.optionScores[k]} poin) ${k}. ${q.options[k]}`);
        }
      } else if (q.answerKey) {
        lines.push(`Kunci Jawaban: ${q.answerKey}. ${q.options[q.answerKey]}`);
      }
      lines.push(`Pembahasan   : ${q.explanation}`);
      lines.push(thinSep);
    }
  }

  return lines.join('\n');
}

export function triggerTextDownload(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
