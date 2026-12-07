import { RESULTS } from "./types";
import type {
  ThreeBetRecord,
  ThreeBetResult,
} from "./types";

function escapeCSV(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export function exportCSV(records: ThreeBetRecord[]) {
  const header = ["id", "timestamp", "tournament", "result"];

  const rows = records.map((record) =>
    [
      record.id,
      record.timestamp,
      record.tournament,
      record.result,
    ]
      .map(escapeCSV)
      .join(",")
  );

  const csv = [header.join(","), ...rows].join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const date = new Date().toISOString().slice(0, 10);

  link.href = url;
  link.download = `poker-lab-${date}.csv`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function parseCSVLine(line: string): string[] {
  const values: string[] = [];
  let value = "";
  let quoted = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        value += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      values.push(value);
      value = "";
    } else {
      value += char;
    }
  }

  if (quoted) {
    throw new Error("CSV 引號格式錯誤");
  }

  values.push(value);
  return values;
}

export async function importCSV(
  file: File
): Promise<ThreeBetRecord[]> {
  const text = (await file.text()).replace(/^\uFEFF/, "");

  const lines = text
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "");

  if (
    lines.length === 0 ||
    lines[0].trim() !== "id,timestamp,tournament,result"
  ) {
    throw new Error("CSV 格式不正確");
  }

  return lines.slice(1).map((line, index) => {
    const values = parseCSVLine(line);

    if (values.length !== 4) {
      throw new Error(`第 ${index + 2} 行格式錯誤`);
    }

    const [id, timestamp, tournament, result] = values;

    if (
      !id.trim() ||
      !tournament.trim() ||
      Number.isNaN(Date.parse(timestamp)) ||
      !Object.prototype.hasOwnProperty.call(RESULTS, result)
    ) {
      throw new Error(`第 ${index + 2} 行資料無效`);
    }

    return {
      id,
      timestamp,
      tournament,
      result: result as ThreeBetResult,
    };
  });
}