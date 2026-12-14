const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const previousSource = path.join(__dirname,'..');
const outputs = path.join(root,'demo');
const read = (name, dir=__dirname) => fs.readFileSync(path.join(dir,name),'utf8');
fs.mkdirSync(outputs,{recursive:true});
const image = read('hero-data-url.txt',previousSource).trim();
const oldApp = read('app.js',previousSource);
const oldSelection = [
  oldApp.slice(0,oldApp.indexOf('const steps')),
  oldApp.slice(oldApp.indexOf('const familyOf'),oldApp.indexOf('const html =')),
  oldApp.slice(oldApp.indexOf('const dialog'),oldApp.indexOf('let focusOrder')),
  oldApp.slice(oldApp.indexOf('function tint'),oldApp.indexOf('function setup(')),
  oldApp.slice(oldApp.indexOf('function badgeImage'),oldApp.indexOf("document.addEventListener('click'"))
].join('\n').replace('const price = 59;','').replace(/^let lastType.*$/m,'');
const proposal = JSON.parse(read('proposal-data.json',previousSource));
const proposalJSON = JSON.stringify({people:proposal.people,quotes:proposal.quotes,details:{编号:proposal.details['编号']}}).replaceAll('<','\\u003c');
const fonts = [['DM Sans','400 700'],['Instrument Serif','400']].map(([family,weight])=>{
  const font = fs.readFileSync(path.join(previousSource,family.replaceAll(' ','-')+'.woff2')).toString('base64');
  return '@font-face{font-family:"'+family+'";font-style:normal;font-weight:'+weight+';font-display:swap;src:url(data:font/woff2;base64,'+font+') format("woff2")}';
}).join('\n');
const css = read('styles.css',previousSource).replace('/* FONT */',()=>fonts)+'\n'+read('workflow.css')+'\n'+read('premium.css');
const fill = (text,entries) => Object.entries(entries).reduce((content,[marker,value])=>content.replace(marker,()=>value),text);
const client = read('index.html',previousSource)
  .replace('<title>代班豆 · Bean on Duty</title>','<title>代班豆 · 客户端</title>')
  .replace('<body>','<body data-role="client">')
  .replace('咖啡店限定 · 桌面手办','早间通勤 · 咖啡店限定手办')
  .replace('你先喝咖啡，<br>我替你上班<span>。</span>','咖啡先到岗，<br>今天有豆撑场<span>。</span>')
  .replace('午休搭个伴，下班带回工位。<br>挑一颗像你的豆，再给它换上今天的表情。','上班路上买杯咖啡，顺手给代班豆挑个今日表情。<br>你喝第一口，它先去工位报到。')
  .replace(/<nav aria-label="页面导航">[\s\S]*?<\/nav>/,read('nav.html'))
  .replace('<h3>选角色</h3><span>看昵称或按 MBTI 挑</span>','<h3 lang="en">Your Traits</h3>')
  .replace(/^.*<div id="families".*\r?\n/m,'')
  .replace('<h3>换个状态</h3>','<h3 lang="en">Your Status</h3>')
  .replace('id="preview-family"','id="preview-family" class="preview-label"')
  .replace('入职礼包 <span></span> 门店自取','入职礼包 <span></span> 自取或闪送')
  .replace('门店自取 · 饮品另点','自取或闪送 · 饮品另点')
  .replace(/    <section id="cafe"[\s\S]*?<\/section>/,()=>read('play.html').trimEnd())
  .replace('  </main>',read('wall.html')+'\n  </main>')
  .replace(/\s*<button class="text-button" type="button" data-act="staff"[^\n]+/,'')
  .replace('  <script>/* APP */</script>','  <script>/* ENGINE */</script>\n  <script>/* TRANSPORT */</script>\n  <script>/* APP */</script>');
const common = {'/* STYLES */':css,'/* PROPOSAL */':proposalJSON,'/* ENGINE */':read('engine.js'),'/* TRANSPORT */':read('transport.js')};
fs.writeFileSync(path.join(outputs,'代班豆.html'),fill(client,{
  ...common,'@@HERO@@':image,'/* FIGURE */':read('figure.js',previousSource),
  '/* APP */':[oldSelection,read('selection.js'),read('play.js'),read('collection.js'),read('client.js')].join('\n')
}));
fs.writeFileSync(path.join(outputs,'代班豆-商家端.html'),fill(read('staff.html'),{...common,'/* STAFF */':read('staff.js')}));
fs.copyFileSync(path.join(__dirname,'server.cjs'),path.join(outputs,'server.cjs'));
fs.copyFileSync(path.join(__dirname,'engine.js'),path.join(outputs,'代班豆-订单引擎.cjs'));
