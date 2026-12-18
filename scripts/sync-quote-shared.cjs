const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const lambdaSource = path.join(root, "amplify/backend/function/CapturePayment/src");
const sharedFiles = [
  ["src/quotes/model.js", "quote-model.js"],
  ["src/quotes/pdf.js", "quote-pdf.js"],
  ["src/data/grutaDeXilo.js", "gruta-de-xilo.js"],
  ["src/data/travesiaDelCafe.js", "travesia-del-cafe.js"],
  ["src/data/adventureTours.js", "adventure-tours.js"],
  ["src/data/offroadRates.js", "offroad-rates.js"],
  ["public/assets/logo.png", "quote-logo.png"],
];
for (const [source, target] of sharedFiles) {
  fs.copyFileSync(path.join(root, source), path.join(lambdaSource, target));
}
console.log("Shared quotation validation, PDF template and logo synchronized.");
