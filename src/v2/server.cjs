const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const Engine = require('./代班豆-订单引擎.cjs');
const port = Number(process.env.BEAN_DEMO_PORT || 8789);
const dataDirectory = process.env.BEAN_DEMO_DATA || path.join(__dirname,'data');
const stateFile = path.join(dataDirectory,'store.json');
const pages = {
  '/': '代班豆.html', '/client': '代班豆.html', '/staff': '代班豆-商家端.html'
};
fs.mkdirSync(dataDirectory,{recursive:true});
let db = Engine.migrateCollections(fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile,'utf8')) : Engine.initial());

function reply(response,status,value) {
  response.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  response.end(JSON.stringify(value));
}

const server = http.createServer(async (request,response) => {
  try {
    const url = new URL(request.url,'http://localhost');
    if (request.method==='GET' && Object.hasOwn(pages,url.pathname)) {
      response.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      fs.createReadStream(path.join(__dirname,pages[url.pathname])).pipe(response);
      return;
    }
    if (url.pathname!=='/api' || request.method!=='POST') return reply(response,404,{error:'页面不存在。'});
    let body = '';
    for await (const chunk of request.setEncoding('utf8')) {
      body += chunk;
      if (Buffer.byteLength(body)>320000) {
        reply(response,413,{error:'图片过大。'});
        return;
      }
    }
    let command;
    try { command = JSON.parse(body); }
    catch { return reply(response,400,{error:'请求格式无效。'}); }
    const {role,credentials,action,args} = command;
    if (!['client','staff'].includes(role) || !args || typeof args!=='object') return reply(response,400,{error:'请求格式无效。'});
    const login = data => Engine.login(role,data.username,data.password);
    if (action==='login') return reply(response,200,login(args));
    const actor = credentials ? login(credentials) : undefined;
    if (action==='view') return reply(response,200,Engine.view(db,actor));
    const updated = structuredClone(db);
    const data = Engine.command(updated,actor,action,args);
    const temporary = stateFile+'.tmp';
    fs.writeFileSync(temporary,JSON.stringify(updated));
    fs.renameSync(temporary,stateFile);
    db = updated;
    return reply(response,200,data);
  } catch (err) {
    if (!err.status) console.error(err.message);
    if (!response.headersSent) reply(response,err.status || 500,{error:err.status ? err.message : '暂时无法保存，请稍后再试。'});
  }
});

server.listen(port,'0.0.0.0',()=>{
  console.log('Client  http://localhost:'+port+'/client');
  console.log('Staff   http://localhost:'+port+'/staff');
  for (const addresses of Object.values(os.networkInterfaces())) {
    for (const address of addresses ?? []) {
      if (address.family==='IPv4' && !address.internal) {
        console.log('Phone client  http://'+address.address+':'+port+'/client');
        console.log('Phone staff   http://'+address.address+':'+port+'/staff');
      }
    }
  }
});
