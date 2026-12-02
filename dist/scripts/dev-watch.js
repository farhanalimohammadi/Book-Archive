#!/usr/bin/env tsx
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const child_process_1 = require("child_process");
const chokidar_1 = __importDefault(require("chokidar"));
// ============================================================================
// Dev Watcher for Catalog Regeneration
// ============================================================================
let isGenerating = false;
let pendingGeneration = false;
async function runGeneration() {
    if (isGenerating) {
        pendingGeneration = true;
        return;
    }
    isGenerating = true;
    console.log("🔄 Regenerating catalog...");
    return new Promise((resolve) => {
        const child = (0, child_process_1.spawn)("npm", ["run", "content:generate"], {
            stdio: "inherit",
            shell: true,
            cwd: process.cwd(),
        });
        child.on("close", (code) => {
            isGenerating = false;
            if (code === 0) {
                console.log("✅ Catalog regenerated");
            }
            else {
                console.error("❌ Catalog regeneration failed");
            }
            if (pendingGeneration) {
                pendingGeneration = false;
                runGeneration();
            }
            resolve();
        });
    });
}
function main() {
    console.log("👀 Starting content watcher...");
    const watcher = chokidar_1.default.watch([
        "content/books/**/*.mdx",
        "content/books/**/book.json",
        "public/books/**/*",
    ], {
        ignored: ["**/node_modules/**", "**/.git/**", "src/lib/catalog.ts"],
        ignoreInitial: true,
        awaitWriteFinish: {
            stabilityThreshold: 100,
            pollInterval: 50,
        },
    });
    watcher.on("add", (path) => {
        console.log(`📝 Added: ${path}`);
        runGeneration();
    });
    watcher.on("change", (path) => {
        console.log(`📝 Changed: ${path}`);
        runGeneration();
    });
    watcher.on("unlink", (path) => {
        console.log(`🗑️ Removed: ${path}`);
        runGeneration();
    });
    watcher.on("error", (error) => {
        console.error("Watcher error:", error);
    });
    // Handle graceful shutdown
    process.on("SIGINT", () => {
        console.log("\n👋 Stopping watcher...");
        watcher.close();
        process.exit(0);
    });
    process.on("SIGTERM", () => {
        watcher.close();
        process.exit(0);
    });
    console.log("✅ Watcher ready. Watching for content changes...");
}
main();
