// Nachrüstung für ältere Geräte, vor allem iOS 15.0 bis 15.3. Ein gewöhnliches Skript, damit es vor allen Modulen läuft. Auf neuen Geräten tut es nichts.
(function () {
  var dazu = function (o, n, f) { if (o && !o[n]) Object.defineProperty(o, n, { value: f, writable: true, configurable: true }); };
  var at = function (i) { i = Math.trunc(i) || 0; if (i < 0) i += this.length; return this[i]; }, letzter = function (a, f, t) { for (var i = a.length - 1; i >= 0; i--) if (f.call(t, a[i], i, a)) return i; return -1; };
  [Array, String, Object.getPrototypeOf(Int8Array)].forEach(function (K) { dazu(K.prototype, 'at', at); });
  dazu(Array.prototype, 'findLastIndex', function (f, t) { return letzter(this, f, t); }); dazu(Array.prototype, 'findLast', function (f, t) { var i = letzter(this, f, t); return i < 0 ? undefined : this[i]; });
  dazu(Object, 'hasOwn', function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); });
  if (typeof HTMLElement === 'undefined' || typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal) return;
  // Fenster (Menü, Stammbaum) ohne <dialog>: offen ist, was das Merkmal open trägt
  var P = HTMLElement.prototype, s = document.createElement('style'); s.textContent = 'dialog{display:none}dialog[open]{display:block;position:fixed;top:0;right:0;bottom:0;left:0;z-index:100;height:fit-content;overflow:auto;box-shadow:0 0 0 200vmax rgba(2,6,9,.6)}'; document.head.insertBefore(s, document.head.firstChild);
  Object.defineProperty(P, 'open', { configurable: true, get: function () { return this.hasAttribute('open'); }, set: function (w) { if (w) this.setAttribute('open', ''); else this.removeAttribute('open'); } });
  dazu(P, 'showModal', function () { this.vorher = document.activeElement; this.setAttribute('open', ''); var k = this.querySelector('button, select, input'); if (k) k.focus({ preventScroll: true }); });
  dazu(P, 'close', function () { if (!this.hasAttribute('open')) return; this.removeAttribute('open'); if (this.vorher && this.vorher.focus) this.vorher.focus({ preventScroll: true }); this.dispatchEvent(new Event('close')); });
  addEventListener('submit', function (e) { if (e.target.getAttribute('method') !== 'dialog') return; e.preventDefault(); e.target.closest('dialog').close(); }, true);
  addEventListener('keydown', function (e) { var d = e.key === 'Escape' && document.querySelector('dialog[open]'); if (d) { e.stopPropagation(); d.close(); } }, true);
})();
