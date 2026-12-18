// Simple test runner: compare parser output with expected HTML
// 간단한 테스트 실행기: 파서 결과를 기대 HTML과 비교
import { parseMarkdown, sanitizeUrl } from '../js/markdown.js';
import { parseFrontMatter } from '../js/frontmatter.js';

const cases = [
  // ---------- Blocks / 블록 ----------
  ['제목', '# 안녕 세계', '<h1 id="안녕-세계">안녕 세계</h1>'],
  ['중복 제목 id', '## A\n## A', '<h2 id="a">A</h2>\n<h2 id="a-1">A</h2>'],
  ['문단', '첫 줄\n둘째 줄', '<p>첫 줄\n둘째 줄</p>'],
  ['강제 줄바꿈', '첫 줄  \n둘째 줄', '<p>첫 줄<br>\n둘째 줄</p>'],
  ['수평선', '---', '<hr>'],
  ['인용문', '> 인용\n> **굵게**', '<blockquote>\n<p>인용\n<strong>굵게</strong></p>\n</blockquote>'],
  ['순서 없는 목록', '- a\n- b', '<ul>\n<li>a</li>\n<li>b</li>\n</ul>'],
  ['순서 있는 목록 시작 번호', '3. a\n4. b', '<ol start="3">\n<li>a</li>\n<li>b</li>\n</ol>'],
  ['중첩 목록', '- a\n  - b\n- c', '<ul>\n<li>a\n<ul>\n<li>b</li>\n</ul></li>\n<li>c</li>\n</ul>'],
  ['목록 뒤 문단', '- a\n\n문단', '<ul>\n<li>a</li>\n</ul>\n<p>문단</p>'],
  ['코드 블록', '```js\nconst a = 1 < 2;\n```', '<pre><code class="language-js">const a = 1 &lt; 2;</code></pre>'],
  ['코드 블록 안 마크다운 무시', '```\n**x**\n```', '<pre><code>**x**</code></pre>'],
  ['표', '| a | b |\n|:--|--:|\n| 1 | 2 |',
    '<div class="table-wrap"><table>\n<thead><tr><th style="text-align:left">a</th><th style="text-align:right">b</th></tr></thead>\n<tbody>\n<tr><td style="text-align:left">1</td><td style="text-align:right">2</td></tr>\n</tbody>\n</table></div>'],

  // ---------- Inline / 인라인 ----------
  ['굵게·기울임·취소선', '**b** *i* ~~s~~', '<p><strong>b</strong> <em>i</em> <del>s</del></p>'],
  ['밑줄 기울임', '_i_ snake_case_name', '<p><em>i</em> snake_case_name</p>'],
  ['인라인 코드 안 서식 무시', '`**x**`', '<p><code>**x**</code></p>'],
  ['내부 링크', '[글](post.html?slug=a)', '<p><a href="post.html?slug=a">글</a></p>'],
  ['외부 링크', '[x](https://example.com)', '<p><a href="https://example.com" target="_blank" rel="noopener noreferrer">x</a></p>'],
  ['링크 안 인라인 코드', '[`code`](a.html)', '<p><a href="a.html"><code>code</code></a></p>'],
  ['이미지', '![고양이](img/cat.png)', '<p><img src="img/cat.png" alt="고양이" loading="lazy"></p>'],
  ['URL 안 밑줄 보존', '[x](a_b_c.html)', '<p><a href="a_b_c.html">x</a></p>'],

  // ---------- Security / 보안 ----------
  ['script 태그 이스케이프', '<script>alert(1)</script>', '<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>'],
  ['img onerror 이스케이프', '<img src=x onerror=alert(1)>', '<p>&lt;img src=x onerror=alert(1)&gt;</p>'],
  ['javascript: 링크 차단', '[x](javascript:alert(1))', '<p><a href="#">x</a>)</p>'],
  ['대문자 JavaScript: 차단', '[x](JaVaScRiPt:alert)', '<p><a href="#">x</a></p>'],
  ['data: 이미지 차단', '![x](data:image/svg+xml,abc)', '<p><img src="#" alt="x" loading="lazy"></p>'],
  ['속성 탈출 시도', '[x](a"onmouseover="alert(1))', '<p><a href="a&quot;onmouseover=&quot;alert(1">x</a>)</p>'],
  ['alt 속성 탈출 시도', '![a" onerror="x](b.png)', '<p><img src="b.png" alt="a&quot; onerror=&quot;x" loading="lazy"></p>'],
];

const results = document.getElementById('results');
let passed = 0;

// Render one result row with textContent (never innerHTML)
// 결과 한 줄을 textContent로 표시 (innerHTML 사용 안 함)
function report(name, ok, detail) {
  const li = document.createElement('li');
  const title = document.createElement('strong');
  title.className = ok ? 'pass' : 'fail';
  title.textContent = `${ok ? '✔ 통과' : '✘ 실패'} – ${name}`;
  li.append(title);
  if (!ok) {
    const pre = document.createElement('pre');
    pre.textContent = detail;
    li.append(pre);
  }
  results.append(li);
  if (ok) passed++;
}

for (const [name, input, expected] of cases) {
  const actual = parseMarkdown(input);
  report(name, actual === expected, `입력:\n${input}\n\n기대:\n${expected}\n\n실제:\n${actual}`);
}

// Injection via code fence language name must stay escaped
// 코드 블록 언어 이름을 통한 주입은 이스케이프된 상태로 남아야 함
const fenceOut = parseMarkdown('```js"><script>\nx\n```');
report('코드 블록 언어 이름 주입', !/<script/i.test(fenceOut) && !fenceOut.includes('class="language-js"'), fenceOut);

// Extra checks for helpers / 보조 함수 추가 검사
report('sanitizeUrl: 제어문자 섞인 javascript:', sanitizeUrl('java\tscript:alert(1)') === '#', sanitizeUrl('java\tscript:alert(1)'));
report('sanitizeUrl: mailto 허용', sanitizeUrl('mailto:a@example.com') === 'mailto:a@example.com', '');

const fm = parseFrontMatter('---\ntitle: "제목"\ntags: [a, b]\n---\n본문');
report('front matter 파싱',
  fm.data.title === '제목' && fm.data.tags.join(',') === 'a,b' && fm.content === '본문',
  JSON.stringify({ data: fm.data, content: fm.content }));
report('front matter 없음', parseFrontMatter('본문만').content === '본문만', '');
const proto = parseFrontMatter('---\n__proto__: x\n---\n');
report('front matter __proto__ 오염 방지', ({}).x === undefined && Object.getPrototypeOf(proto.data) === null, '');

const total = results.children.length;
const summary = document.getElementById('summary');
summary.textContent = `${passed} / ${total} 통과`;
summary.className = `summary ${passed === total ? 'pass' : 'fail'}`;
document.title = `${passed}/${total} - 마크다운 변환기 테스트`;
