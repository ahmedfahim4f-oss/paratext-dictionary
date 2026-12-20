// الشبكة البصرية: البناء والرسم والزوم والسحب

const HUBS = {
  'عتبات العنونة': { label: 'العُنْوَانُ', seedId: 'TRM-080' },
  'الغلاف والعتبات البصرية': { label: 'الغِلَافُ', seedId: 'TRM-099' },
  'العتبات الداخلية والاستهلال': { label: 'المُقَدِّمَةُ', seedId: 'TRM-125' },
  'العتبات الخارجية والنقد': { label: 'المناص الخارجي', seedId: 'TRM-145' },
  'الببليوجرافيا والتوثيق': { label: 'الببليوجرافيا', seedId: 'TRM-017' },
  'الأسلوبية والبنية السردية': { label: 'الأسلوب والبنية', seedId: 'TRM-004' }
};

let activeHub = 'overview';
let graphNodes = [];
let graphEdges = [];
let draggedNode = null;
let focusedNodeId = null;
let graphBox = { w: 1000, h: 580 };
let viewPan = { scale: 1, x: 0, y: 0 };

function applyGraphTransform() {
  const vp = $('#networkViewport');
  if (vp) {
    vp.setAttribute('transform', `translate(${viewPan.x}, ${viewPan.y}) scale(${viewPan.scale})`);
  }
}

function zoomGraphBy(factor, pivotSvgX, pivotSvgY) {
  const nextScale = Math.max(0.6, Math.min(2.8, viewPan.scale * factor));
  if (nextScale === viewPan.scale) return;
  const cx = typeof pivotSvgX === 'number' ? pivotSvgX : graphBox.w / 2;
  const cy = typeof pivotSvgY === 'number' ? pivotSvgY : graphBox.h / 2;
  const ratio = nextScale / viewPan.scale;
  viewPan.x = cx - (cx - viewPan.x) * ratio;
  viewPan.y = cy - (cy - viewPan.y) * ratio;
  viewPan.scale = nextScale;
  applyGraphTransform();
}

function resetGraphZoom() {
  viewPan = { scale: 1, x: 0, y: 0 };
  applyGraphTransform();
}

