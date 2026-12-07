import { createBlankGame } from '../data/starterGame';
import { sanitizeMediaUrl } from './media';
import type {
  Category,
  Clue,
  ClueMedia,
  JeopardyGame,
  MediaType,
  RoundBoard,
} from '../types/game';

interface ExportEnvelopeV1 {
  schemaVersion: 1;
  exportedAt: string;
  game: JeopardyGame;
}

export interface ImportResult {
  ok: boolean;
  game?: JeopardyGame;
  error?: string;
  warnings?: string[];
}

const CSV_HEADERS = [
  'round',
  'category',
  'row',
  'value',
  'clue',
  'answer',
  'quote',
  'mediaType',
  'mediaUrl',
  'dailyDouble',
] as const;

function sanitizeClueMedia(media: unknown): ClueMedia | undefined {
  if (!media || typeof media !== 'object') return undefined;
  const candidate = media as Partial<ClueMedia>;
  const type: MediaType =
    candidate.type === 'image' ||
    candidate.type === 'audio' ||
    candidate.type === 'youtube'
      ? candidate.type
      : 'none';
  if (type === 'none' || typeof candidate.url !== 'string') return undefined;
  const res = sanitizeMediaUrl(type, candidate.url, candidate.alt);
  return res.valid ? res.media : undefined;
}

function normalizeRound(raw: unknown, fallbackTitle: string, baseValue: number): RoundBoard {
  if (!raw || typeof raw !== 'object') {
    return createBlankGame().round1;
  }
  const obj = raw as Partial<RoundBoard>;
  const rawCats = Array.isArray(obj.categories) ? obj.categories : [];
  const categories: Category[] = rawCats.slice(0, 6).map((cat, cIdx) => {
    const c = (cat ?? {}) as Partial<Category>;
    const rawClues = Array.isArray(c.clues) ? c.clues : [];
    const clues: Clue[] = rawClues.slice(0, 5).map((cl, rIdx) => {
      const item = (cl ?? {}) as Partial<Clue>;
      return {
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id
            : `clue-${cIdx + 1}-${rIdx + 1}-${Math.random().toString(36).slice(2, 7)}`,
        value:
          typeof item.value === 'number' && Number.isFinite(item.value)
            ? Math.max(0, Math.round(item.value))
            : baseValue * (rIdx + 1),
        clue: typeof item.clue === 'string' ? item.clue : '',
        answer: typeof item.answer === 'string' ? item.answer : '',
        quote: typeof item.quote === 'string' && item.quote.trim() ? item.quote : undefined,
        media: sanitizeClueMedia(item.media),
        dailyDouble: Boolean(item.dailyDouble),
      };
    });
    return {
      id:
        typeof c.id === 'string' && c.id.trim()
          ? c.id
          : `cat-${cIdx + 1}-${Math.random().toString(36).slice(2, 7)}`,
      title: typeof c.title === 'string' && c.title.trim() ? c.title : `CATEGORY ${cIdx + 1}`,
      clues,
    };
  });

  return {
    title: typeof obj.title === 'string' && obj.title.trim() ? obj.title : fallbackTitle,
    categories,
  };
}

export function exportGameToJson(game: JeopardyGame): string {
  const payload: ExportEnvelopeV1 = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    game,
  };
  return JSON.stringify(payload, null, 2);
}

export function importGameFromJson(text: string): ImportResult {
  try {
    const parsed = JSON.parse(text) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'JSON file does not contain a valid object.' };
    }

    const maybeEnvelope = parsed as Partial<ExportEnvelopeV1>;
    const rawGame =
      maybeEnvelope.schemaVersion === 1 && maybeEnvelope.game
        ? (maybeEnvelope.game as Partial<JeopardyGame>)
        : (parsed as Partial<JeopardyGame>);

    if (!rawGame.round1 || !Array.isArray(rawGame.round1.categories)) {
      return {
        ok: false,
        error: 'JSON is missing round1.categories. Please select a valid Jeopardy export file.',
      };
    }

    const fallback = createBlankGame(
      typeof rawGame.title === 'string' && rawGame.title.trim()
        ? rawGame.title.trim()
        : 'Imported Jeopardy Game'
    );

    const round1 = normalizeRound(rawGame.round1, 'Jeopardy!', 200);
    const round2 = rawGame.round2?.categories?.length
      ? normalizeRound(rawGame.round2, 'Double Jeopardy!', 400)
      : fallback.round2;

    const finalRaw = rawGame.finalJeopardy;
    const game: JeopardyGame = {
      id: `game-${crypto.randomUUID()}`,
      title: fallback.title,
      description:
        typeof rawGame.description === 'string' ? rawGame.description : undefined,
      updatedAt: new Date().toISOString(),
      defaultTeams:
        Array.isArray(rawGame.defaultTeams) && rawGame.defaultTeams.length >= 2
          ? rawGame.defaultTeams.slice(0, 6).map((t) => String(t))
          : ['Team 1', 'Team 2', 'Team 3'],
      round1,
      round2,
      finalJeopardy: {
        enabled: Boolean(finalRaw?.enabled),
        category:
          typeof finalRaw?.category === 'string' && finalRaw.category.trim()
            ? finalRaw.category
            : 'FINAL CATEGORY',
        clue: typeof finalRaw?.clue === 'string' ? finalRaw.clue : '',
        answer: typeof finalRaw?.answer === 'string' ? finalRaw.answer : '',
        media: sanitizeClueMedia(finalRaw?.media),
      },
    };

    return { ok: true, game };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? `Invalid JSON: ${err.message}` : 'Invalid JSON file.',
    };
  }
}

