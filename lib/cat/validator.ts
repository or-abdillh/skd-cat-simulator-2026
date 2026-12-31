import {
  ExamPackage,
  NormalizedQuestion,
  OFFICIAL_DURASI_MENIT,
  OFFICIAL_REGULASI,
  OFFICIAL_STANDARD_2026,
  OFFICIAL_TARGET_AMAN,
  OPTION_KEYS,
  OptionKey,
  QuestionTableData,
  ScoreRule,
  SUBTEST_ORDER,
  SubtestKey,
  SubtestMetadata,
  ValidationResult,
} from './types';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeTableCell(cell: unknown): string {
  if (cell === null || cell === undefined) return '';
  if (typeof cell === 'string') return cell;
  if (typeof cell === 'number' || typeof cell === 'boolean') return String(cell);
  return JSON.stringify(cell);
}

function parseTableData(
  rawTable: unknown,
  path: string,
  errors: string[]
): QuestionTableData | undefined {
  if (rawTable === undefined || rawTable === null) {
    return undefined;
  }

  // Format A: 2D array -> first row as headers if > 1 row, else rows only
  if (Array.isArray(rawTable)) {
    if (rawTable.length === 0) {
      errors.push(`${path}.table tidak boleh berupa array kosong.`);
      return undefined;
    }
    const allRowsArrays = rawTable.every((row) => Array.isArray(row));
    if (!allRowsArrays) {
      errors.push(`${path}.table dalam format array harus berupa array 2 dimensi (baris x kolom).`);
      return undefined;
    }
    const normalizedRows = (rawTable as unknown[][]).map((row) =>
      row.map((cell) => normalizeTableCell(cell))
    );
    if (normalizedRows.length > 1) {
      return {
        headers: normalizedRows[0],
        rows: normalizedRows.slice(1),
      };
    }
    return { rows: normalizedRows };
  }

  // Format B: { caption?, headers?/columns?, rows }
  if (isPlainObject(rawTable)) {
    const rawHeaders = rawTable.headers ?? rawTable.columns;
    const rawRows = rawTable.rows;

    if (!Array.isArray(rawRows) || rawRows.length === 0) {
      errors.push(`${path}.table.rows wajib berupa array baris yang tidak kosong.`);
      return undefined;
    }

    let headers: string[] | undefined;
    if (rawHeaders !== undefined) {
      if (!Array.isArray(rawHeaders)) {
        errors.push(`${path}.table.headers harus berupa array string.`);
        return undefined;
      }
      headers = rawHeaders.map((h) => normalizeTableCell(h));
    }

    const rows: string[][] = [];
    for (let rIdx = 0; rIdx < rawRows.length; rIdx++) {
      const row = rawRows[rIdx];
      if (Array.isArray(row)) {
        rows.push(row.map((cell) => normalizeTableCell(cell)));
      } else if (isPlainObject(row) && headers && headers.length > 0) {
        rows.push(headers.map((h) => normalizeTableCell(row[h])));
      } else {
        errors.push(
          `${path}.table.rows[${rIdx}] harus berupa array nilai sel (atau objek yang cocok dengan headers).`
        );
        return undefined;
      }
    }

    const caption =
      typeof rawTable.caption === 'string' && rawTable.caption.trim().length > 0
        ? rawTable.caption.trim()
        : undefined;

    return { caption, headers, rows };
  }

  errors.push(`${path}.table harus berupa objek { headers, rows } atau array 2 dimensi.`);
  return undefined;
}

function isValidOptionKey(value: unknown): value is OptionKey {
  return typeof value === 'string' && (OPTION_KEYS as string[]).includes(value);
}

