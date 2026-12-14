const outline = '#3d2822';
const wardrobe = {
  INTJ: ['#414454', '#b9bacd'], INTP: ['#65627c', '#a7bbcf'],
  ENTJ: ['#514e65', '#bd603d'], ENTP: ['#4e5c70', '#d2ab59'],
  INFJ: ['#687b68', '#edc88e'], INFP: ['#8e9a7e', '#e8aaac'],
  ENFJ: ['#a46f6a', '#e3b0a8'], ENFP: ['#869477', '#e8b759'],
  ISTJ: ['#455772', '#c78c59'], ISFJ: ['#9e785c', '#e4c6a2'],
  ESTJ: ['#8a6149', '#d9b978'], ESFJ: ['#ae8060', '#ead3a9'],
  ISTP: ['#416b70', '#b8ccbb'], ISFP: ['#a26661', '#dcc451'],
  ESTP: ['#a64f36', '#85b4a4'], ESFP: ['#885273', '#efc46e']
};
function createPen(ctx, weight = 3) {
  function path(shape, fill, stroke = outline, width = weight) {
    const drawn = new Path2D(shape);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(drawn);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.lineJoin = ctx.lineCap = 'round';
      ctx.stroke(drawn);
    }
  }
  function oval(x, y, rx, ry, fill, stroke = null, width = weight) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.lineWidth = width;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }
  function gradient(x, y, endX, endY, ...stops) {
    const paint = ctx.createLinearGradient(x, y, endX, endY);
    for (const [point, color] of stops) paint.addColorStop(point, color);
    return paint;
  }
  return { path, oval, gradient };
}

const iconPaths = [
  ['M-24 0Q-7-19 10-5L23-13V13L10 5Q-7 19-24 0Z','#81b9c6'],
  ['M-17-10H16V10H-17Z M16-4H22V4H16Z','#e6a899'],
  ['M4-24-18 4H-4L-7 23 19-7H5Z','#f5c76a'],
  ['M-20-8-11-14H20V7L11 15H-20Z','#a6a3a0'],
  ['M0-20A20 20 0 1 1 0 20 20 20 0 0 1 0-20Z','#d98171'],
  ['M0 19C-9 12-21 4-21-6-21-17-9-19 0-10 9-19 21-17 21-6 21 4 9 12 0 19Z','#eaa5a6'],
  ['M-15-13H10L-8 10H15V16H-18L0-7H-15Z','#a6a5d4'],
  ['M0 11C-2-1-14 3-21-12-7-15-1-9 1-3 4-9 11-17 22-16 21-3 13 4 2 7L2 16H-2Z','#a0b98a'],
  ['M-15 7C-14-1-5-2-5-12-2-10 1-7 1-3 9-10 11-15 10-21 23-6 22 4 17 10 7 27-17 21-15 7Z','#e18b49'],
  ['M0-23 6-8 23-7 10 4 14 21 0 12-14 21-10 4-23-7-6-8Z','#edbf58']
];
function stateIcon(ctx, index, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const {path, oval} = createPen(ctx, 2.6);
  path(iconPaths[index][0], iconPaths[index][1]);
  switch(index) {
    case 0:
      oval(-12, -2, 2.4, 2.4, outline);
      path('M3-4Q-2 0 3 4', null);
      break;
    case 1:
      path('M-13-6H-7V6H-13Z', '#b74e41', null);
      break;
    case 3:
      path('M-20-8H11L20-14 M11-8V15 M-5-8V3H11', null, outline, 1.5);
      break;
    case 4:
      oval(0, 0, 13, 13, '#fff4e3');
      path('M-11-11 11 11', null, '#ac483a', 4);
      break;
    case 5:
      path('M3-11-4-1 2 1-4 13', null, outline, 2);
      break;
    case 8:
      path('M-5 14Q-11 10 0 2 2 7 4 7 7 4 9 1 13 14 5 16Z','#f4bd69', null);
      break;
    case 9:
      path('M-5-3 0-14 4-4', null, '#ffe5a4', 2);
      break;
  }
  ctx.restore();
}

