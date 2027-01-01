/* Builds the "On this page" list from the headings, for pages and articles */
(function () {
  var box = document.getElementById('toc'), h = document.querySelectorAll('.text h2'); if (!box || h.length < 3) return;
  var ol = document.createElement('ol'), b = document.createElement('strong'); b.textContent = 'On this page';
  h.forEach(function (x, i) { x.id = x.id || 'part-' + (i + 1); var li = document.createElement('li'), a = document.createElement('a'); a.href = '#' + x.id; a.textContent = x.textContent; li.appendChild(a); ol.appendChild(li); });
  box.appendChild(b); box.appendChild(ol);
})();
