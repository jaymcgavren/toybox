// ESLint setup for the emoji toy, for development only: the page itself needs no install or build.
// Run `npm install` once, then `npm run lint` (ESLint and a Prettier check) or `npm run format`.
//
// index.html loads the scripts one after another, and they share their top-level names. ESLint
// looks at one file at a time, so each file is told the names that the other files declare.
import js from "@eslint/js";
import globals from "globals";
import fs from "node:fs";

const here = new URL(".", import.meta.url);
const scripts = fs.readFileSync(new URL("index.html", here), "utf8").match(/(?<=<script src=")[^"]+(?=")/g);

// The top-level names a script declares: its functions, consts and lets.
function namesIn(script) {
  const source = fs.readFileSync(new URL(script, here), "utf8");
  return [...source.matchAll(/^(?:function|const|let) (\w+)/gm)].map((match) => match[1]);
}

function sharedWith(script) {
  const shared = {};
  for (const other of scripts) {
    if (other !== script) {
      for (const name of namesIn(other)) {
        shared[name] = "writable";
      }
    }
  }
  return shared;
}

// No line over 120, counted in UTF-16 code units as JavaScript's length does. ESLint's own max-len
// counts code points, which lets a line of emoji run longer.
const lineLength = {
  meta: { type: "layout", schema: [{ type: "integer" }] },
  create(context) {
    const most = context.options[0];
    context.sourceCode.lines.forEach((line, index) => {
      if (line.length > most) {
        context.report({
          loc: { line: index + 1, column: 0 },
          message: `This line is ${line.length} long; the most is ${most}.`,
        });
      }
    });
    return {};
  },
};

export default [
  js.configs.recommended,
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "script",
      globals: globals.browser,
    },
    plugins: { toy: { rules: { "line-length": lineLength } } },
    rules: {
      // Top-level names are used by the other scripts, so only names inside functions must be used.
      "no-unused-vars": ["error", { vars: "local" }],
      "no-shadow": "error",
      "no-var": "error",
      "prefer-const": "error",
      "curly": "error",
      "one-var": ["error", "never"],
      "no-nested-ternary": "error",
      "no-multi-assign": "error",
      "eqeqeq": "error",
      "prefer-arrow-callback": "error",
      "prefer-template": "error",
      "prefer-rest-params": "error",
      "object-shorthand": "error",
      "strict": ["error", "global"],
      "toy/line-length": ["error", 120],
    },
  },
  ...scripts.map((script) => ({ files: [script], languageOptions: { globals: sharedWith(script) } })),
  {
    files: ["eslint.config.mjs"],
    languageOptions: { sourceType: "module", globals: globals.node },
  },
];
