// App entry point: decides which page to render
// 앱 진입점: 어떤 페이지를 그릴지 결정
import { parseMarkdown } from './markdown.js';
import { parseFrontMatter } from './frontmatter.js';
import { initTheme } from './theme.js';

const SITE_TITLE = '바로바로 블로그';
const MANIFEST_URL = 'posts/index.json';
const RE_SLUG = /^[a-z0-9-]+$/;
const RE_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_TAG_LENGTH = 50;
// Rough Korean reading speed (characters per minute)
// 대략적인 한글 읽기 속도 (분당 글자 수)
const CHARS_PER_MINUTE = 500;

// ---------- Helpers / 도우미 함수 ----------

// Create an element with optional class and text (text is always set via textContent)
// 요소 생성 (텍스트는 항상 textContent로 넣어 XSS 방지)
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Format "YYYY-MM-DD" as a Korean long date
// "YYYY-MM-DD"를 한국어 날짜 형식으로 변환
function formatDate(value) {
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long' }).format(date);
}

function readingMinutes(text) {
  const chars = text.replace(/\s+/g, '').length;
  return Math.max(1, Math.round(chars / CHARS_PER_MINUTE));
}

function postUrl(slug) {
  return `post.html?slug=${encodeURIComponent(slug)}`;
}

function tagUrl(tag) {
  return `index.html?tag=${encodeURIComponent(tag)}`;
}

// Validate one manifest entry; returns a clean object or null
// 매니페스트 항목 하나를 검증해 정리된 객체 또는 null 반환
function validateEntry(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const { slug, title, date, tags, description } = entry;
  if (typeof slug !== 'string' || !RE_SLUG.test(slug)) return null;
  if (typeof title !== 'string' || title.trim() === '') return null;
  if (typeof date !== 'string' || !RE_DATE.test(date)) return null;
  return {
    slug,
    title: title.trim(),
    date,
    description: typeof description === 'string' ? description : '',
    tags: Array.isArray(tags)
      ? tags.filter((t) => typeof t === 'string' && t.length > 0 && t.length <= MAX_TAG_LENGTH)
      : [],
  };
}

// Load and validate the post list, newest first
// 글 목록을 불러와 검증하고 최신순으로 정렬
async function loadManifest() {
  const res = await fetch(MANIFEST_URL, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`글 목록을 불러오지 못했습니다. (HTTP ${res.status})`);
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error('posts/index.json 형식이 올바르지 않습니다.');
  return data
    .map(validateEntry)
    .filter(Boolean)
    .sort((a, b) => b.date.localeCompare(a.date));
}

function renderTags(tags) {
  const list = el('ul', 'tags');
  list.setAttribute('aria-label', '태그');
  tags.forEach((tag) => {
    const item = el('li');
    const link = el('a', 'tag', `#${tag}`);
    link.href = tagUrl(tag);
    item.append(link);
    list.append(item);
  });
  return list;
}

function renderError(container, message) {
  container.replaceChildren();
  const box = el('div', 'status status-error');
  box.setAttribute('role', 'alert');
  box.append(el('p', '', message));
  const back = el('a', '', '← 글 목록으로 돌아가기');
  back.href = 'index.html';
  box.append(back);
  container.append(box);
}

// ---------- List page / 목록 페이지 ----------