function buildGraph(hubKey) {
  viewPan = { scale: 1, x: 0, y: 0 };
  graphNodes = [];
  graphEdges = [];
  focusedNodeId = null;

  const compact = window.innerWidth <= 640;
  graphBox = compact ? { w: 620, h: 640 } : { w: 1000, h: 580 };
  const crowded = hubKey !== 'overview' && terms.filter(t => categoryGroup(t.category) === hubKey).length > 35;
  if (crowded) graphBox = compact ? { w: 700, h: 1100 } : { w: 1200, h: 760 };
  const { w: W, h: H } = graphBox;
  const cx = W / 2;
  const cy = H / 2;
  const shortLabel = t => t.term_ar.replace(/\s*\[.*?\]/g, '').trim();

  $('#networkSvg').setAttribute('viewBox', `0 0 ${W} ${H}`);

  if (hubKey === 'overview') {
    graphNodes.push({ id: 'ROOT', label: 'عتبات النصوص', x: cx, y: cy, r: compact ? 40 : 44, kind: 'root', term: null });
    const entries = Object.entries(HUBS);
    entries.forEach(([groupName, cfg], i) => {
      const angle = (i / entries.length) * Math.PI * 2 - Math.PI / 2;
      const hx = cx + Math.cos(angle) * (compact ? 152 : 165);
      const hy = cy + Math.sin(angle) * (compact ? 160 : 155);
      const hubTerm = terms.find(t => t.id === cfg.seedId) || terms.find(t => categoryGroup(t.category) === groupName);
      const hubId = `HUB_${i}`;

      graphNodes.push({ id: hubId, label: cfg.label, x: hx, y: hy, r: compact ? 33 : 36, kind: 'hub', term: hubTerm });
      graphEdges.push({ source: 'ROOT', target: hubId, core: true });

      const children = terms
        .filter(t => categoryGroup(t.category) === groupName && (!hubTerm || t.id !== hubTerm.id))
        .slice(0, 4);

      children.forEach((child, j) => {
        const childAngle = angle + (j - (children.length - 1) / 2) * 0.52;
        const dist = (compact ? 88 : 105) + (j % 2) * (compact ? 22 : 26);
        const padX = compact ? 64 : 90;
        const padY = compact ? 46 : 48;
        graphNodes.push({
          id: child.id,
          label: shortLabel(child),
          x: Math.max(padX, Math.min(W - padX, hx + Math.cos(childAngle) * dist)),
          y: Math.max(42, Math.min(H - padY, hy + Math.sin(childAngle) * dist)),
          r: compact ? 15.5 : 17,
          kind: 'leaf',
          term: child
        });
        graphEdges.push({ source: hubId, target: child.id, core: false });
      });
    });
    return;
  }

  const cfg = HUBS[hubKey];
  const hubTerm = terms.find(t => t.id === cfg.seedId) || terms.find(t => categoryGroup(t.category) === hubKey);
  graphNodes.push({ id: 'HUB_CENTER', label: cfg.label, x: cx, y: cy, r: compact ? 38 : 42, kind: 'hub', term: hubTerm });

  const groupTerms = terms.filter(t => categoryGroup(t.category) === hubKey && (!hubTerm || t.id !== hubTerm.id));
  const innerCount = Math.min(10, groupTerms.length);
  const outerTerms = groupTerms.slice(innerCount);

  groupTerms.slice(0, innerCount).forEach((t, i) => {
    const angle = (i / innerCount) * Math.PI * 2 - Math.PI / 2;
    graphNodes.push({
      id: t.id,
      label: shortLabel(t),
      x: cx + Math.cos(angle) * (compact ? 132 : 145),
      y: cy + Math.sin(angle) * (compact ? 136 : 125),
      r: compact ? 18 : 20,
      kind: 'leaf',
      term: t
    });
    graphEdges.push({ source: 'HUB_CENTER', target: t.id, core: true });
  });

  outerTerms.forEach((t, i) => {
    const angle = (i / outerTerms.length) * Math.PI * 2 - Math.PI / 3;
    const padX = compact ? 64 : 95;
    graphNodes.push({
      id: t.id,
      label: shortLabel(t),
      x: Math.max(padX, Math.min(W - padX, cx + Math.cos(angle) * (compact ? 245 : 340))),
      y: Math.max(42, Math.min(H - 52, cy + Math.sin(angle) * (compact ? 250 : 235))),
      r: compact ? 15 : 16,
      kind: 'leaf',
      term: t
    });
    graphEdges.push({ source: groupTerms[i % innerCount].id, target: t.id, core: false });
  });
}

function svgLines(lines, baseY, lineHeight) {
  return lines.map((ln, idx) =>
    idx === 0
      ? `<tspan x="0" y="${baseY}">${esc(ln)}</tspan>`
      : `<tspan x="0" dy="${lineHeight}">${esc(ln)}</tspan>`
  ).join('');
}

function renderNodeLabel(node) {
  const cleanVisible = node.label.replace(/[\u064B-\u065F\u0670\u0640]/g, '').trim();
  const words = node.label.trim().split(/\s+/);
  const compact = graphBox.w <= 700;

  if (node.kind === 'root' || node.kind === 'hub') {
    const fill = node.kind === 'root' ? '#D4A446' : '#FFFFFF';
    const size = node.kind === 'root' ? (compact ? '13' : '13.5') : (compact ? '11.5' : '12');
    const baseY = node.kind === 'root' ? -7 : -6;
    const lineHeight = node.kind === 'root' ? '1.25em' : '1.2em';
    const content = words.length >= 2
      ? svgLines([words[0], words.slice(1).join(' ')], baseY, lineHeight)
      : esc(node.label);
    return `<text class="net-node-label" fill="${fill}" font-size="${size}">${content}</text>`;
  }

  const baseY = node.r + (compact ? 14 : 13);
  const leafSize = compact ? '12.5' : '11.5';
  // Keep 1-2 word labels intact; wrap 3+ long words onto 2 lines
  if (words.length > 2 && cleanVisible.length > 22) {
    const mid = Math.ceil(words.length / 2);
    return `<text class="net-node-label leaf-label" fill="#122328" font-size="${leafSize}">${svgLines([words.slice(0, mid).join(' '), words.slice(mid).join(' ')], baseY, '1.2em')}</text>`;
  }
  return `<text class="net-node-label leaf-label" fill="#122328" font-size="${leafSize}" y="${baseY}">${esc(node.label)}</text>`;
}

