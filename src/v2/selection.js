const traits = [
  'ISTJ','ISFJ','INFJ','INTJ',
  'ISTP','ISFP','INFP','INTP',
  'ESTP','ESFP','ENFP','ENTP',
  'ESTJ','ESFJ','ENFJ','ENTJ'
];

function setup() {
  for (const [index, [person, mood]] of featured.entries()) {
    const card = addButton($('featured-cards'), 'feature', 'preset', index,
      '<canvas width="220" height="176" aria-hidden="true"></canvas><span><small>' + person + ' · ' + states[mood][1] +
      '</small><b>' + proposal.people[person][0] + '</b></span><span aria-hidden="true">↗</span>');
    tint(card, familyOf(person));
    drawBean(card.querySelector('canvas'), person, mood);
  }
  for (const person of traits) addButton($('people'), 'pick trait', 'type', person, '<b>' + person + '</b>');
  for (const [index, mood] of states.entries()) {
    const button = addButton($('states'), 'pick state', 'state', index,
      '<canvas width="56" height="52" aria-hidden="true"></canvas><b>' + mood[1] + '</b>');
    stateIcon(button.querySelector('canvas').getContext('2d'), index, 28, 26, .96);
  }
  render();
}

function render() {
  const person = proposal.people[type];
  for (const [id, current] of [['people',type],['states',state]]) {
    for (const button of $(id).children) {
      button.setAttribute('aria-pressed', String(button.dataset.value === String(current)));
    }
  }
  $('character-detail').textContent = person[1];
  $('preview-name').textContent = person[0];
  $('preview-family').textContent = type;
  $('preview-code').textContent = codeFor(type, state);
  $('preview-status').textContent = states[state][1];
  $('preview-quote').textContent = '“' + quoteFor(type, state) + '”';
  $('pairing-name').textContent = family.drink;
  tint($('preview-stage'), family);
  $('preview-canvas').setAttribute('aria-label', person[0] + '手办示意图，' + states[state][3] + '，搭配' + states[state][2] + '状态棒');
  drawBean($('preview-canvas'), type, state);
}

function choose(person, mood = state) {
  type = person;
  state = mood;
  family = familyOf(person);
  render();
}