async function renderListPage() {
  const listEl = document.getElementById('post-list');
  const filterEl = document.getElementById('tag-filter');

  // Validate the tag query parameter
  // 태그 쿼리 파라미터 검증
  const rawTag = new URLSearchParams(location.search).get('tag');
  const activeTag = rawTag && rawTag.length <= MAX_TAG_LENGTH ? rawTag : null;

  try {
    const posts = await loadManifest();
    const visible = activeTag ? posts.filter((p) => p.tags.includes(activeTag)) : posts;

    if (activeTag) {
      filterEl.hidden = false;
      filterEl.replaceChildren();
      filterEl.append(el('span', '', `‘${activeTag}’ 태그 글 ${visible.length}개`));
      const clear = el('a', 'tag-clear', '전체 보기');
      clear.href = 'index.html';
      filterEl.append(clear);
      document.title = `#${activeTag} - ${SITE_TITLE}`;
    }

    listEl.replaceChildren();
    if (visible.length === 0) {
      listEl.append(el('p', 'status', '아직 글이 없습니다.'));
      return;
    }

    visible.forEach((post) => {
      const card = el('article', 'post-card');
      const title = el('h2', 'post-card-title');
      const link = el('a', '', post.title);
      link.href = postUrl(post.slug);
      title.append(link);

      const time = el('time', 'post-card-date', formatDate(post.date));
      time.dateTime = post.date;

      card.append(time, title);
      if (post.description) card.append(el('p', 'post-card-desc', post.description));
      if (post.tags.length) card.append(renderTags(post.tags));
      listEl.append(card);
    });
  } catch (err) {
    renderError(listEl, err.message);
  }
}

// ---------- Post page / 글 상세 페이지 ----------

function renderPostNav(posts, index) {
  const nav = document.getElementById('post-nav');
  nav.replaceChildren();
  // posts are newest first: index-1 is newer, index+1 is older
  // 최신순 정렬이므로 index-1은 다음(최신) 글, index+1은 이전 글
  const older = posts[index + 1];
  const newer = posts[index - 1];

  const makeLink = (post, label, cls) => {
    const a = el('a', `post-nav-link ${cls}`);
    a.href = postUrl(post.slug);
    a.append(el('span', 'post-nav-label', label), el('span', 'post-nav-title', post.title));
    return a;
  };

  if (older) nav.append(makeLink(older, '← 이전 글', 'prev'));
  if (newer) nav.append(makeLink(newer, '다음 글 →', 'next'));
  nav.hidden = !older && !newer;
}

async function renderPostPage() {
  const article = document.getElementById('post');
  const slug = new URLSearchParams(location.search).get('slug');

  // Accept only safe slugs to prevent path traversal (e.g. "../")
  // 경로 조작("../" 등)을 막기 위해 안전한 slug만 허용
  if (!slug || !RE_SLUG.test(slug)) {
    renderError(article, '잘못된 글 주소입니다.');
    return;
  }

  try {
    const posts = await loadManifest();
    const index = posts.findIndex((p) => p.slug === slug);
    if (index === -1) {
      renderError(article, '글을 찾을 수 없습니다.');
      return;
    }
    const entry = posts[index];

    const res = await fetch(`posts/${slug}.md`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`글을 불러오지 못했습니다. (HTTP ${res.status})`);
    const { data, content } = parseFrontMatter(await res.text());

    const title = typeof data.title === 'string' && data.title ? data.title : entry.title;
    const date = typeof data.date === 'string' && RE_DATE.test(data.date) ? data.date : entry.date;
    const tags = Array.isArray(data.tags) ? data.tags : entry.tags;
    document.title = `${title} - ${SITE_TITLE}`;

    // Header: built with textContent / 머리글: textContent로 생성
    const header = el('header', 'post-header');
    header.append(el('h1', 'post-title', title));
    const meta = el('p', 'post-meta');
    const time = el('time', '', formatDate(date));
    time.dateTime = date;
    meta.append(time, el('span', 'meta-sep', '·'), el('span', '', `${readingMinutes(content)}분 읽기`));
    header.append(meta);
    if (tags.length) header.append(renderTags(tags.filter((t) => typeof t === 'string')));

    // Body: innerHTML is used only for the escaped parser output
    // 본문: innerHTML은 이스케이프된 파서 결과에만 사용
    const body = el('div', 'post-body');
    body.innerHTML = parseMarkdown(content);

    article.replaceChildren(header, body);
    renderPostNav(posts, index);
  } catch (err) {
    renderError(article, err.message);
  }
}

// ---------- Start / 시작 ----------

initTheme();

if (document.body.dataset.page === 'post') {
  renderPostPage();
} else {
  renderListPage();
}
