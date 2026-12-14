function coffeeTreePanel() {
  const collection = customerData.collection;
  if (!collection) return '<h2>咖啡树</h2><p>正在读取材料…</p>';
  const materials = BeanEngine.materials;
  const readyCount = materials.filter(item=>collection.materials[item.key]>0).length;
  const occupied = new Set([...customerData.orders,...collection.cards].map(item=>formatCode(item.type,item.state)));
  const choices = traits.map(person=>
    '<optgroup label="'+person+' · '+proposal.people[person][0]+'">'+states.map((mood,index)=>{
      const code = formatCode(person,index);
      return '<option value="'+code+'"'+(occupied.has(code)?' disabled':'')+'>'+mood[1]+' · '+code+
        (occupied.has(code)?'（已有、已下单或已有兑换卡）':'')+'</option>';
    }).join('')+'</optgroup>'
  ).join('');
  return '<h2>咖啡树</h2><p class="dialog-note">三种材料各备 1 件，即可合成一张实体兑换卡。</p>'+
    '<div class="tree-progress"><div><strong>材料已集齐 '+readyCount+' / 3 种</strong><span>免费抽取 '+collection.chances+' 次</span></div>'+
    '<progress value="'+readyCount+'" max="3" aria-label="咖啡树材料收集进度"></progress></div>'+
    '<div class="tree-materials">'+materials.map(item=>{
      const count = collection.materials[item.key];
      return '<div class="tree-material '+(count?'in-stock':'')+'"><canvas width="96" height="96" data-material="'+item.key+'" aria-hidden="true"></canvas>'+
        '<strong>'+item.name+'</strong><span>'+(count?'持有 '+count+' 件':'待收集')+'</span></div>';
    }).join('')+'</div>'+
    '<p id="draw-result" class="result-note" role="status" hidden></p>'+
    '<button class="button" type="button" data-act="draw" '+(collection.chances?'':'disabled')+'>随机抽 1 件材料</button>'+
    (collection.chances?'':'<p class="draw-help">晒图或留言被商家精选可以获得抽取机会。<button class="text-button" type="button" data-act="help" data-from="tree">查看规则</button></p>')+
    '<form class="workflow-form craft-form" data-form="craft"><label>选择一个未拥有的款式<select name="design" required><option value="">选择款式</option>'+choices+'</select></label>'+
    '<button class="secondary" type="submit" '+(readyCount===materials.length?'':'disabled')+'>合成兑换卡</button><p class="form-error" role="alert" hidden></p></form>'+
    '<h3 class="collection-heading">我的兑换卡</h3>'+(collection.cards.length?collection.cards.map(rewardCard).join(''):'<p class="dialog-note">合成后可兑换对应的实体代班豆。</p>');
}

function paintTreeMaterials() {
  for (const canvas of dialog.querySelectorAll('canvas[data-material]')) {
    const ctx = canvas.getContext('2d');
    const {path,oval} = createPen(ctx,3);
    ctx.scale(2,2);
    oval(24,24,21,21,'#eee8d8');
    if (canvas.dataset.material==='seed') {
      ctx.save();
      ctx.translate(24,24);
      ctx.rotate(.55);
      oval(0,0,9,13,'#c08861','#563727',2.2);
      path('M-1-12Q7-7 0 0T0 12',null,'#563727',2.2);
      ctx.restore();
    } else if (canvas.dataset.material==='trowel') {
      path('M25 25 34 14',null,'#533a2a',3.3);
      path('M34 14l5-6',null,'#754c32',5);
      path('M27 27 21 21 14 29Q11 32 12 38 19 39 22 35Z','#a5bba8','#3d5646',2);
      path('M23 27l-6 7',null,'#3d5646',1.8);
    } else {
      path('M14 15H27L26 20 29 36H11L14 20Z','#cfae71','#705735',2);
      path('M14 20H26 M16 27Q20 23 23 27 21 32 16 31Z','#64794b','#705735',1.6);
      path('M33 16Q40 26 40 30A7 7 0 1 1 26 30Q26 26 33 16Z','#91b8be','#42616a',2);
    }
  }
}

const catalogDesigns = traits.flatMap(person=>states.map((_,state)=>({
  person,state,code:formatCode(person,state)
})));
let catalogObserver;

function catalogPanel(closeButton) {
  const owned = new Set((customerData.orders || [])
    .filter(order=>order.step===BeanEngine.steps[order.mode].length-1)
    .map(order=>formatCode(order.type,order.state)));
  const cards = catalogDesigns.map(({person,state,code})=>{
    const acquired = owned.has(code);
    return '<li><button type="button" class="catalog-card '+(acquired?'obtained':'unobtained')+'" data-act="catalog-preview" data-value="'+code+'"'+
      ' aria-label="'+designName(person,state)+'，'+(acquired?'已获得':'未获得')+'">'+
      '<span class="catalog-art"><canvas width="200" height="172" data-person="'+person+'" data-state="'+state+'" aria-hidden="true"></canvas></span>'+
      '<strong>'+designName(person,state)+'</strong><span class="catalog-meta"><small>'+code+'</small><small>'+(acquired?'已获得':'未获得')+'</small></span></button></li>';
  }).join('');
  return '<div class="catalog-heading">'+closeButton+'<h2>代班豆图鉴</h2><div class="catalog-summary"><p class="dialog-note">'+
    (credentials?'自取或签收后，对应款式会点亮。':'登录后，图鉴会点亮你已经领取或签收的款式。')+
    '</p><strong>'+owned.size+' / '+catalogDesigns.length+'</strong></div></div>'+
    '<ul class="catalog-grid" aria-label="全部 160 种代班豆">'+cards+'</ul>';
}

function observeCatalog() {
  const canvases = dialog.querySelectorAll('.catalog-art canvas');
  function paint(canvas) {
    drawBean(canvas,canvas.dataset.person,Number(canvas.dataset.state));
  }
  if (!('IntersectionObserver' in window)) {
    canvases.forEach(paint);
    return;
  }
  catalogObserver = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      paint(entry.target);
      catalogObserver.unobserve(entry.target);
    }
  },{root:dialog,rootMargin:'220px 0px'});
  canvases.forEach(canvas=>catalogObserver.observe(canvas));
}
