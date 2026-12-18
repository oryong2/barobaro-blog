// Minimal markdown-to-HTML converter (no external dependencies)
// 외부 라이브러리 없이 만든 간단한 마크다운 → HTML 변환기
//
// Security: all text is HTML-escaped before formatting, and raw HTML is never passed through.
// 보안: 모든 텍스트는 서식 적용 전에 이스케이프하며, 원본 HTML은 그대로 통과시키지 않습니다.

// Placeholder markers (Unicode private-use characters)
// 자리표시자 기호 (유니코드 사용자 정의 영역 문자)
const PH_START = '';
const PH_END = '';

const ALLOWED_SCHEMES = ['http:', 'https:', 'mailto:'];

// Escape HTML special characters
// HTML 특수문자를 이스케이프
export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Allow only http/https/mailto or relative URLs; block javascript:, data:, etc.
// http/https/mailto 또는 상대 경로만 허용하고 javascript:, data: 등은 차단
export function sanitizeUrl(url) {
  // Browsers ignore control chars and whitespace inside schemes, so remove them before checking
  // 브라우저는 스킴 안의 제어문자·공백을 무시하므로 검사 전에 제거
  const normalized = String(url).replace(/[\u0000- \u007F-\u009F]/g, '').toLowerCase();
  const scheme = normalized.match(/^([a-z][a-z0-9+.-]*):/);
  if (scheme && !ALLOWED_SCHEMES.includes(scheme[0])) {
    return '#';
  }
  return url;
}

// Is the URL pointing to another site?
// 외부 사이트 주소인지 확인
function isExternal(url) {
  return /^https?:\/\//i.test(url);
}

