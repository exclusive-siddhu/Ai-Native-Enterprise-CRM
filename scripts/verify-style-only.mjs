import { execSync } from "node:child_process";
import { parse } from "@babel/parser";
import generate from "@babel/generator";
import traverse from "@babel/traverse";
import fs from "node:fs";

const strip = (code) => {
  const ast = parse(code, { sourceType: "module", plugins: ["typescript", "jsx"] });
  traverse.default(ast, {
    JSXAttribute(p) { if (["className", "style", "aria-current"].includes(p.node.name.name)) p.remove(); },
    JSXElement(p) { if (p.node.openingElement.name.name === "LiquidNavWater") p.remove(); },
    ImportDeclaration(p) { if (/\.css$|next\/font|liquid-nav-water/.test(p.node.source.value)) p.remove(); },
  });
  return generate.default(ast, { comments: false }).code;
};

const files = execSync("git diff --name-only HEAD -- '*.tsx' '*.ts'").toString().split("\n").filter(Boolean);
let bad = 0;
for (const f of files) {
  const before = execSync(`git show HEAD:${f}`).toString();
  const after = fs.readFileSync(f, "utf8");
  if (strip(before) !== strip(after)) { console.log("NON-STYLE DIFF:", f); bad++; }
}
console.log(bad ? `${bad} file(s) changed beyond styling` : "OK: only className/style changed");
process.exit(bad ? 1 : 0);
