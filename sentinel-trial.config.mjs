import { defineConfig } from "vitest/config";
export default defineConfig({test:{include:["sentinel-trial/**/*.test.ts"],testTimeout:90000,hookTimeout:20000,fileParallelism:false}});