export function escapeCsvField(value: string | number | boolean | undefined): string {
  const str = value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function parseCsvRows(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\r') {
      if (text[i + 1] === '\n') {
        i += 1;
      }
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

export function exportGameToCsv(game: JeopardyGame): string {
  const lines: string[] = [CSV_HEADERS.join(',')];

  const writeRound = (roundNum: '1' | '2', board: RoundBoard) => {
    board.categories.forEach((cat) => {
      cat.clues.forEach((clue, rIdx) => {
        lines.push(
          [
            roundNum,
            cat.title,
            rIdx + 1,
            clue.value,
            clue.clue,
            clue.answer,
            clue.quote ?? '',
            clue.media?.type ?? 'none',
            clue.media?.url ?? '',
            clue.dailyDouble ? 'true' : 'false',
          ]
            .map(escapeCsvField)
            .join(',')
        );
      });
    });
  };

  writeRound('1', game.round1);
  writeRound('2', game.round2);

  if (game.finalJeopardy.enabled || game.finalJeopardy.clue.trim()) {
    lines.push(
      [
        'final',
        game.finalJeopardy.category,
        1,
        0,
        game.finalJeopardy.clue,
        game.finalJeopardy.answer,
        '',
        game.finalJeopardy.media?.type ?? 'none',
        game.finalJeopardy.media?.url ?? '',
        'false',
      ]
        .map(escapeCsvField)
        .join(',')
    );
  }

  return lines.join('\r\n');
}

export function generateBlankCsvTemplate(): string {
  const sample = createBlankGame('CSV Template');
  sample.round1.categories[0].title = 'SAMPLE SCIENCE';
  sample.round1.categories[0].clues[0].clue = 'This planet is closest to the Sun.';
  sample.round1.categories[0].clues[0].answer = 'What is Mercury?';
  return exportGameToCsv(sample);
}

export function importGameFromCsv(
  text: string,
  title = 'Imported CSV Board'
): ImportResult {
  const rows = parseCsvRows(text);
  if (rows.length < 2) {
    return { ok: false, error: 'CSV must include a header row and at least one clue row.' };
  }

  const headerMap = new Map<string, number>();
  rows[0].forEach((h, idx) => {
    headerMap.set(h.trim().toLowerCase(), idx);
  });

  if (!headerMap.has('category') || !headerMap.has('clue') || !headerMap.has('answer')) {
    return {
      ok: false,
      error: 'CSV header must include at least: category, clue, answer (see CSV template).',
    };
  }

  const getCell = (r: string[], name: string): string => {
    const idx = headerMap.get(name);
    return idx === undefined ? '' : (r[idx] ?? '').trim();
  };

  const warnings: string[] = [];
  const roundBuckets: Record<'1' | '2', Map<string, Clue[]>> = {
    '1': new Map(),
    '2': new Map(),
  };

  let finalCategory = 'FINAL CATEGORY';
  let finalClue = '';
  let finalAnswer = '';
  let finalEnabled = false;
  let finalMedia: ClueMedia | undefined;

  for (let i = 1; i < rows.length; i += 1) {
    const r = rows[i];
    const roundRaw = (getCell(r, 'round') || '1').toLowerCase();
    const categoryName = getCell(r, 'category') || 'UNCATEGORIZED';
    const rowRaw = Number(getCell(r, 'row'));
    const valueRaw = Number(getCell(r, 'value'));
    const clueText = getCell(r, 'clue');
    const answerText = getCell(r, 'answer');
    const quoteText = getCell(r, 'quote');
    const mediaTypeRaw = (getCell(r, 'mediatype') || 'none').toLowerCase() as MediaType;
    const mediaUrlRaw = getCell(r, 'mediaurl');
    const ddRaw = getCell(r, 'dailydouble').toLowerCase();

    let media: ClueMedia | undefined;
    if (mediaTypeRaw !== 'none' && mediaUrlRaw) {
      const checked = sanitizeMediaUrl(mediaTypeRaw, mediaUrlRaw);
      if (checked.valid) {
        media = checked.media;
      } else {
        warnings.push(`Row ${i + 1}: ${checked.error ?? 'Skipped invalid media URL.'}`);
      }
    }

    if (roundRaw === 'final') {
      finalEnabled = true;
      finalCategory = categoryName;
      finalClue = clueText;
      finalAnswer = answerText;
      finalMedia = media;
      continue;
    }

    const roundKey: '1' | '2' = roundRaw === '2' || roundRaw === 'round2' ? '2' : '1';
    const bucket = roundBuckets[roundKey];
    if (!bucket.has(categoryName)) {
      if (bucket.size >= 6) {
        warnings.push(`Row ${i + 1}: skipped extra category "${categoryName}" (max 6 per round).`);
        continue;
      }
      bucket.set(categoryName, []);
    }

    const list = bucket.get(categoryName)!;
    if (list.length >= 5) {
      warnings.push(`Row ${i + 1}: skipped extra clue in "${categoryName}" (max 5 rows).`);
      continue;
    }

    const baseVal = roundKey === '1' ? 200 : 400;
    const inferredRow = Number.isFinite(rowRaw) && rowRaw >= 1 ? Math.round(rowRaw) : list.length + 1;
    const value =
      Number.isFinite(valueRaw) && valueRaw > 0 ? Math.round(valueRaw) : baseVal * inferredRow;

    list.push({
      id: `csv-r${roundKey}-c${bucket.size}-${list.length + 1}-${Math.random().toString(36).slice(2, 6)}`,
      value,
      clue: clueText,
      answer: answerText,
      quote: quoteText || undefined,
      media,
      dailyDouble: ddRaw === 'true' || ddRaw === '1' || ddRaw === 'yes',
    });
  }

  const buildRoundFromMap = (
    map: Map<string, Clue[]>,
    roundTitle: string,
    baseVal: number,
    fallbackBoard: RoundBoard
  ): RoundBoard => {
    if (map.size === 0) return fallbackBoard;
    const maxRows = Math.min(
      5,
      Math.max(3, ...Array.from(map.values()).map((clues) => clues.length))
    );
    const categories: Category[] = Array.from(map.entries()).map(([catTitle, clues], cIdx) => {
      const padded = [...clues];
      while (padded.length < maxRows) {
        const rowNum = padded.length + 1;
        padded.push({
          id: `csv-pad-${cIdx + 1}-${rowNum}-${Math.random().toString(36).slice(2, 6)}`,
          value: baseVal * rowNum,
          clue: '',
          answer: '',
          dailyDouble: false,
        });
      }
      return {
        id: `csv-cat-${cIdx + 1}-${Math.random().toString(36).slice(2, 6)}`,
        title: catTitle,
        clues: padded,
      };
    });
    return { title: roundTitle, categories };
  };

  const blank = createBlankGame(title);
  const round1 = buildRoundFromMap(roundBuckets['1'], 'Jeopardy!', 200, blank.round1);
  const round2 =
    roundBuckets['2'].size > 0
      ? buildRoundFromMap(roundBuckets['2'], 'Double Jeopardy!', 400, blank.round2)
      : {
          title: 'Double Jeopardy!',
          categories: round1.categories.map((cat, cIdx) => ({
            id: `r2-cat-${cIdx + 1}-${Math.random().toString(36).slice(2, 6)}`,
            title: `DOUBLE ${cat.title}`,
            clues: cat.clues.map((_, rIdx) => ({
              id: `r2-clue-${cIdx + 1}-${rIdx + 1}-${Math.random().toString(36).slice(2, 6)}`,
              value: 400 * (rIdx + 1),
              clue: '',
              answer: '',
              dailyDouble: false,
            })),
          })),
        };

  return {
    ok: true,
    warnings,
    game: {
      ...blank,
      title,
      round1,
      round2,
      finalJeopardy: {
        enabled: finalEnabled,
        category: finalCategory,
        clue: finalClue,
        answer: finalAnswer,
        media: finalMedia,
      },
    },
  };
}
