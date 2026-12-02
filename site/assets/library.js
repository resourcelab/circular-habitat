// Library filter by building type and style. Difficulty is included only when the
// select is on the page (at least one build has a rating). Without JS the full list stays visible.
(function () {
  var form = document.getElementById('filters');
  var list = document.getElementById('cards');
  if (!form || !list) return;
  var type = document.getElementById('f-type');
  var style = document.getElementById('f-style');
  var difficulty = document.getElementById('f-difficulty');
  var status = document.getElementById('f-status');
  var empty = document.getElementById('f-empty');
  var cards = Array.prototype.slice.call(list.children);
  form.hidden = false;

  function apply() {
    var shown = 0;
    cards.forEach(function (c) {
      var ok = (!type.value || c.dataset.type === type.value)
        && (!style.value || c.dataset.style === style.value)
        && (!difficulty || !difficulty.value || c.dataset.difficulty === difficulty.value);
      c.hidden = !ok;
      if (ok) shown++;
    });
    empty.hidden = shown !== 0;
    var filtering = type.value || style.value || (difficulty && difficulty.value);
    status.textContent = filtering ? 'Showing ' + shown + ' of ' + cards.length + ' builds.' : '';
  }
  type.addEventListener('change', apply);
  style.addEventListener('change', apply);
  if (difficulty) difficulty.addEventListener('change', apply);
  document.getElementById('f-reset').addEventListener('click', function () {
    type.value = '';
    style.value = '';
    if (difficulty) difficulty.value = '';
    apply();
  });
  apply();
})();
