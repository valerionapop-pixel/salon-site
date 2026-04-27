import fs from "fs";
import https from "https";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const fontkit = require("./fontkit.umd.min.js");
const { PDFDocument, rgb } = require("./pdf-lib.min.cjs");

function fetchBuf(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, { headers: { "user-agent": "SalonPriceGen/1" } }, (res) => {
        if (res.statusCode === 301 || res.statusCode === 302) {
          fetchBuf(res.headers.location).then(resolve).catch(reject);
          return;
        }
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => resolve(Buffer.concat(chunks)));
        res.on("error", reject);
      })
      .on("error", reject);
  });
}

const fontUrl =
  "https://github.com/googlefonts/roboto/raw/main/src/hinted/Roboto-Regular.ttf";

const lines = [
  "Luxe Nails — прайс (пример)",
  "Актуально на момент выгрузки; уточняйте сложный дизайн у администратора.",
  "",
  "Популярные услуги",
  "Маникюр + покрытие гель-лак — от 2 400 ₽",
  "Укрепление гелем + выравнивание — от 3 100 ₽",
  "Наращивание / коррекция длины — от 3 800 ₽",
  "SPA-уход для рук (маска + массаж) — от 1 100 ₽",
  "Авторский дизайн (комплекс) — от 1 200 ₽",
  "",
  "Дополнительно",
  "Снятие чужого материала — от 500 ₽",
  "Укрепление гелем — от 1 200 ₽",
  "Мужской маникюр — от 1 700 ₽",
  "Экспресс-педикюр — от 2 900 ₽",
  "Ремонт одного ногтя — от 250 ₽",
  "",
  "Контакты: +7 (900) 123-45-67 · luxenails.example",
];

const fontBytes = await fetchBuf(fontUrl);
const pdf = await PDFDocument.create();
pdf.registerFontkit(fontkit);
const font = await pdf.embedFont(fontBytes);
const page = pdf.addPage([595, 842]);
const size = 11;
const titleSize = 16;
let y = 800;
page.drawText(lines[0], { x: 50, y, size: titleSize, font, color: rgb(0.15, 0.18, 0.12) });
y -= titleSize + 8;
page.drawText(lines[1], { x: 50, y, size: 9, font, color: rgb(0.35, 0.35, 0.32) });
y -= 28;
for (let i = 2; i < lines.length; i++) {
  const line = lines[i];
  if (line === "") {
    y -= 8;
    continue;
  }
  const isHeader = line === "Популярные услуги" || line === "Дополнительно";
  page.drawText(line, {
    x: 50,
    y,
    size: isHeader ? size + 2 : size,
    font,
    color: isHeader ? rgb(0.25, 0.35, 0.2) : rgb(0.12, 0.12, 0.1),
  });
  y -= isHeader ? size + 10 : size + 6;
  if (y < 72) break;
}

const out = await pdf.save();
fs.mkdirSync("f:/Salon/assets", { recursive: true });
fs.writeFileSync("f:/Salon/assets/price-list.pdf", out);
console.log("Wrote f:/Salon/assets/price-list.pdf", out.length);
