/* eslint-disable @typescript-eslint/no-require-imports */
const path = require("node:path");
const { webpack } = require("next/dist/compiled/webpack/webpack");

module.exports = function build(directory, entry = "entry.tsx", options = {}) {
  const compiler = webpack({
    mode: "development",
    devtool: false,
    entry: path.join(__dirname, entry),
    output: { path: directory, filename: "workspace.js" },
    resolve: {
      alias: {
        "@/lib/authenticated-api$": path.join(__dirname, "transport.ts"),
        ...(options.syntheticAuth ? { "@/lib/supabase/client$": path.join(__dirname, "synthetic-auth.ts") } : {}),
        "@": path.resolve(__dirname, "../.."),
      },
      extensions: [".tsx", ".ts", ".js"],
    },
    module: { parser: { javascript: { dynamicImportMode: "eager" } }, rules: [{ test: /\.tsx?$/, loader: path.join(__dirname, "loader.cjs") }] },
    plugins: [new webpack.DefinePlugin({
      "process.env.NEXT_PUBLIC_API_BASE_URL": JSON.stringify(process.env.FOLLOWTRACE_TEST_API || "http://localhost:8000"),
      "process.env.FOLLOWTRACE_TEST_TOKEN": JSON.stringify(process.env.FOLLOWTRACE_TEST_TOKEN || ""),
      "process.env.NEXT_PUBLIC_SUPABASE_URL": "undefined",
      "process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY": "undefined",
      "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY": "undefined",
      "process.env.NEXT_PUBLIC_APP_ENV": "undefined",
    })],
  });
  return new Promise((resolve, reject) => {
    compiler.run((err, stats) => compiler.close(() => {
      if (err || stats.hasErrors()) reject(err || Error(stats.toString({ errors: true })));
      else resolve();
    }));
  });
};
