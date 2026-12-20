// المعجم: البطاقات والنافذة والمقارنة والفلترة

function syncCompareTray() {
  const tray = $('#compareTray');
  if (compareIds.length !== 1) {
    tray.classList.remove('visible');
    return;
  }
  const first = terms.find(t => t.id === compareIds[0]);
  $('#compareTrayText').innerHTML = `المقارنة (1/2): <strong>${esc(first ? first.term_ar : '')}</strong> | اختر مصطلحاً ثانياً`;
  tray.classList.add('visible');
}

let lastFocusedBeforeModal = null;

function getFocusableIn(container) {
  return [...container.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
    .filter(el => el.offsetParent !== null);
}

function trapModalFocus(modalEl, e) {
  if (e.key !== 'Tab') return;
  const focusables = getFocusableIn(modalEl);
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && (document.activeElement === first || !modalEl.contains(document.activeElement))) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (document.activeElement === last || !modalEl.contains(document.activeElement))) {
    e.preventDefault();
    first.focus();
  }
}

function openCompare(id1, id2) {
  const t1 = terms.find(t => t.id === id1);
  const t2 = terms.find(t => t.id === id2);
  if (!t1 || !t2) return;
  if (!$('#compareModal').classList.contains('show') && !$('#termModal').classList.contains('show')) {
    lastFocusedBeforeModal = document.activeElement;
  }

  $('#compareGrid').innerHTML = [t1, t2].map(t => `
    <div class="compare-col">
      <h3 class="compare-col-title">${esc(t.term_ar)}</h3>
      <div class="compare-col-meta">
        <span class="modal-meta-id">${t.id}</span>
        <span class="modal-meta-pill">${esc(t.category)}</span>
      </div>
      <div class="compare-col-langs">
        <div class="compare-lang-row">
          <span><strong>EN:</strong> ${esc(t.term_en || 'غير متوفر')}</span>
          ${t.term_en ? `<button type="button" class="speak-btn speak-btn-sm" data-speak-lang="en-US" data-speak-text="${esc(t.term_en)}" aria-label="نطق المصطلح الإنجليزي" title="نطق بالإنجليزية">${SPEAKER_SVG}<span>نطق</span></button>` : ''}
        </div>
        <div class="compare-lang-row">
          <span><strong>FR:</strong> ${esc(t.term_fr || 'غير متوفر')}</span>
          ${t.term_fr ? `<button type="button" class="speak-btn speak-btn-sm" data-speak-lang="fr-FR" data-speak-text="${esc(t.term_fr)}" aria-label="نطق المصطلح الفرنسي" title="نطق بالفرنسية">${SPEAKER_SVG}<span>نطق</span></button>` : ''}
        </div>
      </div>
      <div class="compare-col-def">${esc(t.definition)}</div>
    </div>
  `).join('');

  $('#compareModal').classList.add('show');
  requestAnimationFrame(() => $('#closeCompareBtn')?.focus());
}

function closeCompare() {
  stopSpeech();
  $('#compareModal').classList.remove('show');
  compareIds = [];
  syncCompareTray();
  filterLexicon();
  if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
    lastFocusedBeforeModal.focus();
    lastFocusedBeforeModal = null;
  }
}

function toggleCompare(termId) {
  compareIds = compareIds.includes(termId)
    ? compareIds.filter(id => id !== termId)
    : [...compareIds, termId];

  syncCompareTray();
  if (compareIds.length === 2) {
    openCompare(compareIds[0], compareIds[1]);
    return;
  }
  filterLexicon();
}