// Make a heading id that also works with Korean text
// 한글에서도 동작하는 제목 id 생성
function slugify(text) {
  return text
    .toLowerCase()
    .replace(/<[^>]*>/g, '')
    .replace(/&[a-z0-9#]+;/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-');
}

// Apply emphasis: bold, italic, strikethrough
// 강조 서식 적용: 굵게, 기울임, 취소선
function applyEmphasis(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/__(.+?)__/g, '<strong>$1</strong>')
    .replace(/~~(.+?)~~/g, '<del>$1</del>')
    .replace(/\*([^*\s][^*]*?)\*/g, '<em>$1</em>')
    .replace(/(^|[^\p{L}\p{N}_])_([^_\s][^_]*?)_(?![\p{L}\p{N}_])/gu, '$1<em>$2</em>');
}

// Convert inline markdown (code, images, links, emphasis, line breaks)
// 인라인 마크다운 변환 (코드, 이미지, 링크, 강조, 줄바꿈)
export function parseInline(raw) {
  const tokens = [];
  const keep = (html) => {
    tokens.push(html);
    return `${PH_START}${tokens.length - 1}${PH_END}`;
  };

  // Drop stray placeholder characters from the source so they cannot be forged
  // 원문에 섞인 자리표시자 문자를 제거해 위조를 막음
  let text = String(raw).replace(/[]/g, '');

  // 1) Inline code first, so its content is never formatted
  // 1) 인라인 코드를 먼저 처리해서 내부에 서식이 적용되지 않게 함
  text = text.replace(/(`+)([\s\S]+?)\1/g, (m, ticks, code) => keep(`<code>${escapeHtml(code.trim())}</code>`));

  // 2) Escape everything else
  // 2) 나머지 전체를 이스케이프
  text = escapeHtml(text);

  // 3) Images: ![alt](url)
  // 3) 이미지
  text = text.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt, url) =>
    keep(`<img src="${sanitizeUrl(url)}" alt="${alt}" loading="lazy">`));

  // 4) Links: [text](url)
  // 4) 링크
  text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, url) => {
    const safe = sanitizeUrl(url);
    const extra = isExternal(safe) ? ' target="_blank" rel="noopener noreferrer"' : '';
    return keep(`<a href="${safe}"${extra}>${applyEmphasis(label)}</a>`);
  });

  // 5) Emphasis
  // 5) 강조
  text = applyEmphasis(text);

  // 6) Hard line break: two trailing spaces or a backslash before a newline
  // 6) 강제 줄바꿈: 줄 끝 공백 2개 이상 또는 역슬래시
  text = text.replace(/(?: {2,}|\\)\n/g, '<br>\n');

  // 7) Restore placeholders (recursively, since link labels may contain inline code)
  // 7) 자리표시자 복원 (링크 텍스트 안에 인라인 코드가 있을 수 있어 재귀적으로 처리)
  const restore = (str) => str.replace(
    new RegExp(`${PH_START}(\\d+)${PH_END}`, 'g'),
    (m, idx) => restore(tokens[Number(idx)] ?? ''),
  );
  return restore(text);
}

// ---------- Block-level patterns / 블록 단위 패턴 ----------

const RE_FENCE = /^ {0,3}(`{3,}|~{3,})\s*([\w+#.-]*)\s*$/;
const RE_HEADING = /^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const RE_HR = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/;
const RE_QUOTE = /^ {0,3}>/;
const RE_LIST = /^( *)([-*+]|\d{1,9}[.)])\s+(.*)$/;
const RE_TABLE_SEP = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

const isBlank = (line) => line.trim() === '';
const indentOf = (line) => line.match(/^ */)[0].length;

// Does this line start a new block (used to end paragraphs)?
// 새 블록이 시작되는 줄인지 확인 (문단 종료 판단용)
function startsBlock(line) {
  return RE_FENCE.test(line) || RE_HEADING.test(line) || RE_HR.test(line)
    || RE_QUOTE.test(line) || RE_LIST.test(line);
}

// Split a table row into trimmed cells
// 표의 한 줄을 셀 단위로 분리
function splitRow(line) {
  let row = line.trim();
  if (row.startsWith('|')) row = row.slice(1);
  if (row.endsWith('|') && !row.endsWith('\\|')) row = row.slice(0, -1);
  return row.split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\\|/g, '|'));
}

// Parse a GFM table starting at index i
// i번째 줄부터 GFM 표 파싱
function parseTable(lines, i) {
  const header = splitRow(lines[i]);
  const aligns = splitRow(lines[i + 1]).map((cell) => {
    const left = cell.startsWith(':');
    const right = cell.endsWith(':');
    if (left && right) return 'center';
    if (right) return 'right';
    if (left) return 'left';
    return '';
  });
  const alignAttr = (col) => (aligns[col] ? ` style="text-align:${aligns[col]}"` : '');

  let j = i + 2;
  const body = [];
  while (j < lines.length && !isBlank(lines[j]) && lines[j].includes('|')) {
    body.push(splitRow(lines[j]));
    j++;
  }

  const head = header.map((cell, c) => `<th${alignAttr(c)}>${parseInline(cell)}</th>`).join('');
  const rows = body.map((cells) => {
    const tds = header.map((_, c) => `<td${alignAttr(c)}>${parseInline(cells[c] ?? '')}</td>`).join('');
    return `<tr>${tds}</tr>`;
  }).join('\n');

  // Wrap in a scroll container so wide tables do not break mobile layout
  // 넓은 표가 모바일 레이아웃을 깨지 않도록 스크롤 영역으로 감쌈
  const html = `<div class="table-wrap"><table>\n<thead><tr>${head}</tr></thead>\n<tbody>\n${rows}\n</tbody>\n</table></div>`;
  return { html, next: j };
}

// Parse a (possibly nested) list starting at index i
// i번째 줄부터 (중첩 가능한) 목록 파싱
function parseList(lines, i, ctx) {
  const first = lines[i].match(RE_LIST);
  const baseIndent = first[1].length;
  const ordered = /\d/.test(first[2]);
  const start = ordered ? parseInt(first[2], 10) : 1;

  const items = [];
  let current = null;
  let loose = false;
  let j = i;

  while (j < lines.length) {
    const line = lines[j];

    if (isBlank(line)) {
      // Look ahead: the list continues only if the next text is indented or is a sibling item
      // 다음 내용이 들여쓰기되어 있거나 같은 목록의 항목일 때만 목록이 이어짐
      let k = j + 1;
      while (k < lines.length && isBlank(lines[k])) k++;
      if (k >= lines.length) break;
      const nextMatch = lines[k].match(RE_LIST);
      const sibling = nextMatch && nextMatch[1].length <= baseIndent + 1 && /\d/.test(nextMatch[2]) === ordered;
      if (!sibling && indentOf(lines[k]) < current.contentIndent) break;
      loose = true;
      current.lines.push('');
      j++;
      continue;
    }

    const m = line.match(RE_LIST);
    if (m && m[1].length <= baseIndent + 1) {
      // A marker at the same level: new item, or a different list type ends this list
      // 같은 수준의 표시: 새 항목이거나, 다른 종류 목록이면 현재 목록 종료
      if (/\d/.test(m[2]) !== ordered) break;
      const markerWidth = line.length - line.trimStart().length + m[2].length + 1;
      current = { lines: [m[3]], contentIndent: markerWidth };
      items.push(current);
      j++;
      continue;
    }

    if (indentOf(line) <= baseIndent && startsBlock(line) && !m) break;
    if (indentOf(line) <= baseIndent && isBlank(lines[j - 1] ?? '')) break;

    // Continuation line: strip up to the item's content indent
    // 이어지는 줄: 항목 내용 들여쓰기만큼 공백 제거
    const strip = Math.min(indentOf(line), current.contentIndent);
    current.lines.push(line.slice(strip));
    j++;
  }

  const tag = ordered ? 'ol' : 'ul';
  const startAttr = ordered && start !== 1 ? ` start="${start}"` : '';
  const lis = items.map((item) => {
    const inner = parseBlocks(item.lines, { ...ctx, tight: !loose });
    return `<li>${inner}</li>`;
  }).join('\n');

  return { html: `<${tag}${startAttr}>\n${lis}\n</${tag}>`, next: j };
}

// Parse block-level markdown lines into HTML
// 블록 단위 마크다운 줄들을 HTML로 변환
function parseBlocks(lines, ctx) {
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (isBlank(line)) {
      i++;
      continue;
    }

    // Fenced code block
    // 펜스 코드 블록
    const fence = line.match(RE_FENCE);
    if (fence) {
      const marker = fence[1];
      const lang = fence[2];
      const code = [];
      i++;
      while (i < lines.length && !new RegExp(`^ {0,3}${marker[0]}{${marker.length},}\\s*$`).test(lines[i])) {
        code.push(lines[i]);
        i++;
      }
      i++; // skip closing fence / 닫는 펜스 건너뜀
      const cls = lang ? ` class="language-${escapeHtml(lang)}"` : '';
      out.push(`<pre><code${cls}>${escapeHtml(code.join('\n'))}</code></pre>`);
      continue;
    }

    // Heading
    // 제목
    const heading = line.match(RE_HEADING);
    if (heading) {
      const level = heading[1].length;
      const html = parseInline(heading[2]);
      let id = slugify(html) || `section-${ctx.ids.size + 1}`;
      // Keep ids unique within the document
      // 문서 안에서 id가 겹치지 않게 처리
      const count = ctx.ids.get(id) || 0;
      ctx.ids.set(id, count + 1);
      if (count > 0) id = `${id}-${count}`;
      out.push(`<h${level} id="${escapeHtml(id)}">${html}</h${level}>`);
      i++;
      continue;
    }

    // Horizontal rule
    // 수평선
    if (RE_HR.test(line)) {
      out.push('<hr>');
      i++;
      continue;
    }

    // Blockquote (content parsed recursively)
    // 인용문 (내용은 재귀적으로 파싱)
    if (RE_QUOTE.test(line)) {
      const quote = [];
      while (i < lines.length && RE_QUOTE.test(lines[i])) {
        quote.push(lines[i].replace(/^ {0,3}> ?/, ''));
        i++;
      }
      out.push(`<blockquote>\n${parseBlocks(quote, { ...ctx, tight: false })}\n</blockquote>`);
      continue;
    }

    // Table: header row followed by a separator row
    // 표: 머리글 줄 다음에 구분선 줄
    if (line.includes('|') && i + 1 < lines.length && RE_TABLE_SEP.test(lines[i + 1]) && lines[i + 1].includes('-')) {
      const table = parseTable(lines, i);
      out.push(table.html);
      i = table.next;
      continue;
    }

    // List
    // 목록
    if (RE_LIST.test(line)) {
      const list = parseList(lines, i, ctx);
      out.push(list.html);
      i = list.next;
      continue;
    }

    // Paragraph: collect until a blank line or another block starts
    // 문단: 빈 줄이나 다른 블록이 나올 때까지 모음
    const para = [line.trimStart()];
    i++;
    while (i < lines.length && !isBlank(lines[i]) && !startsBlock(lines[i])) {
      // Keep trailing spaces for hard line breaks
      // 강제 줄바꿈 판단을 위해 줄 끝 공백은 유지
      para.push(lines[i].trimStart());
      i++;
    }
    const inner = parseInline(para.join('\n').replace(/\s+$/, ''));
    out.push(ctx.tight ? inner : `<p>${inner}</p>`);
  }

  return out.join('\n');
}

// Convert a markdown document to an HTML string
// 마크다운 문서를 HTML 문자열로 변환
export function parseMarkdown(markdown) {
  if (typeof markdown !== 'string') return '';
  const lines = markdown
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, '    ')
    .split('\n');
  return parseBlocks(lines, { tight: false, ids: new Map() });
}
