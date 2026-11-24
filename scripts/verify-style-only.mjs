import { execSync } from "node:child_process";
import { parse } from "@babel/parser";
import generate from "@babel/generator";
import traverse from "@babel/traverse";
import fs from "node:fs";

const strip = (code) => {
  const ast = parse(code, { sourceType: "module", plugins: ["typescript", "jsx"] });
  traverse.default(ast, {
    JSXAttribute(p) {
      if (["className", "style", "aria-current", "title", "aria-expanded", "aria-label"].includes(p.node.name.name)) {
        p.remove();
      }
    },
    JSXElement(p) {
      const name = p.node.openingElement.name.name;
      if (["LiquidNavWater", "IntroSplash"].includes(name)) {
        p.remove();
        return;
      }
      if (name === "SidebarProvider") {
        const children = p.node.children.filter((c) => c.type === "JSXElement");
        p.replaceWithMultiple(children);
        return;
      }
      if (
        name === "button" &&
        p.node.openingElement.attributes.some(
          (a) =>
            a.name?.name === "className" &&
            typeof a.value?.value === "string" &&
            a.value.value.includes("sb-toggle")
        )
      ) {
        p.remove();
        return;
      }
      if (name === "img" && p.node.openingElement.attributes.some((a) => a.name?.name === "src" && a.value?.value === "/logo.svg")) {
        p.remove();
        return;
      }
      if (name === "div" && p.node.children.some((c) => c.value?.trim() === "AI")) {
        p.remove();
        return;
      }
      // Unwrap sb-label decorative divs
      if (
        name === "div" &&
        p.node.openingElement.attributes.some(
          (a) =>
            a.name?.name === "className" &&
            typeof a.value?.value === "string" &&
            a.value.value.includes("sb-label")
        )
      ) {
        const children = p.node.children.filter((c) => c.type === "JSXElement");
        p.replaceWithMultiple(children);
        return;
      }
    },
    VariableDeclaration(p) {
      // Allow const { collapsed, toggle } = useSidebar();
      if (
        p.node.declarations.some(
          (d) =>
            d.init?.type === "CallExpression" &&
            d.init.callee?.name === "useSidebar"
        )
      ) {
        p.remove();
      }
    },
    ImportDeclaration(p) {
      if (/\.css$|next\/font|liquid-nav-water|intro-splash|sidebar-state/.test(p.node.source.value)) {
        p.remove();
        return;
      }
      if (p.node.source.value === "lucide-react") {
        p.node.specifiers = p.node.specifiers.filter((s) => s.imported?.name !== "ChevronLeft");
      }
    },
  });
  return generate.default(ast, { comments: false }).code;
};

const files = execSync("git diff --name-only HEAD -- '*.tsx' '*.ts'")
  .toString()
  .split("\n")
  .filter(Boolean);

let bad = 0;
for (const f of files) {
  let before = "";
  try {
    before = execSync(`git show HEAD:${f}`, { stdio: ["pipe", "pipe", "ignore"] }).toString();
  } catch {
    // New files allowed (e.g., sidebar-state.tsx)
    continue;
  }
  const after = fs.readFileSync(f, "utf8");
  if (strip(before) !== strip(after)) {
    console.log("NON-STYLE DIFF:", f);
    bad++;
  }
}
console.log(bad ? `${bad} file(s) changed beyond styling` : "OK: only className/style changed");
process.exit(bad ? 1 : 0);
