import {defineConfig} from '@playwright/test';
const evidence=process.env.RMINTE_EVIDENCE==='1';
export default defineConfig({
  testDir:'./tests/browser',
  fullyParallel:true,
  forbidOnly:true,
  retries:0,
  workers:2,
  timeout:90_000,
  globalTimeout:(evidence?40:25)*60_000,
  expect:{timeout:10_000},
  outputDir:'output/ci/test-results',
  reporter:[['list'],['html',{outputFolder:'output/ci/playwright-report',open:'never'}],['json',{outputFile:'output/ci/browser-results.json'}]],
  use:{
    browserName:'chromium',
    reducedMotion:'reduce',
    actionTimeout:12000,
    screenshot:'only-on-failure',
    trace:'retain-on-failure',
    video:'retain-on-failure',
    launchOptions:{args:['--enable-unsafe-swiftshader']}
  }
});