function declutter(svg, nodeMap) {
  const items = [...$$('.net-node', svg)].map(g => ({ g, n: nodeMap.get(g.dataset.id), b: g.getBBox() }));
  const { w: W, h: H } = graphBox;
  const gap = 4;
  for (let pass = 0; pass < 600; pass++) {
    let moved = false;
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const p = items[i];
        const q = items[j];
        const ox = Math.min(p.n.x + p.b.x + p.b.width, q.n.x + q.b.x + q.b.width) - Math.max(p.n.x + p.b.x, q.n.x + q.b.x) + gap;
        const oy = Math.min(p.n.y + p.b.y + p.b.height, q.n.y + q.b.y + q.b.height) - Math.max(p.n.y + p.b.y, q.n.y + q.b.y) + gap;
        if (ox <= 0 || oy <= 0) continue;
        moved = true;
        const axis = ox < oy ? 'x' : 'y';
        const push = (Math.min(ox, oy) / 2 + 0.5) * (p.n[axis] <= q.n[axis] ? 1 : -1);
        p.n[axis] -= push;
        q.n[axis] += push;
      }
    }
    items.forEach(({ n, b }) => {
      n.x = Math.max(-b.x, Math.min(W - b.x - b.width, n.x));
      n.y = Math.max(-b.y, Math.min(H - b.y - b.height, n.y));
    });
    if (!moved) break;
  }
  items.forEach(({ g, n }) => g.setAttribute('transform', `translate(${n.x}, ${n.y})`));
  $$('.net-edge', svg).forEach((line, i) => {
    const s = nodeMap.get(graphEdges[i].source);
    const t = nodeMap.get(graphEdges[i].target);
    line.setAttribute('x1', s.x);
    line.setAttribute('y1', s.y);
    line.setAttribute('x2', t.x);
    line.setAttribute('y2', t.y);
  });
}

