/* eslint-disable @typescript-eslint/no-require-imports */
const ts = require("typescript");

module.exports = function transpile(source) {
  return ts.transpileModule(source, {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText;
};
