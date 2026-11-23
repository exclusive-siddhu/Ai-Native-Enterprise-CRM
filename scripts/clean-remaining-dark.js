import fs from "node:fs";

function cleanFile(filePath) {
  let content = fs.readFileSync(filePath, "utf8");
  // Replace dark: classes inside strings
  // e.g. "dark:text-slate-100", "dark:border-slate-800", "dark:bg-red-900/50"
  const regex = /\s*dark:[a-zA-Z0-9_\-\/\[\]%]+/g;
  const cleaned = content.replace(regex, "");
  if (cleaned !== content) {
    fs.writeFileSync(filePath, cleaned, "utf8");
    console.log(`Cleaned dark classes from ${filePath}`);
  } else {
    console.log(`No dark classes found in ${filePath}`);
  }
}

cleanFile("frontend/src/app/(app)/leads/page.tsx");
cleanFile("frontend/src/app/(app)/customers/page.tsx");
cleanFile("frontend/src/app/(app)/layout.tsx");
cleanFile("frontend/src/app/page.tsx");
