#!/usr/bin/env tsx
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const validate_1 = require("./validate");
async function main() {
    const result = await (0, validate_1.validateCatalog)();
    if (result.errors.length > 0) {
        console.error("❌ Content validation failed:\n");
        for (const error of result.errors) {
            const location = error.line ? `${error.file}:${error.line}` : error.file;
            console.error(`  [${error.code}] ${location}`);
            console.error(`  ${error.message}\n`);
        }
        process.exit(1);
    }
    else {
        console.log("✅ Content validation passed");
        process.exit(0);
    }
}
main().catch((err) => {
    console.error("Unexpected error:", err);
    process.exit(1);
});