export function validateAndNormalizePackage(
  rawInput: unknown,
  options: {
    id: string;
    isDefault: boolean;
    savedAt?: string;
    sourceName?: string;
  }
): ValidationResult {
  const errors: string[] = [];

  if (!isPlainObject(rawInput)) {
    return {
      valid: false,
      errors: ['Format akar JSON tidak valid: harus berupa objek JSON ({ ... }).'],
    };
  }

  // 1. Validate title
  const rawTitle = rawInput.title;
  if (typeof rawTitle !== 'string' || rawTitle.trim().length === 0) {
    errors.push('Properti "title" wajib ada dan berupa teks yang tidak kosong.');
  }

  // 2. Validate sections object
  const rawSections = rawInput.sections;
  if (!isPlainObject(rawSections)) {
    errors.push(
      'Properti "sections" wajib berupa objek yang memuat minimal satu subtes ("TWK", "TIU", atau "TKP").'
    );
    return { valid: false, errors };
  }

  const allowedSectionSet = new Set<string>(SUBTEST_ORDER);
  for (const key of Object.keys(rawSections)) {
    if (!allowedSectionSet.has(key)) {
      errors.push(
        `Subtes tidak dikenal pada sections: "${key}". Hanya "TWK", "TIU", dan "TKP" yang diizinkan sesuai skema acuan.`
      );
    }
  }

  const sections: Record<SubtestKey, NormalizedQuestion[]> = {
    TWK: [],
    TIU: [],
    TKP: [],
  };

  const seenIds = new Set<number>();

  for (const subtest of SUBTEST_ORDER) {
    const rawList = rawSections[subtest];
    if (rawList === undefined) {
      continue;
    }

    if (!Array.isArray(rawList)) {
      errors.push(`sections.${subtest} harus berupa array soal.`);
      continue;
    }

    for (let i = 0; i < rawList.length; i++) {
      const item = rawList[i];
      const path = `sections.${subtest}[${i}]`;

      if (!isPlainObject(item)) {
        errors.push(`${path} harus berupa objek soal.`);
        continue;
      }

      // id
      const rawId = item.id;
      if (typeof rawId !== 'number' || !Number.isInteger(rawId) || rawId <= 0) {
        errors.push(`${path}.id wajib berupa bilangan bulat positif.`);
      } else if (seenIds.has(rawId)) {
        errors.push(`${path}.id (${rawId}) duplikat. Setiap soal harus memiliki id unik.`);
      } else {
        seenIds.add(rawId);
      }

      // submateri
      const rawSubmateri = item.submateri;
      if (typeof rawSubmateri !== 'string' || rawSubmateri.trim().length === 0) {
        errors.push(`${path}.submateri wajib berupa teks topik yang tidak kosong.`);
      }

      // question
      const rawQuestion = item.question;
      if (typeof rawQuestion !== 'string' || rawQuestion.trim().length === 0) {
        errors.push(`${path}.question wajib berupa teks soal yang tidak kosong.`);
      }

      // optional table
      const parsedTable = parseTableData(item.table, path, errors);

      // options A-E
      const rawOptions = item.options;
      const normalizedOptions: Partial<Record<OptionKey, string>> = {};
      if (!isPlainObject(rawOptions)) {
        errors.push(`${path}.options wajib berupa objek dengan kunci A, B, C, D, dan E.`);
      } else {
        for (const optKey of OPTION_KEYS) {
          const val = rawOptions[optKey];
          if (typeof val !== 'string' || val.trim().length === 0) {
            errors.push(`${path}.options.${optKey} wajib berupa teks jawaban yang tidak kosong.`);
          } else {
            normalizedOptions[optKey] = val;
          }
        }
      }

      // scoring rules
      let answerKey: OptionKey | undefined;
      let scoreRule: ScoreRule | undefined;
      let optionScores: Record<OptionKey, number> | undefined;
      let maxScore = 5;

      const hasOptionScores = item.option_scores !== undefined;
      const hasAnswerKey = item.answer_key !== undefined;

      if (subtest === 'TKP') {
        if (!isPlainObject(item.option_scores)) {
          errors.push(
            `${path}.option_scores wajib berupa objek bobot skor untuk opsi A sampai E pada soal TKP.`
          );
        } else {
          const parsedScores: Partial<Record<OptionKey, number>> = {};
          let maxVal = 0;
          for (const optKey of OPTION_KEYS) {
            const scoreVal = item.option_scores[optKey];
            if (typeof scoreVal !== 'number' || !Number.isFinite(scoreVal) || scoreVal < 0) {
              errors.push(`${path}.option_scores.${optKey} wajib berupa angka >= 0.`);
            } else {
              parsedScores[optKey] = scoreVal;
              if (scoreVal > maxVal) maxVal = scoreVal;
            }
          }
          if (Object.keys(parsedScores).length === OPTION_KEYS.length) {
            optionScores = parsedScores as Record<OptionKey, number>;
            maxScore = maxVal;
          }
        }
      } else {
        // TWK / TIU: supports answer_key + score_rule (baseline) or explicit option_scores
        if (hasOptionScores) {
          if (!isPlainObject(item.option_scores)) {
            errors.push(`${path}.option_scores harus berupa objek bobot skor A-E.`);
          } else {
            const parsedScores: Partial<Record<OptionKey, number>> = {};
            let maxVal = 0;
            let bestOpt: OptionKey | undefined;
            for (const optKey of OPTION_KEYS) {
              const scoreVal = item.option_scores[optKey];
              if (typeof scoreVal !== 'number' || !Number.isFinite(scoreVal) || scoreVal < 0) {
                errors.push(`${path}.option_scores.${optKey} wajib berupa angka >= 0.`);
              } else {
                parsedScores[optKey] = scoreVal;
                if (scoreVal > maxVal) {
                  maxVal = scoreVal;
                  bestOpt = optKey;
                }
              }
            }
            if (Object.keys(parsedScores).length === OPTION_KEYS.length) {
              optionScores = parsedScores as Record<OptionKey, number>;
              maxScore = maxVal;
              answerKey = isValidOptionKey(item.answer_key) ? item.answer_key : bestOpt;
            }
          }
        } else if (hasAnswerKey) {
          if (!isValidOptionKey(item.answer_key)) {
            errors.push(`${path}.answer_key wajib salah satu dari "A", "B", "C", "D", atau "E".`);
          } else {
            answerKey = item.answer_key;
          }

          if (item.score_rule !== undefined) {
            if (
              !isPlainObject(item.score_rule) ||
              typeof item.score_rule.correct !== 'number' ||
              !Number.isFinite(item.score_rule.correct) ||
              typeof item.score_rule.incorrect !== 'number' ||
              !Number.isFinite(item.score_rule.incorrect)
            ) {
              errors.push(
                `${path}.score_rule wajib berupa objek { "correct": number, "incorrect": number }.`
              );
            } else {
              scoreRule = {
                correct: item.score_rule.correct,
                incorrect: item.score_rule.incorrect,
              };
              maxScore = Math.max(scoreRule.correct, scoreRule.incorrect, 0);
            }
          } else {
            scoreRule = { correct: 5, incorrect: 0 };
            maxScore = 5;
          }
        } else {
          errors.push(
            `${path} wajib memiliki "answer_key" (dan "score_rule") atau "option_scores" sesuai skema acuan.`
          );
        }
      }

      // explanation
      const rawExplanation = item.explanation;
      if (typeof rawExplanation !== 'string' || rawExplanation.trim().length === 0) {
        errors.push(`${path}.explanation wajib berupa teks pembahasan yang tidak kosong.`);
      }

      if (errors.length > 25) {
        errors.push('Terlalu banyak kesalahan validasi (dihentikan pada 25 error pertama).');
        return { valid: false, errors };
      }

      if (
        typeof rawId === 'number' &&
        typeof rawSubmateri === 'string' &&
        typeof rawQuestion === 'string' &&
        typeof rawExplanation === 'string' &&
        Object.keys(normalizedOptions).length === OPTION_KEYS.length
      ) {
        sections[subtest].push({
          id: rawId,
          subtest,
          submateri: rawSubmateri.trim(),
          question: rawQuestion,
          table: parsedTable,
          options: normalizedOptions as Record<OptionKey, string>,
          answerKey,
          scoreRule,
          optionScores,
          maxScore,
          explanation: rawExplanation.trim(),
        });
      }
    }
  }

  const availableSections = SUBTEST_ORDER.filter((sec) => sections[sec].length > 0);
  if (availableSections.length === 0) {
    errors.push('Paket JSON tidak memiliki soal pada subtes mana pun (TWK, TIU, atau TKP).');
  }

  // 3. Validate optional metadata
  let acuanRegulasi = OFFICIAL_REGULASI;
  let durasiMenit = OFFICIAL_DURASI_MENIT;
  let targetAman = OFFICIAL_TARGET_AMAN;

  const pgConfig: Record<
    SubtestKey,
    { jumlahSoalStandar: number; passingGrade: number; sistemPenilaian: string }
  > = {
    TWK: {
      jumlahSoalStandar: OFFICIAL_STANDARD_2026.TWK.jumlahSoal,
      passingGrade: OFFICIAL_STANDARD_2026.TWK.passingGrade,
      sistemPenilaian: OFFICIAL_STANDARD_2026.TWK.sistemPenilaian,
    },
    TIU: {
      jumlahSoalStandar: OFFICIAL_STANDARD_2026.TIU.jumlahSoal,
      passingGrade: OFFICIAL_STANDARD_2026.TIU.passingGrade,
      sistemPenilaian: OFFICIAL_STANDARD_2026.TIU.sistemPenilaian,
    },
    TKP: {
      jumlahSoalStandar: OFFICIAL_STANDARD_2026.TKP.jumlahSoal,
      passingGrade: OFFICIAL_STANDARD_2026.TKP.passingGrade,
      sistemPenilaian: OFFICIAL_STANDARD_2026.TKP.sistemPenilaian,
    },
  };

  if (rawInput.metadata !== undefined) {
    if (!isPlainObject(rawInput.metadata)) {
      errors.push('Properti "metadata" harus berupa objek.');
    } else {
      const meta = rawInput.metadata;
      if (typeof meta.acuan_regulasi === 'string' && meta.acuan_regulasi.trim().length > 0) {
        acuanRegulasi = meta.acuan_regulasi.trim();
      }
      if (meta.durasi_menit !== undefined) {
        if (
          typeof meta.durasi_menit !== 'number' ||
          !Number.isFinite(meta.durasi_menit) ||
          meta.durasi_menit <= 0
        ) {
          errors.push('metadata.durasi_menit harus berupa angka positif (dalam menit).');
        } else {
          durasiMenit = meta.durasi_menit;
        }
      }
      if (isPlainObject(meta.passing_grade)) {
        for (const sec of SUBTEST_ORDER) {
          const secPg = meta.passing_grade[sec];
          if (isPlainObject(secPg)) {
            if (typeof secPg.passing_grade === 'number' && secPg.passing_grade >= 0) {
              pgConfig[sec].passingGrade = secPg.passing_grade;
            }
            if (typeof secPg.jumlah_soal === 'number' && secPg.jumlah_soal > 0) {
              pgConfig[sec].jumlahSoalStandar = secPg.jumlah_soal;
            }
            if (typeof secPg.sistem_penilaian === 'string' && secPg.sistem_penilaian.trim()) {
              pgConfig[sec].sistemPenilaian = secPg.sistem_penilaian.trim();
            }
          }
        }
        const totalKum = meta.passing_grade.total_kumulatif;
        if (isPlainObject(totalKum)) {
          if (typeof totalKum.target_aman === 'number' && totalKum.target_aman > 0) {
            targetAman = totalKum.target_aman;
          }
        }
      }
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  // Sort questions within each section by id ascending for predictable BKN order
  for (const sec of SUBTEST_ORDER) {
    sections[sec].sort((a, b) => a.id - b.id);
  }

  const flatQuestions: NormalizedQuestion[] = [
    ...sections.TWK,
    ...sections.TIU,
    ...sections.TKP,
  ];

  const subtestMeta: Record<SubtestKey, SubtestMetadata> = {
    TWK: {
      jumlahSoalStandar: pgConfig.TWK.jumlahSoalStandar,
      jumlahSoalAktif: sections.TWK.length,
      skorMaksimalAktif: sections.TWK.reduce((acc, q) => acc + q.maxScore, 0),
      passingGrade: pgConfig.TWK.passingGrade,
      sistemPenilaian: pgConfig.TWK.sistemPenilaian,
    },
    TIU: {
      jumlahSoalStandar: pgConfig.TIU.jumlahSoalStandar,
      jumlahSoalAktif: sections.TIU.length,
      skorMaksimalAktif: sections.TIU.reduce((acc, q) => acc + q.maxScore, 0),
      passingGrade: pgConfig.TIU.passingGrade,
      sistemPenilaian: pgConfig.TIU.sistemPenilaian,
    },
    TKP: {
      jumlahSoalStandar: pgConfig.TKP.jumlahSoalStandar,
      jumlahSoalAktif: sections.TKP.length,
      skorMaksimalAktif: sections.TKP.reduce((acc, q) => acc + q.maxScore, 0),
      passingGrade: pgConfig.TKP.passingGrade,
      sistemPenilaian: pgConfig.TKP.sistemPenilaian,
    },
  };

  const isFullStandard =
    sections.TWK.length >= OFFICIAL_STANDARD_2026.TWK.jumlahSoal &&
    sections.TIU.length >= OFFICIAL_STANDARD_2026.TIU.jumlahSoal &&
    sections.TKP.length >= OFFICIAL_STANDARD_2026.TKP.jumlahSoal;

  const passingGradeKumulatif =
    subtestMeta.TWK.passingGrade + subtestMeta.TIU.passingGrade + subtestMeta.TKP.passingGrade;

  const skorMaksimalTotal = flatQuestions.reduce((acc, q) => acc + q.maxScore, 0);

  return {
    valid: true,
    examPackage: {
      id: options.id,
      isDefault: options.isDefault,
      savedAt: options.savedAt ?? new Date().toISOString(),
      sourceName: options.sourceName,
      title: (rawTitle as string).trim(),
      acuanRegulasi,
      durasiMenit,
      targetAman,
      passingGradeKumulatif,
      skorMaksimalTotal,
      subtestMeta,
      sections,
      availableSections,
      flatQuestions,
      totalQuestions: flatQuestions.length,
      isFullStandard,
    },
  };
}
