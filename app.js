// ربط الأحداث والتشغيل الأولي

let searchDebounceTimer = null;
$('#searchInput').addEventListener('input', () => {
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(filterLexicon, 160);
});
$('#searchBtn').addEventListener('click', () => {
  clearTimeout(searchDebounceTimer);
  filterLexicon();
});
$('#networkSearchInput')?.addEventListener('input', (e) => {
  $('#searchInput').value = e.target.value;
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(filterLexicon, 160);
});
$('#networkSearchClear')?.addEventListener('click', () => {
  $('#searchInput').value = '';
  if ($('#networkSearchInput')) $('#networkSearchInput').value = '';
  clearTimeout(searchDebounceTimer);
  filterLexicon();
  $('#networkSearchInput')?.focus();
});

let touchStartX = 0;
let touchStartY = 0;
$('#termModal').addEventListener('touchstart', (e) => {
  touchStartX = e.changedTouches[0].clientX;
  touchStartY = e.changedTouches[0].clientY;
}, { passive: true });
$('#termModal').addEventListener('touchend', (e) => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;
  if (Math.abs(dx) > 65 && Math.abs(dy) < 45) {
    stepTerm(dx > 0 ? 1 : -1);
  }
}, { passive: true });

document.addEventListener('keydown', (e) => {
  const termOpen = $('#termModal').classList.contains('show');
  const compareOpen = $('#compareModal').classList.contains('show');
  if (e.key === 'Tab') {
    if (compareOpen) trapModalFocus($('#compareModal'), e);
    else if (termOpen) trapModalFocus($('#termModal'), e);
    return;
  }
  if (e.key === 'Escape') {
    if (termOpen) closeTerm();
    if (compareOpen) closeCompare();
    return;
  }
  if (!activeTerm) return;
  if (e.key === 'ArrowRight') stepTerm(-1);
  if (e.key === 'ArrowLeft') stepTerm(1);
});

const backToTopBtn = $('#backToTopBtn');
window.addEventListener('scroll', () => {
  backToTopBtn.classList.toggle('visible', window.scrollY > 350);
});
backToTopBtn.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

const availableLetters = new Set(terms.map(letterGroup));
$$('.letter-btn').forEach(btn => {
  const letter = btn.dataset.letter;
  if (letter !== 'الكل' && !availableLetters.has(letter)) {
    btn.classList.add('empty-letter');
    btn.disabled = true;
    btn.setAttribute('aria-disabled', 'true');
    btn.title = 'لا توجد مصطلحات مسجلة تحت هذا الحرف';
  }
});

syncSaved();
filterLexicon();

function syncModalWithHash() {
  const h = window.location.hash;
  if (/^#TRM-\d{3}$/i.test(h)) {
    const id = h.slice(1).toUpperCase();
    if (!activeTerm || activeTerm.id !== id) {
      openTerm(id, { fromHash: true });
    }
  } else if ($('#termModal').classList.contains('show')) {
    closeTerm({ fromHash: true });
  }
}
window.addEventListener('hashchange', syncModalWithHash);
if (/^#TRM-\d{3}$/i.test(window.location.hash)) {
  openTerm(window.location.hash.slice(1).toUpperCase(), { fromHash: true });
}
