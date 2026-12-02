// Library filter by building type and style. Without JS the full list stays visible.
(function () {
  var form = document.getElementById('filters');
  var list = document.getElementById('cards');
  if (!form || !list) return;
  var type = document.getElementById('f-type');
  var style = document.getElementById('f-style');
  var status = document.getElementById('f-status');
  var empty = document.getElementById('f-empty');
  var cards = Array.prototype.slice.call(list.children);
  form.hidden = false;

  function apply() {
    var shown = 0;
    cards.forEach(function (c) {
      var ok = (!type.value || c.dataset.type === type.value) && (!style.value || c.dataset.style === style.value);
      c.hidden = !ok;
      if (ok) shown++;
    });
    empty.hidden = shown !== 0;
    status.textContent = type.value || style.value ? 'Showing ' + shown + ' of ' + cards.length + ' builds.' : '';
  }
  type.addEventListener('change', apply);
  style.addEventListener('change', apply);
  document.getElementById('f-reset').addEventListener('click', function () {
    type.value = ''; style.value = ''; apply();
  });
  apply();
})();
