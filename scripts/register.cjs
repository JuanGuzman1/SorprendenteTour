const fs = require("fs");
const path = require("path");
const babel = require("@babel/core");
const sourceRoot = path.resolve(__dirname, "../src") + path.sep;
const original = require.extensions[".js"];
function compile(module, filename) {
 if (!filename.startsWith(sourceRoot)) return original(module, filename);
 const result = babel.transformSync(fs.readFileSync(filename,"utf8"), {
  filename, babelrc: false, configFile: false,
  presets: [[require.resolve("@babel/preset-env"), { targets: { node: "current" } }], [require.resolve("@babel/preset-react"), { runtime:"automatic" }]]
 });
 module._compile(result.code, filename);
}
require.extensions[".js"] = compile;
require.extensions[".jsx"] = compile;
require.extensions[".scss"] = () => {};
require.extensions[".css"] = () => {};