function renderGraph() {
  const svg = $('#networkSvg');
  const nodeMap = new Map(graphNodes.map(n => [n.id, n]));

  const edgesMarkup = graphEdges.map((edge, idx) => {
    const s = nodeMap.get(edge.source);
    const t = nodeMap.get(edge.target);
    return `<line class="net-edge${edge.core ? ' core-edge' : ''}" data-idx="${idx}" x1="${s.x}" y1="${s.y}" x2="${t.x}" y2="${t.y}"/>`;
  }).join('');

  const nodesMarkup = graphNodes.map(node => {
    const style = node.kind === 'root'
      ? 'fill="#122328" stroke="#D4A446" stroke-width="3.5"'
      : node.kind === 'hub'
        ? 'fill="#8B3A2B" stroke="#D4A446" stroke-width="2.5"'
        : 'fill="#FFFFFF" stroke="#1B3B5A" stroke-width="2"';
    return `
      <g class="net-node" data-id="${node.id}" transform="translate(${node.x}, ${node.y})">
        <circle r="${node.r}" ${style}/>
        ${renderNodeLabel(node)}
      </g>`;
  }).join('');

  svg.innerHTML = `<g id="networkViewport"><g>${edgesMarkup}</g><g>${nodesMarkup}</g></g>`;
  applyGraphTransform();

  declutter(svg, nodeMap);

  const edgeEls = [...$$('.net-edge', svg)].map((line, i) => ({ edge: graphEdges[i], line }));
  const nodeEls = [...$$('.net-node', svg)].map(g => ({ node: nodeMap.get(g.dataset.id), g }));
  const tooltip = $('#networkTooltip');
  const tipAction = $('#tipAction');

  function focusNode(node) {
    focusedNodeId = node.id;
    const connected = new Set([node.id]);
    edgeEls.forEach(({ edge, line }) => {
      const isConn = edge.source === node.id || edge.target === node.id;
      line.classList.toggle('highlighted', isConn);
      line.classList.toggle('dimmed', !isConn);
      if (isConn) {
        connected.add(edge.source);
        connected.add(edge.target);
      }
    });
    nodeEls.forEach(({ node: n, g: ng }) => ng.classList.toggle('dimmed', !connected.has(n.id)));

    $('#tipTitle').textContent = node.term ? node.term.term_ar : 'عتبات النصوص (Paratexts)';
    $('#tipLangs').textContent = node.term
      ? `${node.term.term_en || ''} | ${node.term.term_fr || ''}`
      : `${terms.length} مصطلحاً في 6 محاور رئيسية`;
    tipAction.style.display = isTouch && node.term ? 'inline-block' : 'none';
    tipAction.dataset.id = node.term ? node.term.id : '';
    tooltip.classList.add('visible');
  }

  applyNetworkSearchHighlight = function() {
    const raw = ($('#networkSearchInput')?.value || $('#searchInput')?.value || '').trim();
    const hasFilter = Boolean(raw) || playlistOnly || activeLetter !== 'الكل' || activeCategory !== 'الكل';
    const badge = $('#networkMatchBadge');

    if (!hasFilter) {
      nodeEls.forEach(({ g: ng }) => ng.classList.remove('search-match', 'dimmed'));
      edgeEls.forEach(({ line }) => line.classList.remove('highlighted', 'dimmed'));
      if (badge) {
        badge.textContent = '';
        badge.classList.remove('visible');
      }
      return;
    }

    const matchedIds = new Set(visibleTerms.map(t => t.id));
    const matchedGroups = new Set(visibleTerms.map(t => categoryGroup(t.category)));
    const activeIds = new Set();
    let matchCount = 0;

    nodeEls.forEach(({ node: n, g: ng }) => {
      const isMatch =
        (n.term && matchedIds.has(n.term.id)) ||
        (n.kind === 'hub' && n.groupName && matchedGroups.has(n.groupName));
      ng.classList.toggle('search-match', Boolean(isMatch));
      ng.classList.toggle('dimmed', !isMatch && n.kind !== 'root');
      if (isMatch) {
        activeIds.add(n.id);
        matchCount++;
      }
    });

    edgeEls.forEach(({ edge, line }) => {
      const hit = activeIds.has(edge.source) || activeIds.has(edge.target);
      line.classList.toggle('highlighted', hit);
      line.classList.toggle('dimmed', !hit);
    });

    if (badge) {
      badge.textContent = matchCount > 0 ? `مطابق: ${matchCount}` : 'لا توجد عقد مطابقة هنا';
      badge.classList.add('visible');
    }
  };

  applyNetworkSearchHighlight();

  function clearFocus() {
    focusedNodeId = null;
    edgeEls.forEach(({ line }) => line.classList.remove('highlighted', 'dimmed'));
    nodeEls.forEach(({ g: ng }) => ng.classList.remove('dimmed'));
    tooltip.classList.remove('visible');
    applyNetworkSearchHighlight();
  }

  let panState = null;

  svg.onpointerdown = (e) => {
    if (e.target !== svg) return;
    panState = {
      startX: e.clientX,
      startY: e.clientY,
      origX: viewPan.x,
      origY: viewPan.y,
      moved: false
    };
    svg.classList.add('is-panning');
    try { svg.setPointerCapture(e.pointerId); } catch {}
  };

  svg.onwheel = (e) => {
    e.preventDefault();
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) * (graphBox.w / rect.width);
    const py = (e.clientY - rect.top) * (graphBox.h / rect.height);
    const factor = e.deltaY < 0 ? 1.14 : 0.88;
    zoomGraphBy(factor, px, py);
  };

  function moveDraggedNode(e) {
    if (panState) {
      const dxPx = e.clientX - panState.startX;
      const dyPx = e.clientY - panState.startY;
      if (Math.abs(dxPx) > 4 || Math.abs(dyPx) > 4) panState.moved = true;
      const rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      viewPan.x = panState.origX + dxPx * (graphBox.w / rect.width);
      viewPan.y = panState.origY + dyPx * (graphBox.h / rect.height);
      applyGraphTransform();
      return;
    }
    if (!draggedNode) return;
    const { node, g, edgeEls: activeEdges } = draggedNode;
    if (Math.abs(e.clientX - draggedNode.startX) > 4 || Math.abs(e.clientY - draggedNode.startY) > 4) {
      draggedNode.moved = true;
    }
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const svgX = (e.clientX - rect.left) * (graphBox.w / rect.width);
    const svgY = (e.clientY - rect.top) * (graphBox.h / rect.height);
    const worldX = (svgX - viewPan.x) / viewPan.scale;
    const worldY = (svgY - viewPan.y) / viewPan.scale;
    node.x = Math.max(node.r, Math.min(graphBox.w - node.r, worldX));
    node.y = Math.max(node.r, Math.min(graphBox.h - node.r, worldY));
    g.setAttribute('transform', `translate(${node.x}, ${node.y})`);

    activeEdges.forEach(({ edge, line }) => {
      if (edge.source === node.id) {
        line.setAttribute('x1', node.x);
        line.setAttribute('y1', node.y);
      } else if (edge.target === node.id) {
        line.setAttribute('x2', node.x);
        line.setAttribute('y2', node.y);
      }
    });
  }

  function endDrag(e) {
    if (panState) {
      const wasClick = !panState.moved;
      panState = null;
      svg.classList.remove('is-panning');
      if (wasClick) clearFocus();
      return;
    }
    if (!draggedNode) return;
    const { node, moved, wasFocused } = draggedNode;
    draggedNode = null;
    if (moved || !node.term) return;
    if (e.pointerType === 'mouse' || wasFocused) {
      openTerm(node.term.id);
    }
  }

  svg.onpointermove = moveDraggedNode;
  svg.onpointerup = endDrag;
  svg.onpointercancel = () => {
    draggedNode = null;
    panState = null;
    svg.classList.remove('is-panning');
  };

  nodeEls.forEach(({ node, g }) => {
    g.addEventListener('mouseenter', () => {
      if (!draggedNode) focusNode(node);
    });
    g.addEventListener('mouseleave', () => {
      if (!draggedNode) clearFocus();
    });

    g.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const wasFocused = focusedNodeId === node.id;
      draggedNode = {
        node,
        g,
        edgeEls,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        wasFocused
      };
      if (e.pointerType !== 'mouse') focusNode(node);
      try {
        svg.setPointerCapture(e.pointerId);
      } catch {}
    });
  });
}

