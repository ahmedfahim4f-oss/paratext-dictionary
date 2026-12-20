// الحالة والدوال المساعدة: التطبيع والحروف والتصنيف والتظليل

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => root.querySelectorAll(sel);
const isTouch = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
document.documentElement.classList.toggle('touch-device', isTouch);

const STORAGE_KEY = 'atabat_lecture_playlist_v1';
let activeLetter = 'الكل';
let activeCategory = 'الكل';
let playlistOnly = false;
let sortBy = 'default';
let visibleTerms = [...terms];
let activeTerm = null;
let applyNetworkSearchHighlight = () => {};
let definitionFontSize = 15.5;
let compareIds = [];
let savedIds = new Set();

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  if (Array.isArray(saved)) savedIds = new Set(saved);
} catch (e) {}

function syncSaved() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...savedIds]));
  } catch (e) {}
  $('#playlistCount').textContent = savedIds.size;
}

// Strip Arabic diacritics/tatweel and unify hamzas, alif maqsura, and ta marbuta for search matching
function normalizeAr(text) {
  if (!text) return '';
  return text
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase()
    .trim();
}

// Strip diacritics and leading definite article "الـ" so terms index under their root initial
function letterGroup(term) {
  const raw = (term.term_ar_search || term.term_ar || '').trim();
  let clean = raw
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/^[\[\(\"'«\s]+/, '');

  if (clean.startsWith('ال') && clean.length > 2) clean = clean.slice(2);

  const ch = clean.charAt(0);
  if (['أ', 'إ', 'آ', 'ا', 'ٱ'].includes(ch)) return 'أ';
  if (ch === 'ه') return 'هـ';
  if (ch === 'ى') return 'ي';
  return ch;
}

function categoryGroup(cat) {
  if (cat === 'عتبة نصية رئيسية (السلطة الأولى)') return 'عتبات العنونة';
  if (cat === 'عتبة مادية وترويجية وتوثيقية') return 'الغلاف والعتبات البصرية';
  if (["عتبة نصية داخلية وطباعية", "عتبة تجنيسية وتصنيفية", "عتبة نصية داخلية (تفسيرية / هامشية)"].includes(cat)) return 'عتبات العنونة';
  if (cat === "عتبة نصية مؤسسية / تحريرية") return 'العتبات الداخلية والاستهلال';
  if (!cat) return 'العتبات الداخلية والاستهلال';
  if (cat.includes('عنونة') || cat.includes('عنوان')) return 'عتبات العنونة';
  if (cat.includes('غلاف') || cat.includes('بصرية') || cat.includes('تشكيلية') || cat.includes('لونية') || cat.includes('أيقوني')) return 'الغلاف والعتبات البصرية';
  if (cat.includes('ببليوجرافية') || cat.includes('طباعية') || cat.includes('توثيقية') || cat.includes('ترقيم')) return 'الببليوجرافيا والتوثيق';
  if (cat.includes('عتبة نصية داخلية') && !cat.includes('خارجية')) return 'العتبات الداخلية والاستهلال';
  if (cat.includes('خارجية') || cat.includes('نقد') || cat.includes('سجالية') || cat.includes('مناص سيري') || cat.includes('مؤسسي') || cat.includes('إعلامي') || cat.includes('تناص')) return 'العتبات الخارجية والنقد';
  if (cat.includes('أسلوبية') || cat.includes('بنائية') || cat.includes('سردية') || cat.includes('بلاغية') || cat.includes('إيقاعية') || cat.includes('دلالية') || cat.includes('معجمية')) return 'الأسلوبية والبنية السردية';
  return 'العتبات الداخلية والاستهلال';
}

function esc(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function highlight(text, query) {
  const q = normalizeAr(query);
  if (!q) return esc(text);
  // normalized copy of text, remembering where each character came from
  let norm = '';
  const map = [];
  for (let i = 0; i < text.length; i++) {
    if (/[ً-ٰٟـ]/.test(text[i])) continue;
    norm += text[i].toLowerCase().replace(/[أإآٱ]/, 'ا').replace('ى', 'ي').replace('ة', 'ه');
    map.push(i);
  }
  let out = '';
  let last = 0;
  for (let at = norm.indexOf(q); at !== -1; at = norm.indexOf(q, at + q.length)) {
    const start = map[at];
    const end = at + q.length < map.length ? map[at + q.length] : text.length;
    out += esc(text.slice(last, start)) + '<mark class="search-highlight">' + esc(text.slice(start, end)) + '</mark>';
    last = end;
  }
  return out + esc(text.slice(last));
}
