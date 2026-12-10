/**
 * Convierte docs/NaveLoyalty.xlsx en src/data/roadmap.json.
 * Uso: npm run import
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ExcelJS from 'exceljs';
import { parseRoadmap, RoadmapImportError, type SheetRows } from './lib/parse-roadmap.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = 'docs/NaveLoyalty.xlsx';
const OUTPUT = 'src/data/roadmap.json';

/** Pasa el valor de una celda de ExcelJS (texto, número, hipervínculo, rich text, fórmula…) a texto. */
function cellToText(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (value instanceof Date) return value.toISOString();
  if ('richText' in value) return value.richText.map((r) => r.text).join('');
  if ('hyperlink' in value) {
    const text = cellToText(value.text as ExcelJS.CellValue);
    // Si el texto ya contiene las URLs (o es una referencia como "hoja 2"), manda el texto.
    if (/https?:\/\//.test(text) || !/^https?:/.test(value.hyperlink)) return text;
    return value.hyperlink;
  }
  if ('result' in value) return cellToText(value.result as ExcelJS.CellValue);
  if ('error' in value) return '';
  return String(value);
}

function readSheet(ws: ExcelJS.Worksheet): SheetRows {
  const rows: string[][] = [];
  const width = ws.columnCount;
  ws.eachRow({ includeEmpty: true }, (row) => {
    const cells: string[] = [];
    for (let c = 1; c <= width; c++) cells.push(cellToText(row.getCell(c).value));
    rows.push(cells);
  });
  return { name: ws.name, rows };
}

async function main() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(path.join(root, SOURCE));
  const sheets = wb.worksheets.map(readSheet);

  const roadmap = parseRoadmap(sheets, SOURCE);

  await mkdir(path.join(root, path.dirname(OUTPUT)), { recursive: true });
  await writeFile(path.join(root, OUTPUT), JSON.stringify(roadmap, null, 2) + '\n', 'utf8');

  const topics = roadmap.phases.flatMap((p) => p.topics);
  const subtasks = topics.reduce((n, t) => n + (t.subtasks?.length ?? 0), 0);
  console.log(
    `✔ ${OUTPUT} generado: ${roadmap.phases.length} fases, ${topics.length} temas, ${subtasks} subtareas.`,
  );
}

main().catch((err: unknown) => {
  console.error(err instanceof RoadmapImportError ? `✖ ${err.message}` : err);
  process.exit(1);
});
