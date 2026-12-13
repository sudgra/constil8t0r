const {defineConfig} = require('@playwright/test');
const baseURL = 'http://127.0.0.1:'+(process.env.CONSTIL_PORT||5517)+'/';
module.exports = defineConfig({
  testDir:'tests', workers:1, timeout:25000,
  use:{baseURL, reducedMotion:'reduce', viewport:{width:1440,height:900}, screenshot:'only-on-failure'},
  webServer:{reuseExistingServer:process.env.LOCAL_SERVER==='1',command:'node tests/server.cjs', url:baseURL},
  projects:['chromium','firefox','webkit'].map(browserName=>({name:browserName,use:{browserName}}))
});