$('#netZoomInBtn')?.addEventListener('click', () => zoomGraphBy(1.2));
$('#netZoomOutBtn')?.addEventListener('click', () => zoomGraphBy(0.83));
$('#netZoomResetBtn')?.addEventListener('click', resetGraphZoom);

$('#tipAction').addEventListener('click', (e) => {
  const id = e.currentTarget.dataset.id;
  if (id) openTerm(id);
});

$('#hubPills').addEventListener('click', (e) => {
  const pill = e.target.closest('.hub-pill');
  if (!pill) return;
  $$('.hub-pill').forEach(p => p.classList.remove('active'));
  pill.classList.add('active');
  activeHub = pill.dataset.hub;
  buildGraph(activeHub);
  renderGraph();
});

function switchView(showNetwork) {
  const tabLexicon = $('#tabLexiconBtn');
  const tabNetwork = $('#tabNetworkBtn');
  tabLexicon.classList.toggle('active', !showNetwork);
  tabNetwork.classList.toggle('active', showNetwork);
  tabLexicon.setAttribute('aria-selected', String(!showNetwork));
  tabNetwork.setAttribute('aria-selected', String(showNetwork));
  $('#lexiconView').style.display = showNetwork ? 'none' : 'flex';
  $('#networkSection').classList.toggle('active', showNetwork);
  if (showNetwork) {
    buildGraph(activeHub);
    renderGraph();
  }
}

$('#tabLexiconBtn').addEventListener('click', () => switchView(false));
$('#tabNetworkBtn').addEventListener('click', () => switchView(true));

let resizeTimer = null;
window.addEventListener('resize', () => {
  if (!$('#networkSection').classList.contains('active')) return;
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const nextCompact = window.innerWidth <= 640;
    if ((graphBox.w <= 700) !== nextCompact) {
      buildGraph(activeHub);
      renderGraph();
    }
  }, 150);
});
