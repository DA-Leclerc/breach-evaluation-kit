import { readFile } from "node:fs/promises";
import { evaluate } from "../dist/index.js";

const fixture = JSON.parse(
  await readFile(new URL("./synthetic-evaluation.json", import.meta.url), "utf8"),
);

console.log(JSON.stringify(evaluate(fixture), null, 2));
