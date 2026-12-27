import {defineConfig} from 'playwright/test'
import {mkdirSync} from 'node:fs'
mkdirSync('artifacts',{recursive:true})
const port=process.env.ARKHAM_E2E_PORT||'4193'
const database=process.env.ARKHAM_E2E_DB||'artifacts/playwright.sqlite'
const baseURL='http://127.0.0.1:'+port
const browser=process.env.BROWSER||'chrome'
const use=browser==='firefox'||browser==='webkit'
 ?{baseURL,browserName:browser,headless:true}
 :{baseURL,channel:browser,headless:true,launchOptions:{args:['--enable-unsafe-swiftshader']}}
export default defineConfig({
 testDir:'./tests',testMatch:'**/*.spec.js',workers:1,timeout:90000,
 outputDir:'./artifacts/playwright-test',reporter:'line',expect:{timeout:14000},
 use,
 webServer:{command:'node server/main.js',url:baseURL,reuseExistingServer:false,env:{HOST:'127.0.0.1',PORT:port,ARKHAM_DB:database}}
})
