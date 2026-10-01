export async function exportExcel(filename: string, sheets: Record<string, Record<string, unknown>[]>) {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  for (const [name, rows] of Object.entries(sheets)) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.length ? rows : [{ Info: "No records" }]), name.slice(0, 31));
  }
  XLSX.writeFile(wb, filename);
}

export async function exportPdf(filename: string, title: string, rows: Record<string, unknown>[]) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF({ orientation: "landscape" });
  doc.setFontSize(14);
  doc.text(title, 14, 16);
  doc.setFontSize(9);
  doc.text(`Generated ${new Date().toLocaleString()}`, 14, 22);
  const head = rows.length ? Object.keys(rows[0] ?? {}) : ["Info"];
  autoTable(doc, {
    startY: 27,
    head: [head],
    body: rows.length ? rows.map((r) => head.map((h) => String(r[h] ?? ""))) : [["No records"]],
    styles: { fontSize: 8 },
  });
  doc.save(filename);
}

export async function readWorkbook(file: File) {
  const XLSX = await import("xlsx");
  const wb = XLSX.read(await file.arrayBuffer());
  const pick = (re: RegExp, idx: number) => {
    const name = wb.SheetNames.find((n) => re.test(n.toLowerCase())) ?? wb.SheetNames[idx];
    return name ? (XLSX.utils.sheet_to_json(wb.Sheets[name]!, { defval: "" }) as Record<string, string>[]) : [];
  };
  return { students: pick(/student/, 0), wardens: pick(/warden/, 1), security: pick(/secur|watch/, 2) };
}
