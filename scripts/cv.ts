// Traz para public/cv/ os CVs em PDF (EN e PT) que a base de currículos do Consultor de carreira
// gera para o site. Desde 2026-12-02 o PDF para download é o Applied AI Mid (decisão do Yuri), não
// mais uma página do próprio site impressa em A4. Os PDFs são versionados em public/cv/ para o
// Docker não precisar de nada.
//
// Uso: pnpm cv <pasta>   (a pasta tem yuri-dutra-cv-en.pdf e yuri-dutra-cv-pt.pdf, os da saída
// "site" da base, já sem telefone). A pasta é local e não entra no repositório público.
//
// Nada é copiado se um dos dois falhar: RN-07 (sem telefone) e o tamanho do Mid (até 3 páginas).
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const FILES = ["yuri-dutra-cv-en.pdf", "yuri-dutra-cv-pt.pdf"];
const MAX_PAGES = 3;
// RN-07: nenhuma sequência com cara de telefone (8+ dígitos, com ou sem separadores) no PDF.
const PHONE = /\+?\d[\d\s().-]{7,}\d/;

const source = process.argv[2];
if (!source) {
  console.error("uso: pnpm cv <pasta com yuri-dutra-cv-en.pdf e yuri-dutra-cv-pt.pdf>");
  process.exit(1);
}
const run = (command: string, args: string[]) =>
  execFileSync(command, args, { stdio: "pipe" }).toString();

const problems: string[] = [];
for (const file of FILES) {
  const path = join(source, file);
  if (!existsSync(path)) {
    problems.push(`${path} não existe`);
    continue;
  }
  // pdftotext/pdfinfo (poppler) leem o texto de verdade; grep nos bytes do PDF dá falso positivo
  // em stream comprimido (skill portoes-de-qualidade).
  const text = run("pdftotext", ["-layout", path, "-"]);
  const info = run("pdfinfo", [path]);
  const pages = Number(/^Pages:\s+(\d+)/m.exec(info)?.[1] ?? 0);
  console.log(`${file}: ${pages} página(s)`);
  if (pages < 1 || pages > MAX_PAGES) problems.push(`${file} tem ${pages} páginas`);
  const phone = text.match(PHONE);
  if (phone) problems.push(`${file}: sequência com cara de telefone "${phone[0]}" (RN-07)`);
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  console.error("Nada foi copiado.");
  process.exit(1);
}

for (const file of FILES) copyFileSync(join(source, file), join("public/cv", file));
console.log(`public/cv/ atualizado a partir de ${source}`);