function face(ctx, state) {
  const {path, oval} = createPen(ctx, 3.3);
  const expressions = [
    ['M138 116 149 120 M212 119 223 115','M174 151Q181 160 192 148', 'side'],
    ['M138 131Q145 136 153 132 M208 131Q215 136 223 132','M175 156Q182 151 189 156', 'tired'],
    ['M137 134Q145 140 154 133 M207 133Q215 140 224 134','M175 151Q181 158 189 151'],
    ['M137 116 153 123 M207 123 223 116','M175 155Q181 149 190 154', 'dot'],
    ['M137 117H153 M209 117H225','M174 153H191', 'dot'],
    ['M137 119 153 115 M209 115 223 119','M173 148Q179 158 189 151', 'loose'],
    ['M137 133Q145 142 154 133 M207 133Q215 142 224 133','M178 154Q183 148 188 154 190 161 183 162 177 162 178 154Z'],
    ['', 'M177 154Q183 150 189 154 191 158 184 159 177 159 177 154Z', 'loose'],
    ['M139 118 152 113 M209 111 225 117','M172 150Q181 152 191 146 189 159 181 159 174 159 172 150Z', 'bright'],
    ['M136 137Q144 123 153 136 M207 136Q215 123 225 137','M169 146Q182 152 196 146 193 164 183 164 172 163 169 146Z']
  ];
  const [eyes, mouth, pupils] = expressions[state];
  oval(132, 148, 11, 5, '#e58d74a8');
  oval(231, 148, 11, 5, '#e58d74a8');
  if (eyes) path(eyes, null);
  if (pupils === 'side') {
    for (const x of [145, 216]) {
      oval(x, 132, 8, 9, '#fff3d9', outline, 2.7);
      oval(x + 3, 132, 4.4, 8, outline);
    }
  }
  if (pupils === 'tired') {
    for (const x of [145, 215]) {
      oval(x, 138, 5, 2, '#70422c');
      oval(x, 142, 9, 2, '#834e37');
    }
  }
  if (['loose', 'dot', 'bright'].includes(pupils)) {
    for (const x of [145, 216]) {
      oval(x, 133, pupils === 'loose' ? 4 : 5, 6, outline);
      if (pupils === 'bright') oval(x-1, 131, 2, 2, '#fff4de');
    }
  }
  path(mouth, mouth.endsWith('Z') ? outline : null);
  if (state === 6) path('M193 156Q201 162 195 166 190 167 190 163Z', '#9fc6c6', '#704637', 1.8);
  if (state === 9) path('M172 148Q183 152 193 148L191 152Q182 155 174 151Z', '#fff4df', null);
}

function characterAccessory(ctx, type, accent) {
  const {path, oval} = createPen(ctx, 2.8);
  switch(type) {
    case 'INTJ':
      path('M143 186 166 181 181 192 198 181 221 185 208 202H154Z', '#353744');
      path('M142 210H154L152 207 151 202H145L144 207Z M145 201 147 197 152 201Z', '#ced0de');
      break;
    case 'INTP':
      path('M128 120 153 122 156 138 131 137Z M204 118 230 115 228 133 205 135Z M155 127 204 124', '#fff6da25');
      path('M217 89H232V96H226V101H215V95H217Z', '#a2c5c7');
      break;
    case 'ENTJ':
      path('M174 205 187 205', null, '#f2d090', 3.5);
      break;
    case 'ENTP':
      path('M228 142Q247 134 241 150 239 155 236 155', null, '#f2c77b', 4);
      oval(236, 160, 2.5, 2.5, '#f2c77b', outline, 1.2);
      break;
    case 'INFJ':
      path('M121 98Q109 82 125 75 118 90 137 91 130 100 121 98Z', accent);
      path('M150 185Q183 201 211 181L217 192Q196 208 166 201L162 225 152 221 157 197Z', '#a2aaa0');
      break;
    case 'INFP':
      path('M113 140Q100 87 146 77 M214 76Q258 95 247 142', null, '#e4ceab', 5);
      for (const x of [116, 247]) {
        path('M' + (x-10) + ' 139q-3-7 4-9 4-7 12-3 6-1 9 5 4 1 3 7-2 7-9 6h-13q-6 0-6-6Z', '#f8e6cf');
      }
      for (const [x,y] of [[129,94],[136,96],[136,103],[129,106],[124,101]]) oval(x,y,4.5,4.5,'#edb3b1',outline,1);
      oval(130,100,3,3,'#e9bf70');
      break;
    case 'ENFJ':
      path('M140 190 110 213 127 226 151 212 M215 190 249 211 234 225 214 210', '#c98f83');
      path('M147 212C128 202 142 195 147 203 153 195 165 202 147 212Z', '#f0b1a9');
      break;
    case 'ENFP':
      path('M112 113 129 103 M117 118 135 108 M126 119 141 110', null, '#efc16d', 4.5);
      path('M223 91 232 89 227 95 228 102 222 98 215 101 216 94 212 89 219 90 221 84Z', '#e9a8ab', outline, 1.8);
      break;
    case 'ISTJ':
      path('M127 120H160V143H127Z M201 120H234V143H201Z M160 128Q180 123 201 128', '#fff8e429', '#343e4b', 3.6);
      path('M125 208H139L143 212H154V228H125Z', '#d7a56c');
      break;
    case 'ISFJ':
      path('M143 202 149 208 154 202 160 208 166 202 M142 212 148 218 155 212 161 218 168 212', null, '#e4c6a2', 2.4);
      path('M224 147 238 143 241 151 227 155Z', '#e7c198', outline, 1.7);
      break;
    case 'ESTJ':
      path('M114 215 124 213 127 224 117 226Z', '#b3a089', outline, 1.8);
      oval(121, 219, 5, 5, '#fff1d9', outline, 1.8);
      path('M220 204 239 207 236 226 216 223Z M225 209 233 211 M224 215 232 217', '#e0d2ac', outline, 1.8);
      break;
    case 'ESFJ':
      path('M181 196 166 191 168 202 181 198 194 202 195 190Z', '#de9d89');
      oval(231, 218, 9, 8, '#d3a46e', outline, 2);
      for (const [x,y] of [[230,214],[235,219],[228,222]]) oval(x,y,1.5,1.5,'#784933');
      break;
    case 'ISTP':
      path('M111 134Q104 58 180 61 255 58 250 134', null, '#395b5c', 6);
      oval(111, 137, 8, 13, '#5b8581', outline);
      oval(251, 137, 8, 13, '#5b8581', outline);
      path('M143 207Q136 208 138 216 141 219 146 215L149 211', null, '#c5c7be', 4);
      break;
    case 'ISFP':
      path('M113 91Q105 67 147 60 192 56 198 80 160 94 113 91Z M148 61 146 55', '#a85a55');
      oval(226, 148, 5, 4, '#f3c16e');
      oval(233, 153, 4, 3, '#78a390');
      break;
    case 'ESTP':
      path('M128 120H161L157 141H136Z M201 120H234L227 141H206Z M160 125Q180 120 202 125', '#4c3b3a');
      path('M137 126H150 M211 126H223', null, '#b59d8a', 2);
      break;
    case 'ESFP':
      for (const x of [145, 215]) {
        ctx.save();
        ctx.translate(x, 131);
        ctx.scale(.84, .84);
        path(iconPaths[9][0], '#f5cc7d39', '#8e557a', 4);
        ctx.restore();
      }
      path('M166 128Q180 124 194 128', null, '#8e557a', 3.2);
      for (const [x,y] of [[179,201],[184,208],[178,214]]) oval(x,y,1.9,1.9,'#fff0c5');
      break;
  }
}

