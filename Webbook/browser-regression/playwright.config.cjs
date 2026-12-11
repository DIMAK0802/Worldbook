const {defineConfig}=require('@playwright/test');
const path=require('node:path');

module.exports=defineConfig({
 testDir:__dirname,
 testMatch:'*.spec.cjs',
 timeout:45000,
 workers:3,
 outputDir:path.resolve(__dirname,'../../test-results/worldbook-regression'),
 reporter:'list',
 use:{baseURL:'http://127.0.0.1:48723',viewport:{width:1280,height:850},reducedMotion:'reduce',headless:true,trace:'retain-on-failure',screenshot:'only-on-failure'},
 projects:(process.env.WORLDBOOK_CROSS_BROWSER==='1'?['chromium','firefox','webkit']:['chromium']).map(browserName=>({name:browserName,use:{browserName}})),
 webServer:{command:'node fixture-server.cjs',cwd:__dirname,url:'http://127.0.0.1:48723',reuseExistingServer:false,timeout:15000}
});
