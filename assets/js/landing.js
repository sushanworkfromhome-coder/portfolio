/* Home page: the switchboard changes the room photo and turns the hero dark for evening scenes. */
(function () {
  'use strict';
  var root = document.documentElement;
  var rockers = [].slice.call(document.querySelectorAll('.rocker'));
  var imgs = [].slice.call(document.querySelectorAll('.room-view img'));
  var note = document.getElementById('boardNote');
  var NOTES = {
    day: 'Curtains open. The geyser is already hot.',
    warm: 'Warm lights on before you reach the sofa.',
    movie: 'Lights down low. Get the popcorn.',
    off: 'Every light in the house, off from bed.'
  };
  function load(img) { if (img.dataset.srcset) { img.srcset = img.dataset.srcset; img.removeAttribute('data-srcset'); } }
  function set(scene, quiet) {
    var img = imgs.filter(function (i) { return i.dataset.scene === scene; })[0];
    load(img);
    root.setAttribute('data-scene', scene);
    rockers.forEach(function (r) { r.setAttribute('aria-pressed', String(r.dataset.scene === scene)); });
    function show() { if (root.getAttribute('data-scene') === scene) imgs.forEach(function (i) { i.classList.toggle('on', i === img); }); }
    if (img.complete && img.naturalWidth) show(); else img.addEventListener('load', show, { once: true });
    if (!quiet) { note.textContent = NOTES[scene]; if (navigator.vibrate) navigator.vibrate(12); }
  }
  rockers.forEach(function (r) { r.addEventListener('click', function () { set(r.dataset.scene); }); });
  set(root.getAttribute('data-scene') || 'day', true);
  window.addEventListener('load', function () { setTimeout(function () { imgs.forEach(load); }, 400); });

  var gn = document.getElementById('goodnight');
  if (gn) gn.addEventListener('click', function () {
    var off = root.getAttribute('data-scene') === 'off';
    set(off ? 'day' : 'off');
  });
  function label() { if (gn) gn.firstElementChild.textContent = root.getAttribute('data-scene') === 'off' ? 'Good morning' : 'Goodnight'; }
  new MutationObserver(label).observe(root, { attributes: true, attributeFilter: ['data-scene'] }); label();
})();