function drawBean(canvas, type, state) {
  const ctx = canvas.getContext('2d');
  const scale = Math.min(canvas.width / 420, canvas.height / 360);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width-420*scale)/2, (canvas.height-360*scale)/2);
  ctx.clearRect(-420,-360,1260,1080);
  const {path, oval, gradient} = createPen(ctx, 3.5);
  const [jacket, accent] = wardrobe[type];
  oval(202, 320, 139, 17, '#54342222');
  oval(201, 309, 136, 24, '#fef7df', outline);
  oval(200, 307, 108, 16, '#e5c59b', '#a7805d', 1.8);
  path('M258 205C337 184 358 234 332 262 317 278 285 283 262 268L268 251C297 262 318 252 320 233 322 220 296 215 266 226Z', '#f4deae');
  path('M89 205C94 267 117 309 181 311 249 315 285 285 301 204Z', gradient(103,221,281,303,[0,'#f1cc91'],[.26,'#fff3d4'],[.72,'#f5e7c4'],[1,'#e0b783']));
  oval(195,205,106,26,'#fbefd4',outline);
  oval(195,204,98,19,'#75442e','#5e3425',2);
  path('M274 201Q291 197 296 192', null, '#c39866', 2);
  path('M133 186Q151 169 180 174 217 169 231 190L245 222 218 228 210 222H149L142 229 118 222Z', jacket);
  path('M153 186 181 197 209 185 200 195 181 216 164 197Z', '#faecd3', outline, 2.4);
  path('M179 195H184L186 200 183 203 189 215 182 223 174 217 179 203 177 201Z', accent, outline, 2.2);
  path('M150 223 158 243 143 247 135 232 M210 223 219 231 214 246 198 247 197 224', jacket);
  oval(144,247,14,7,type==='ESTP'?'#ead6a2':outline,outline,2);
  oval(209,247,14,7,type==='ESTP'?'#ead6a2':outline,outline,2);
  oval(122,221,10,10,'#bd7b53',outline);
  oval(237,221,10,10,'#bd7b53',outline);
  path('M180 67C144 51 103 74 101 117 94 151 110 181 144 190 168 197 204 196 223 188 255 176 265 151 260 120 254 77 217 54 180 67Z',
    gradient(110,76,251,189,[0,'#d39467'],[.44,'#be774e'],[1,'#9a583a']), outline, 4);
  path('M180 68Q198 79 182 90 165 100 178 108 178 100 198 93 213 87 195 64Z','#703c2a',outline,2.3);
  path('M114 109Q124 83 149 79',null,'#efb98d',4.7);
  face(ctx, state);
  characterAccessory(ctx, type, accent);
  path('M195 207H219V219H195Z','#f9ebd2',outline,1.7);
  ctx.fillStyle = outline;
  ctx.textAlign = 'center';
  ctx.font = '700 6.7px Arial';
  ctx.fillText(type,207,215.5);
  oval(190,280,12,12,'#52745f');
  path('M190 272Q196 277 189 281 185 284 189 288',null,'#fff2d2',2);
  path('M311 236 334 122 342 124 319 237Z','#eec888',outline,2.6);
  stateIcon(ctx,state,339,116,1.04);
  path('M303 226Q319 238 329 224 328 237 314 240 307 237 303 226Z','#fbebc7',outline,2.6);
  path('M65 120 68 129 77 132 68 136 65 145 62 136 53 132 62 129Z',accent,outline,1.4);
  path('M307 71 309 77 315 79 309 81 307 87 305 81 299 79 305 77Z','#edbf6c',outline,1.2);
}
