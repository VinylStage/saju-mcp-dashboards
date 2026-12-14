import { SearchSunLongitude } from 'astronomy-engine';
import { readFile, writeFile } from 'fs/promises';
import { join } from 'path';

const TERMS: Array<{ term: string; longitude: number }> = [
  { term: '입춘', longitude: 315 },
  { term: '우수', longitude: 330 },
  { term: '경칩', longitude: 345 },
  { term: '춘분', longitude: 0 },
  { term: '청명', longitude: 15 },
  { term: '곡우', longitude: 30 },
  { term: '입하', longitude: 45 },
  { term: '소만', longitude: 60 },
  { term: '망종', longitude: 75 },
  { term: '하지', longitude: 90 },
  { term: '소서', longitude: 105 },
  { term: '대서', longitude: 120 },
  { term: '입추', longitude: 135 },
  { term: '처서', longitude: 150 },
  { term: '백로', longitude: 165 },
  { term: '추분', longitude: 180 },
  { term: '한로', longitude: 195 },
  { term: '상강', longitude: 210 },
  { term: '입동', longitude: 225 },
  { term: '소설', longitude: 240 },
  { term: '대설', longitude: 255 },
  { term: '동지', longitude: 270 },
  { term: '소한', longitude: 285 },
  { term: '대한', longitude: 300 },
];

const FILES: Array<{ file: string; constName: string; start: number; end: number }> = [
  { file: 'solar_terms_1900_2019.ts', constName: 'SOLAR_TERMS_1900_2019', start: 1900, end: 2019 },
  { file: 'solar_terms_complete.ts', constName: 'SOLAR_TERMS_COMPLETE', start: 2020, end: 2030 },
  { file: 'solar_terms_2031_2100.ts', constName: 'SOLAR_TERMS_2031_2100', start: 2031, end: 2100 },
  { file: 'solar_terms_2101_2200.ts', constName: 'SOLAR_TERMS_2101_2200', start: 2101, end: 2200 },
];

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

function toKstIso(ms: number): string {
  return new Date(ms + KST_OFFSET_MS).toISOString().slice(0, 19) + '+09:00';
}

function approximateStartUtc(label: number, longitude: number): number {
  const baseYear = longitude >= 300 ? label - 1 : label;
  const days = (longitude / 360) * 365.2422;
  return Date.UTC(baseYear, 2, 20, 12) + days * 86400000 - 15 * 86400000;
}

function termsForYear(year: number): string[] {
  const rows: Array<{ ms: number; line: string }> = [];
  for (const { term, longitude } of TERMS) {
    const found = SearchSunLongitude(longitude, new Date(approximateStartUtc(year, longitude)), 30);
    if (!found) throw new Error(`not found: ${year} ${term}`);
    const ms = Math.round(found.date.getTime() / 1000) * 1000;
    rows.push({
      ms,
      line: `  { year: ${year}, term: '${term}', datetime: '${toKstIso(ms)}', timestamp: ${ms}, solarLongitude: ${longitude} },`,
    });
  }
  rows.sort((a, b) => a.ms - b.ms);
  return rows.map((r) => r.line);
}

async function main(): Promise<void> {
  const dir = join(process.cwd(), 'src', 'data');
  for (const { file, constName, start, end } of FILES) {
    const path = join(dir, file);
    const src = await readFile(path, 'utf-8');
    const open = `export const ${constName}: SolarTermComplete[] = [\n`;
    const from = src.indexOf(open);
    const to = src.indexOf('\n];', from);
    if (from < 0 || to < 0) throw new Error(`markers not found: ${file}`);
    const lines: string[] = [];
    for (let y = start; y <= end; y++) lines.push(...termsForYear(y));
    const out = src.slice(0, from + open.length) + lines.join('\n') + src.slice(to);
    await writeFile(path, out, 'utf-8');
    console.log(`${file}: ${lines.length} rows`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
