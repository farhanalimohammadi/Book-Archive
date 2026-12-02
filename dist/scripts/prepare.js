#!/usr/bin/env tsx
"use strict";
// Build-time preparation script
// Runs content:generate before Next.js build
Object.defineProperty(exports, "__esModule", { value: true });
const child_process_1 = require("child_process");
function main() {
    console.log("🏗️  Preparing build...");
    const result = (0, child_process_1.spawnSync)("npm", ["run", "content:generate"], {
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
