import { escapeHtml } from '../model/sanitize';

interface DiagramNode {
  id: string;
  label: string;
}

interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
}

/**
 * Ultra-fast, zero-dependency offline SVG renderer for Mermaid flowcharts
 * (flowchart TD/LR, graph TD/LR) and sequence diagrams. Keeps VeloWrite's
 * bundle tiny and sub-16ms even offline.
 */
export function renderMermaidSvg(source: string): string {
  const lines = source
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('%%'));

  if (lines.length === 0) {
    return '<div class="vw-mermaid-empty">Click to edit Mermaid diagram (e.g. <code>flowchart LR</code>)</div>';
  }

  const header = lines[0];
  if (/^sequenceDiagram/i.test(header)) {
    return renderSequenceSvg(lines.slice(1));
  }
  const isHorizontal = /^(?:flowchart|graph)\s+(?:LR|RL)/i.test(header);
  const bodyLines = /^(?:flowchart|graph)\s+/i.test(header) ? lines.slice(1) : lines;
  return renderFlowchartSvg(bodyLines, isHorizontal);
}

function parseNodeToken(raw: string): DiagramNode {
  const trimmed = raw.trim();
  const bracketMatch = /^([A-Za-z0-9_-]+)\s*[\[\(\{]+"?([^\]\)\}"]+)"?[\]\)\}]+$/.exec(trimmed);
  if (bracketMatch) {
    return { id: bracketMatch[1], label: bracketMatch[2].trim() };
  }
  const id = trimmed.replace(/[^A-Za-z0-9_-]/g, '') || 'N';
  return { id, label: trimmed };
}

function renderFlowchartSvg(lines: string[], isHorizontal: boolean): string {
  const nodes = new Map<string, DiagramNode>();
  const edges: DiagramEdge[] = [];

  for (const line of lines) {
    const edgeMatch = /^(.+?)\s*(?:-->|---|\.-+>)\s*(?:\|([^|]+)\|\s*)?(.+)$/.exec(line);
    if (edgeMatch) {
      const fromNode = parseNodeToken(edgeMatch[1]);
      const edgeLabel = edgeMatch[2]?.trim();
      const toNode = parseNodeToken(edgeMatch[3]);
      if (!nodes.has(fromNode.id) || fromNode.label !== fromNode.id) {
        nodes.set(fromNode.id, fromNode);
      }
      if (!nodes.has(toNode.id) || toNode.label !== toNode.id) {
        nodes.set(toNode.id, toNode);
      }
      edges.push({ from: fromNode.id, to: toNode.id, label: edgeLabel });
    } else {
      const standalone = parseNodeToken(line);
      if (standalone.id) nodes.set(standalone.id, standalone);
    }
  }

  const nodeList = Array.from(nodes.values());
  if (nodeList.length === 0) {
    return '<div class="vw-mermaid-empty">Enter nodes &amp; arrows, e.g. <code>A[Draft] --&gt; B[Export]</code></div>';
  }

  const boxW = 136;
  const boxH = 42;
  const gap = 52;
  const pad = 24;

  const positions = new Map<string, { x: number; y: number }>();
  nodeList.forEach((n, idx) => {
    if (isHorizontal) {
      positions.set(n.id, { x: pad + idx * (boxW + gap), y: pad + 18 });
    } else {
      positions.set(n.id, { x: pad + 40, y: pad + idx * (boxH + gap) });
    }
  });

  const width = isHorizontal
    ? pad * 2 + nodeList.length * boxW + Math.max(0, nodeList.length - 1) * gap
    : boxW + pad * 2 + 80;
  const height = isHorizontal
    ? boxH + pad * 2 + 36
    : pad * 2 + nodeList.length * boxH + Math.max(0, nodeList.length - 1) * gap;

  const edgeSvg = edges
    .map((e) => {
      const p1 = positions.get(e.from);
      const p2 = positions.get(e.to);
      if (!p1 || !p2) return '';
      const x1 = isHorizontal ? p1.x + boxW : p1.x + boxW / 2;
      const y1 = isHorizontal ? p1.y + boxH / 2 : p1.y + boxH;
      const x2 = isHorizontal ? p2.x : p2.x + boxW / 2;
      const y2 = isHorizontal ? p2.y + boxH / 2 : p2.y;
      const midX = (x1 + x2) / 2;
      const midY = (y1 + y2) / 2;
      const labelEl = e.label
        ? `<text x="${midX}" y="${midY - 6}" text-anchor="middle" class="vw-m-edge-label">${escapeHtml(e.label)}</text>`
        : '';
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="vw-m-edge" marker-end="url(#vw-arrow)" />${labelEl}`;
    })
    .join('');

  const nodeSvg = nodeList
    .map((n) => {
      const p = positions.get(n.id)!;
      return `<g transform="translate(${p.x},${p.y})">
        <rect width="${boxW}" height="${boxH}" rx="8" class="vw-m-node" />
        <text x="${boxW / 2}" y="${boxH / 2 + 4}" text-anchor="middle" class="vw-m-node-label">${escapeHtml(n.label.slice(0, 20))}</text>
      </g>`;
    })
    .join('');

  return `<svg class="vw-mermaid-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Mermaid flowchart">
    <defs>
      <marker id="vw-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" class="vw-m-arrow-head" />
      </marker>
    </defs>
    ${edgeSvg}
    ${nodeSvg}
  </svg>`;
}

function renderSequenceSvg(lines: string[]): string {
  const participants: string[] = [];
  const messages: Array<{ from: string; to: string; text: string }> = [];

  const ensureP = (name: string) => {
    if (!participants.includes(name)) participants.push(name);
  };

  for (const line of lines) {
    const m = /^([A-Za-z0-9_ ]+?)\s*-+>>?\s*([A-Za-z0-9_ ]+?)\s*:\s*(.+)$/.exec(line);
    if (m) {
      const from = m[1].trim();
      const to = m[2].trim();
      ensureP(from);
      ensureP(to);
      messages.push({ from, to, text: m[3].trim() });
    }
  }

  if (participants.length === 0) {
    return '<div class="vw-mermaid-empty">Enter sequence arrows, e.g. <code>Editor-&gt;&gt;IndexedDB: Autosave</code></div>';
  }

  const colW = 156;
  const pad = 28;
  const rowH = 42;
  const width = pad * 2 + participants.length * colW;
  const height = 86 + messages.length * rowH;

  const lifelines = participants
    .map((p, i) => {
      const cx = pad + i * colW + colW / 2;
      return `<rect x="${cx - 56}" y="16" width="112" height="32" rx="6" class="vw-m-node" />
        <text x="${cx}" y="36" text-anchor="middle" class="vw-m-node-label">${escapeHtml(p.slice(0, 16))}</text>
        <line x1="${cx}" y1="48" x2="${cx}" y2="${height - 16}" class="vw-m-lifeline" />`;
    })
    .join('');

  const msgSvg = messages
    .map((msg, idx) => {
      const i1 = participants.indexOf(msg.from);
      const i2 = participants.indexOf(msg.to);
      const x1 = pad + i1 * colW + colW / 2;
      const x2 = pad + i2 * colW + colW / 2;
      const y = 78 + idx * rowH;
      return `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" class="vw-m-edge" marker-end="url(#vw-arrow)" />
        <text x="${(x1 + x2) / 2}" y="${y - 6}" text-anchor="middle" class="vw-m-edge-label">${escapeHtml(msg.text.slice(0, 32))}</text>`;
    })
    .join('');

  return `<svg class="vw-mermaid-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Mermaid sequence diagram">
    <defs>
      <marker id="vw-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" class="vw-m-arrow-head" />
      </marker>
    </defs>
    ${lifelines}
    ${msgSvg}
  </svg>`;
}