function renderLexicon(list, rawSearch) {
  const container = $('#termsList');
  if (!list.length) {
    const msg = playlistOnly
      ? 'لم تضف أي مصطلحات إلى مختارات المحاضرة بعد. اضغط على أيقونة ★ في أي بطاقة لإضافتها.'
      : 'جرّب تعديل كلمة البحث أو اختيار حرف أو تصنيف آخر.';
    container.innerHTML = `
      <div class="empty-state">
        <h5>لا توجد نتائج تطابق خيارات البحث الحالية</h5>
        <p>${msg}</p>
        <button class="empty-reset-btn" data-action="reset" type="button">عرض جميع المصطلحات</button>
      </div>`;
    return;
  }

  container.innerHTML = list.map((term, i) => {
    const cleanDef = term.definition.replace(/\s+/g, ' ').trim();
    const preview = cleanDef.length > 165 ? cleanDef.slice(0, 165) + '...' : cleanDef;
    const starred = savedIds.has(term.id);
    const comparing = compareIds.includes(term.id);
    return `
      <div class="term-card" data-id="${term.id}">
        <div class="term-card-top">
          <span class="term-badge">${esc(term.category)}</span>
          <div class="term-card-actions">
            <button class="card-icon-btn ${starred ? 'starred' : ''}" data-action="star" data-id="${term.id}" title="إضافة إلى مختارات المحاضرة" type="button">${starred ? '★' : '☆'}</button>
            <button class="card-icon-btn ${comparing ? 'compare-selected' : ''}" data-action="compare" data-id="${term.id}" title="مقارنة بمصطلح آخر" type="button"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18"/><path d="M5 7h14"/><path d="M3 14l2-7 2 7a2 2 0 0 1-4 0z"/><path d="M17 14l2-7 2 7a2 2 0 0 1-4 0z"/></svg><span>قارن</span></button>
            <span class="term-id-pill">${term.id}</span>
          </div>
        </div>
        <h2 class="term-title">${i + 1}. ${highlight(term.term_ar, rawSearch)}</h2>
        <p class="term-preview">${highlight(preview, rawSearch)}</p>
        <div class="term-meta">
          <span class="term-meta-item">
            <span><strong>EN:</strong> ${highlight(term.term_en || 'غير متوفر', rawSearch)}</span>
            ${term.term_en ? `<button type="button" class="speak-btn speak-btn-sm" data-speak-lang="en-US" data-speak-text="${esc(term.term_en)}" aria-label="نطق المصطلح الإنجليزي" title="نطق بالإنجليزية">${SPEAKER_SVG}</button>` : ''}
          </span>
          <span class="term-meta-item">
            <span><strong>FR:</strong> ${highlight(term.term_fr || 'غير متوفر', rawSearch)}</span>
            ${term.term_fr ? `<button type="button" class="speak-btn speak-btn-sm" data-speak-lang="fr-FR" data-speak-text="${esc(term.term_fr)}" aria-label="نطق المصطلح الفرنسي" title="نطق بالفرنسية">${SPEAKER_SVG}</button>` : ''}
          </span>
        </div>
      </div>`;
  }).join('');
}

function openTerm(termId, opts = {}) {
  const term = terms.find(t => t.id === termId);
  if (!term) return;
  const wasOpen = $('#termModal').classList.contains('show');
  if (!wasOpen && !$('#compareModal').classList.contains('show')) {
    lastFocusedBeforeModal = document.activeElement;
  }
  activeTerm = term;

  $('#termTitle').textContent = term.term_ar;
  $('#termId').textContent = `رقم المصطلح: ${term.id}`;
  $('#termCategory').textContent = term.category;
  stopSpeech();
  $('#termEn').textContent = term.term_en || 'غير متوفر';
  $('#termFr').textContent = term.term_fr || 'غير متوفر';
  const speakEnBtn = $('#speakEnBtn');
  const speakFrBtn = $('#speakFrBtn');
  if (speakEnBtn) speakEnBtn.disabled = !cleanSpeechText(term.term_en);
  if (speakFrBtn) speakFrBtn.disabled = !cleanSpeechText(term.term_fr);

  const body = $('#termBody');
  body.textContent = term.definition;
  body.style.fontSize = `${definitionFontSize}px`;

  const exampleSection = $('#exampleSection');
  if (term.example) {
    $('#termExample').textContent = term.example;
    exampleSection.style.display = 'block';
  } else {
    exampleSection.style.display = 'none';
  }

  const seeAlsoIds = Array.isArray(term.see_also) ? term.see_also : [];
  const seeAlsoTerms = seeAlsoIds.map(id => terms.find(t => t.id === id)).filter(Boolean);
  const seeAlsoSection = $('#seeAlsoSection');
  seeAlsoSection.style.display = seeAlsoTerms.length ? 'block' : 'none';
  $('#seeAlsoChips').innerHTML = seeAlsoTerms
    .map(r => `<button class="seealso-chip" data-id="${r.id}" type="button">${esc(r.term_ar)}</button>`)
    .join('');

  const group = categoryGroup(term.category);
  const related = terms.filter(t => t.id !== term.id && !seeAlsoIds.includes(t.id) && categoryGroup(t.category) === group).slice(0, 3);
  const relatedSection = $('#relatedSection');
  relatedSection.style.display = related.length ? 'block' : 'none';
  $('#relatedChips').innerHTML = related
    .map(r => `<button class="related-chip" data-id="${r.id}" type="button">${esc(r.term_ar)}</button>`)
    .join('');

  const list = visibleTerms.length ? visibleTerms : terms;
  const idx = list.findIndex(t => t.id === term.id);
  const prevBtn = $('#prevTermBtn');
  const nextBtn = $('#nextTermBtn');
  const pos = $('#termPos');

  if (idx === -1) {
    prevBtn.disabled = true;
    nextBtn.disabled = true;
    pos.textContent = '';
  } else {
    prevBtn.disabled = idx === 0;
    nextBtn.disabled = idx === list.length - 1;
    pos.textContent = `${idx + 1} / ${list.length}`;
  }

  $('#termModal').classList.add('show');
  if (!wasOpen) {
    requestAnimationFrame(() => $('#closeTermBtn')?.focus());
  }
  if (!opts.fromHash) {
    try {
      const targetHash = `#${term.id}`;
      if (window.location.hash !== targetHash) {
        if (wasOpen) history.replaceState(null, '', targetHash);
        else history.pushState(null, '', targetHash);
      }
    } catch (e) {}
  }
}

