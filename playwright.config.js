import {defineConfig} from 'playwright/test'
import {mkdirSync} from 'node:fs'
mkdirSync('artifacts',{recursive:true})
const baseURL='http://127.0.0.1:4193'
export default defineConfig({
 testDir:'./tests',testMatch:'**/*.spec.js',workers:1,timeout:90000,
 outputDir:'./artifacts/playwright-test',reporter:'line',expect:{timeout:14000},
 use:{baseURL,channel:process.env.BROWSER||'chrome',headless:true,launchOptions:{args:['--enable-unsafe-swiftshader']}},
 webServer:{command:'node server/main.js',url:baseURL,reuseExistingServer:false,env:{HOST:'127.0.0.1',PORT:'4193',ARKHAM_DB:'artifacts/playwright.sqlite'}}
})
