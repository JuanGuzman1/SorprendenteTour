const { PDFDocument, StandardFonts, rgb } = require("pdf-lib");
const money = cents => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(cents / 100);
const date = value => value ? new Intl.DateTimeFormat("es-MX", { timeZone: "America/Mexico_City", day: "2-digit", month: "2-digit", year: "numeric", ...(value.includes("T") ? { hour: "2-digit", minute: "2-digit" } : {}) }).format(new Date(value.includes("T") ? value : value + "T12:00:00Z")) : "Por confirmar";
async function renderQuotePdf(quote, logoBytes) {
  const pdf = await PDFDocument.create();
  pdf.setTitle("Cotización de viaje " + quote.id); pdf.setAuthor("Sorprendente Tour");
  pdf.setCreationDate(new Date(quote.createdAt)); pdf.setModificationDate(new Date(quote.createdAt));
  const logo = await pdf.embedPng(logoBytes);
  const regular = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const green = rgb(25 / 255, 76 / 255, 75 / 255), pale = rgb(.95, .97, .96), border = rgb(.83, .88, .86);
  const headerGreen = rgb(7 / 255, 84 / 255, 72 / 255);
  const white = rgb(1, 1, 1);
  const left = 57.6, width = 496.8;
  const compact = quote.items.length > 1;
  let page, y;
  const safe = value => Array.from(String(value == null || value === "" ? "Por confirmar" : value)).map(char => { try { regular.encodeText(char); return char; } catch { return char === "\n" ? "\n" : "?"; } }).join("");
  function wrap(value, maxWidth, size = 9, font = regular) {
    const lines = [];
    for (const paragraph of safe(value).split("\n")) {
      let line = "";
      for (const word of paragraph.split(/\s+/)) {
        if (line && font.widthOfTextAtSize(line + " " + word, size) > maxWidth) { lines.push(line); line = ""; }
        let rest = word;
        while (font.widthOfTextAtSize(rest, size) > maxWidth) {
          let take = 1; while (take < rest.length && font.widthOfTextAtSize(rest.slice(0, take + 1), size) <= maxWidth) take++;
          if (line) { lines.push(line); line = ""; } lines.push(rest.slice(0, take)); rest = rest.slice(take);
        }
        line += (line ? " " : "") + rest;
      }
      lines.push(line);
    }
    return lines;
  }
  function newPage(first = false) {
    page = pdf.addPage([612, 792]);
    const headerTop = 758;
    const headerHeight = first ? 60 : 34;
    const headerBottom = headerTop - headerHeight;
    const mark = logo.scaleToFit(first ? 89 : 44, first ? 47 : 24);
    page.drawRectangle({ x: left, y: headerBottom, width, height: headerHeight, color: headerGreen });
    page.drawImage(logo, {
      x: left + width - mark.width - 13,
      y: headerBottom + (headerHeight - mark.height) / 2,
      ...mark
    });
    page.drawText("SORPRENDENTE TOUR", { x: left + 14, y: first ? 741 : 736, size: 11, font: bold, color: white });
    if (first) page.drawText("Cotización de viaje", { x: left + 14, y: 711, size: 25, font: bold, color: white });
    y = headerBottom - 12;
    const meta = "Folio " + quote.id + "   Emisión " + date(quote.createdAt) + "   Vigente hasta " + date(quote.expiresAt);
    for (const line of wrap(meta, width, 8)) { page.drawText(line, { x: left, y, size: 8, font: regular, color: green }); y -= 11; }
    y -= 8;
  }
  function ensure(height) { if (y - height < 64) newPage(); }
  function heading(title) { ensure(52); y -= compact ? 13 : 17; page.drawText(title, { x: left, y, font: bold, size: 13, color: green }); y -= compact ? 16 : 20; }
  function row(cells, widths, { header = false, size = 8.5, min = 24, align = [] } = {}) {
    const font = header ? bold : regular;
    const lines = cells.map((cell, index) => wrap(cell, widths[index] - 14, size, font));
    const height = Math.max(min, Math.max(...lines.map(lines => lines.length)) * (size + 3) + (compact ? 10 : 13));
    ensure(height);
    let x = left;
    lines.forEach((cellLines, index) => {
      page.drawRectangle({ x, y: y - height, width: widths[index], height, borderColor: border, borderWidth: .5, ...(header ? { color: pale } : {}) });
      cellLines.forEach((line, lineIndex) => page.drawText(line, { x: align[index] === "right" ? x + widths[index] - 7 - font.widthOfTextAtSize(line, size) : x + 7, y: y - 11 - size - lineIndex * (size + 3) + 3, size, font, color: green }));
      x += widths[index];
    });
    y -= height;
  }
  function paragraph(value, size = 9) {
    for (const line of wrap(value, width, size)) { ensure(size + 5); page.drawText(line, { x: left, y, size, font: regular, color: green }); y -= size + 4; }
    y -= compact ? 2 : 3;
  }
  newPage(true);
  if (quote.demo) paragraph("DEMOSTRACIÓN - Tarifas de ejemplo. Sin envío de correos ni reserva.", 8);
  heading("Cliente y viaje");
  const d = quote.details, c = quote.contact;
  const group = d.adults + " adulto(s)" + (d.childrenAges.length ? "; " + d.childrenAges.length + " menor(es), edades: " + d.childrenAges.join(", ") : "; sin menores");
  for (const cells of [["Cliente: " + c.name, "WhatsApp: " + c.phone], ["Correo: " + c.email, "Grupo: " + group], ["Viaje: " + date(d.startDate) + " al " + date(d.endDate), "Duración: " + d.duration], ["Salida: " + d.pickup + ". " + (d.pickupTime || "Hora por confirmar"), "Regreso: " + (d.returnPlace || "Por confirmar") + ". " + (d.returnTime || "Hora por confirmar")], ["Hospedaje: " + d.hotel, "Habitaciones: " + d.rooms]]) row(cells, [width / 2, width / 2], { min: compact ? 25 : 29 });
  ensure(110); heading("Servicios cotizados");
  const columns = [226.8, 90, 90, 90];
  const serviceHeader = () => row(["Concepto y fecha", "Cantidad y unidad", "Precio unitario", "Importe MXN"], columns, { header: true, size: 8 });
  serviceHeader();
  for (const item of quote.items) {
    const name = item.name + (item.vehicleLabel ? " - " + item.vehicleLabel : "") + "\n" + date(item.date) + (item.departure ? " / " + (item.departure === "xilitla" ? "Xilitla" : "Ciudad Valles") : "") + (item.travelNote ? "\n" + item.travelNote : "");
    const quantity = item.rates ? item.rates.map(rate => `${rate.quantity} de ${rate.unit}`).join("\n") : item.quantity + " " + item.unit;
    const unitPrice = item.rates ? item.rates.map(rate => money(rate.cents)).join("\n") : money(item.unitAmountCents);
    const height = Math.max(...[wrap(name, columns[0] - 14).length, 2]) * 12 + 13;
    if (y - height < 64) { newPage(); heading("Servicios cotizados (continuación)"); serviceHeader(); }
    row([name, quantity, unitPrice, money(item.lineTotalCents)], columns, { align: ["left", "left", "right", "right"] });
  }
  y -= 12;
  if (quote.source === "ADMIN" && quote.discountCents > 0) {
    paragraph("Subtotal: " + money(quote.subtotalCents) + " MXN");
    paragraph("Descuento" + (quote.discountReason ? " (" + quote.discountReason + ")" : "") + ": " + money(quote.discountCents) + " MXN");
  }
  ensure(33); page.drawRectangle({ x: left, y: y - 29, width, height: 29, color: pale });
  page.drawText("Total del viaje", { x: left + 8, y: y - 19, size: 14, font: bold, color: green });
  const total = money(quote.totalCents) + " MXN";
  page.drawText(total, { x: left + width - 8 - bold.widthOfTextAtSize(total, 14), y: y - 19, size: 14, font: bold, color: green }); y -= 43;
  paragraph(quote.depositCents == null ? "Anticipo para reservar y saldo: por confirmar con el equipo." : "Anticipo para reservar: " + money(quote.depositCents) + " MXN. Saldo: " + money(quote.balanceCents) + " MXN.", 8.5);
  heading("Detalles de la experiencia");
  // Long notes use flowing paragraphs so no text is clipped across pages.
  paragraph("Incluye: " + d.included, 8.5);
  paragraph("Por cuenta del viajero: " + (d.excluded || "Por confirmar con el equipo."), 8.5);
  heading("Reserva y condiciones");
  paragraph("Forma de pago: " + (d.paymentMethod || "Por confirmar") + " Fecha límite para liquidar: " + date(d.paymentDeadline) + ".", 8.5);
  paragraph("Cambios y cancelaciones: " + (d.cancellations || "Por confirmar con el equipo."), 8.5);
  if (d.notes) paragraph("Observaciones: " + d.notes, 8.5);
  paragraph("Vigencia: 5 días desde la emisión. Cotización sujeta a disponibilidad; no confirma una reserva ni acredita un pago.", 8);
  pdf.getPages().forEach((p, index) => {
    p.drawLine({ start: { x: left, y: 43 }, end: { x: left + width, y: 43 }, thickness: .5, color: border });
    p.drawText("SORPRENDENTE TOUR   WhatsApp +52 444 189 0212   www.sorprendentetour.com", { x: left, y: 30, font: regular, size: 7, color: green });
    p.drawText(String(index + 1) + "/" + pdf.getPageCount(), { x: 535, y: 30, size: 7, font: regular, color: green });
  });
  return pdf.save();
}
module.exports = { renderQuotePdf };
