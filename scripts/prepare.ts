#!/usr/bin/env tsx

// Build-time preparation script
// Runs content:generate before Next.js build

import { spawnSync } from "child_process";

function main() {
  console.log("🏗️  Preparing build...");

  const result = spawnSync("npm", ["run", "content:generate"], {
    stdio: "inherit",
    shell: true,
    cwd: process.cwd(),
  });

  if (result.status !== 0) {
    console.error("❌ Build preparation failed");
    process.exit(result.status ?? 1);
  }

  console.log("✅ Build preparation complete");
}

main();