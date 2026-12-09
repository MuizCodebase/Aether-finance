// CSV is the one exchange format every spreadsheet and bank export understands.
// Reading it by hand (rather than a dependency) keeps the bundle small and the
// rules visible: quoted cells may hold commas, quotes and newlines.

const HEADER = ["date", "type", "category", "description", "amount"];

function readRows(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];

    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") {
      cell += char;
    }
  }

  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }

  // A trailing newline should not become an empty entry.
  return rows.filter((cells) => cells.some((value) => value.trim() !== ""));
}

function escapeCell(value) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function transactionsToCsv(transactions) {
  const lines = [HEADER.join(",")];

  transactions.forEach((transaction) => {
    const date = new Date(transaction.date).toISOString().slice(0, 10);
    lines.push(
      [date, transaction.type, transaction.category, transaction.description || "", transaction.amount]
        .map(escapeCell)
        .join(",")
    );
  });

  return lines.join("\n");
}

export function downloadCsv(filename, csv) {
  // The byte-order mark lets Excel read accented categories correctly.
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

// Date-only strings are pinned to noon UTC: midnight would land on the previous
// day for anyone west of Greenwich once it is converted back to local time.
function parseDate(value) {
  if (!value) return new Date();
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T12:00:00.000Z`);
  return new Date(value);
}

// Accepts either a header row or bare columns in the exported order. Rows that
// cannot be read are counted, not dropped silently, so the toast can be honest.
export function readTransactionsCsv(text) {
  const rows = readRows(text.replace(/^\ufeff/, ""));
  if (!rows.length) return { entries: [], skipped: 0 };

  const head = rows[0].map((cell) => cell.trim().toLowerCase());
  const hasHeader = head.includes("type") && head.includes("amount");
  const at = (name, index) => (hasHeader ? head.indexOf(name) : index);

  const dateAt = at("date", 0);
  const typeAt = at("type", 1);
  const categoryAt = at("category", 2);
  const descriptionAt = at("description", 3);
  const amountAt = at("amount", 4);
  const body = hasHeader ? rows.slice(1) : rows;

  const entries = [];
  let skipped = 0;

  body.forEach((cells) => {
    const type = (cells[typeAt] || "").trim().toLowerCase();
    const amount = Number((cells[amountAt] || "").replace(/[^0-9.-]/g, ""));
    const category = (cells[categoryAt] || "").trim();
    const date = parseDate((cells[dateAt] || "").trim());

    if (
      !["income", "expense"].includes(type) ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !category ||
      Number.isNaN(date.getTime())
    ) {
      skipped += 1;
      return;
    }

    entries.push({
      type,
      amount,
      category,
      description: (cells[descriptionAt] || "").trim(),
      date: date.toISOString(),
    });
  });

  return { entries, skipped };
}