function stepTerm(delta) {
  if (!activeTerm) return;
  const list = visibleTerms.length ? visibleTerms : terms;
  const idx = list.findIndex(t => t.id === activeTerm.id);
  const target = list[idx + delta];
  if (idx !== -1 && target) openTerm(target.id);
}

function closeTerm(opts = {}) {
  stopSpeech();
  const wasOpen = $('#termModal').classList.contains('show');
  $('#termModal').classList.remove('show');
  activeTerm = null;
  if (!opts.fromHash && window.location.hash) {
    try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) {}
  }
  if (wasOpen && lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
    lastFocusedBeforeModal.focus();
    lastFocusedBeforeModal = null;
  }
}

function filterLexicon() {
  const rawSearch = $('#searchInput').value.trim();
  const normSearch = normalizeAr(rawSearch);
  const normNoAl = normSearch.startsWith('ال') && normSearch.length > 2 ? normSearch.slice(2) : normSearch;

  $('#clearSearchBtn').classList.toggle('visible', rawSearch.length > 0);

  const filtered = terms.filter(term => {
    if (playlistOnly && !savedIds.has(term.id)) return false;
    if (activeLetter !== 'الكل' && letterGroup(term) !== activeLetter) return false;
    if (activeCategory !== 'الكل' && categoryGroup(term.category) !== activeCategory) return false;
    if (!normSearch) return true;

    const arText = normalizeAr(`${term.term_ar} ${term.term_ar_search || ''} ${term.definition} ${term.example || ''} ${term.category}`);
    const latText = `${term.term_en || ''} ${term.term_fr || ''} ${term.id}`.toLowerCase();
    return arText.includes(normSearch) || (normNoAl && arText.includes(normNoAl)) || latText.includes(rawSearch.toLowerCase());
  });

  if (sortBy === 'ar') {
    const key = t => normalizeAr(t.term_ar).replace(/^ال/, '');
    filtered.sort((a, b) => key(a).localeCompare(key(b), 'ar'));
  } else if (sortBy === 'en') {
    filtered.sort((a, b) => (a.term_en || '').localeCompare(b.term_en || '', 'en'));
  } else if (sortBy === 'fr') {
    filtered.sort((a, b) => (a.term_fr || '').localeCompare(b.term_fr || '', 'fr'));
  }

  visibleTerms = filtered;

  $('#resultsCount').textContent = `المعروض: ${visibleTerms.length} من أصل ${terms.length} مصطلحاً`;
  const parts = [];
  if (playlistOnly) parts.push('مختارات المحاضرة');
  if (activeLetter !== 'الكل') parts.push(`الحرف: ${activeLetter}`);
  if (activeCategory !== 'الكل') parts.push(`التصنيف: ${activeCategory}`);
  if (rawSearch) parts.push(`البحث: «${rawSearch}»`);

  $('#activeFilter').textContent = parts.length ? parts.join(' | ') : 'جميع المصطلحات';
  $('#resetFiltersBtn').classList.toggle('visible', parts.length > 0 || sortBy !== 'default');

  renderLexicon(visibleTerms, rawSearch);
  const netInput = $('#networkSearchInput');
  if (netInput && netInput.value !== $('#searchInput').value) {
    netInput.value = $('#searchInput').value;
  }
  $('#networkSearchClear')?.classList.toggle('visible', rawSearch.length > 0);
  if (typeof applyNetworkSearchHighlight === 'function' && $('#networkSection')?.classList.contains('active')) {
    applyNetworkSearchHighlight();
  }
}

function resetFilters() {
  activeLetter = 'الكل';
  activeCategory = 'الكل';
  playlistOnly = false;
  sortBy = 'default';
  $('#searchInput').value = '';
  $('#sortSelect').value = 'default';
  $('#playlistBtn').classList.remove('active');
  $$('.letter-btn').forEach(b => b.classList.toggle('active', b.dataset.letter === 'الكل'));
  $$('.cat-pill').forEach(p => p.classList.toggle('active', p.dataset.cat === 'الكل'));
  filterLexicon();
}
