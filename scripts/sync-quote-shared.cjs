const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
for (const [source, target] of [["src/quotes/model.js", "amplify/backend/function/CapturePayment/src/quote-model.js"], ["src/quotes/pdf.js", "amplify/backend/function/CapturePayment/src/quote-pdf.js"]]) {
  fs.copyFileSync(path.join(root, source), path.join(root, target));
}
console.log("Shared quotation validation and PDF template synchronized.");
