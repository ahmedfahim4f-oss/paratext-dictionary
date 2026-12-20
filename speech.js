// النطق الصوتي للمقابل الإنجليزي والفرنسي

const SPEAKER_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
let activeSpeakBtn = null;
let speechToastTimer = null;
let availableVoices = [];

function refreshVoices() {
  if (!('speechSynthesis' in window)) return;
  try {
    availableVoices = window.speechSynthesis.getVoices() || [];
  } catch (e) {
    availableVoices = [];
  }
}
if ('speechSynthesis' in window) {
  refreshVoices();
  if (typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
  }
}

function showSpeechToast(msg) {
  const toast = $('#speechToast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(speechToastTimer);
  speechToastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function cleanSpeechText(raw) {
  if (!raw) return '';
  const text = String(raw).trim();
  if (!text || text === 'غير متوفر') return '';
  return text.replace(/\s*\/\s*/g, ', ');
}

function stopSpeech() {
  if (activeSpeakBtn) {
    activeSpeakBtn.classList.remove('speaking');
    activeSpeakBtn = null;
  }
  if ('speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch (e) {}
  }
}

function pickVoice(lang) {
  if (!availableVoices.length) refreshVoices();
  const lower = lang.toLowerCase();
  const base = lower.split('-')[0];
  return (
    availableVoices.find(v => v.lang && v.lang.toLowerCase() === lower) ||
    availableVoices.find(v => v.lang && v.lang.toLowerCase().startsWith(base + '-')) ||
    availableVoices.find(v => v.lang && v.lang.toLowerCase() === base) ||
    null
  );
}

function speakTerm(rawText, lang, btnEl) {
  if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
    showSpeechToast('المتصفح الحالي لا يدعم النطق الصوتي للمصطلحات');
    return;
  }
  const text = cleanSpeechText(rawText);
  if (!text) {
    showSpeechToast('لا يوجد مصطلح متاح للنطق');
    return;
  }
  if (btnEl && btnEl === activeSpeakBtn && btnEl.classList.contains('speaking')) {
    stopSpeech();
    return;
  }
  stopSpeech();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = 0.92;
  const voice = pickVoice(lang);
  if (voice) utterance.voice = voice;

  if (btnEl) {
    activeSpeakBtn = btnEl;
    btnEl.classList.add('speaking');
  }
  utterance.onend = () => {
    if (btnEl) btnEl.classList.remove('speaking');
    if (activeSpeakBtn === btnEl) activeSpeakBtn = null;
  };
  utterance.onerror = (ev) => {
    if (btnEl) btnEl.classList.remove('speaking');
    if (activeSpeakBtn === btnEl) activeSpeakBtn = null;
    if (ev && ev.error && ev.error !== 'interrupted' && ev.error !== 'canceled') {
      showSpeechToast('تعذر تشغيل النطق الصوتي على هذا الجهاز');
    }
  };
  try {
    window.speechSynthesis.speak(utterance);
  } catch (e) {
    stopSpeech();
    showSpeechToast('تعذر تشغيل النطق الصوتي');
  }
}

$('#speakEnBtn')?.addEventListener('click', (e) => {
  speakTerm(activeTerm?.term_en, 'en-US', e.currentTarget);
});
$('#speakFrBtn')?.addEventListener('click', (e) => {
  speakTerm(activeTerm?.term_fr, 'fr-FR', e.currentTarget);
});
$('#compareGrid')?.addEventListener('click', (e) => {
  const speakBtn = e.target.closest('[data-speak-lang]');
  if (!speakBtn) return;
  e.stopPropagation();
  speakTerm(speakBtn.dataset.speakText, speakBtn.dataset.speakLang, speakBtn);
});

$('#termsList').addEventListener('click', (e) => {
  const speakBtn = e.target.closest('[data-speak-lang]');
  if (speakBtn) {
    e.stopPropagation();
    speakTerm(speakBtn.dataset.speakText, speakBtn.dataset.speakLang, speakBtn);
    return;
  }
  const resetBtn = e.target.closest('[data-action="reset"]');
  if (resetBtn) {
    resetFilters();
    return;
  }
  const actionBtn = e.target.closest('[data-action]');
  if (actionBtn) {
    const id = actionBtn.dataset.id;
    if (actionBtn.dataset.action === 'star') {
      if (savedIds.has(id)) savedIds.delete(id);
      else savedIds.add(id);
      syncSaved();
      filterLexicon();
    } else if (actionBtn.dataset.action === 'compare') {
      toggleCompare(id);
    }
    return;
  }
  const card = e.target.closest('.term-card');
  if (card) openTerm(card.dataset.id);
});

$('#lettersGrid').addEventListener('click', (e) => {
  const btn = e.target.closest('.letter-btn');
  if (!btn) return;
  $$('.letter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  activeLetter = btn.dataset.letter;
  filterLexicon();
});

$('#categoryBar').addEventListener('click', (e) => {
  const pill = e.target.closest('.cat-pill');
  if (!pill) return;
  $$('.cat-pill').forEach(p => p.classList.remove('active'));
  pill.classList.add('active');
  activeCategory = pill.dataset.cat;
  filterLexicon();
});

$('#playlistBtn').addEventListener('click', (e) => {
  playlistOnly = !playlistOnly;
  e.currentTarget.classList.toggle('active', playlistOnly);
  filterLexicon();
});

$('#relatedChips').addEventListener('click', (e) => {
  const chip = e.target.closest('.related-chip');
  if (chip) openTerm(chip.dataset.id);
});
$('#seeAlsoChips').addEventListener('click', (e) => {
  const chip = e.target.closest('.seealso-chip');
  if (chip) openTerm(chip.dataset.id);
});

$('#prevTermBtn').addEventListener('click', () => stepTerm(-1));
$('#nextTermBtn').addEventListener('click', () => stepTerm(1));
$('#closeTermBtn').addEventListener('click', closeTerm);
$('#termModal').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) closeTerm();
});

$('#closeCompareBtn').addEventListener('click', closeCompare);
$('#compareModal').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) closeCompare();
});
$('#cancelCompareBtn').addEventListener('click', () => {
  compareIds = [];
  syncCompareTray();
  filterLexicon();
});

$('#fontUpBtn').addEventListener('click', () => {
  definitionFontSize = Math.min(22, definitionFontSize + 1.5);
  $('#termBody').style.fontSize = `${definitionFontSize}px`;
});
$('#fontDownBtn').addEventListener('click', () => {
  definitionFontSize = Math.max(13, definitionFontSize - 1.5);
  $('#termBody').style.fontSize = `${definitionFontSize}px`;
});

$('#sortSelect').addEventListener('change', (e) => {
  sortBy = e.target.value;
  filterLexicon();
});
$('#resetFiltersBtn').addEventListener('click', resetFilters);
$('#clearSearchBtn').addEventListener('click', () => {
  const input = $('#searchInput');
  input.value = '';
  filterLexicon();
  input.focus();
});
