# CLAUDE.md

이 파일은 이 저장소에서 작업할 때 Claude Code가 따라야 할 지침입니다.

## 프로젝트 개요

마크다운(`.md`) 파일을 읽어서 **블로그 웹사이트**로 보여주는 정적 사이트입니다.

- **프레임워크 없이** 순수 HTML, CSS, JavaScript(ES Modules)로만 구현합니다.
- 디자인은 **깔끔하고 읽기 좋게** 만듭니다.
- **다크 모드**를 지원합니다.
- **모바일 우선 반응형**으로 만듭니다.

## 기술 제약 (반드시 지킬 것)

- React, Vue, Svelte 같은 프레임워크와 Tailwind, Bootstrap 같은 CSS 프레임워크를 쓰지 않습니다.
- 빌드 도구(Webpack, Vite 등)와 `npm` 의존성을 쓰지 않습니다. 브라우저에서 바로 실행되어야 합니다.
- 마크다운 파서는 `js/markdown.js`에 **직접 구현**합니다. 외부 라이브러리를 꼭 써야 하면 먼저 사용자에게 물어봅니다.
- 최신 브라우저(Chrome, Edge, Safari, Firefox 최신 2개 버전)를 기준으로 합니다.

## 디렉터리 구조

```text
/
├── index.html          # 글 목록 페이지 / Post list page
├── post.html           # 글 상세 페이지 (?slug=파일명) / Post detail page
├── css/
│   ├── reset.css       # 기본 스타일 초기화
│   ├── variables.css   # 색상·폰트·간격 CSS 변수 (라이트/다크 테마)
│   └── style.css       # 레이아웃과 컴포넌트 스타일
├── js/
│   ├── app.js          # 진입점: 라우팅, 페이지 렌더링
│   ├── markdown.js     # 마크다운 → HTML 변환기
│   ├── frontmatter.js  # front matter 파싱
│   └── theme.js        # 다크 모드 전환
└── posts/
    ├── index.json      # 글 목록 매니페스트
    └── *.md            # 블로그 글
```

## 글 작성 규칙

### 파일 위치와 이름

- 글은 `posts/` 폴더에 `YYYY-MM-DD-slug.md` 형식으로 저장합니다.
- 브라우저는 폴더 안의 파일 목록을 읽을 수 없으므로, 새 글을 추가하면 **`posts/index.json`에도 반드시 등록**합니다.

```json
[
  { "slug": "2026-12-18-hello-world", "title": "첫 글", "date": "2026-12-18", "tags": ["일상"] }
]
```

### Front matter

각 `.md` 파일 맨 위에 YAML 형식의 front matter를 넣습니다.

```markdown
---
title: 첫 번째 글
date: 2026-12-18
tags: [일상, 블로그]
description: 목록에 보여줄 한 줄 요약
---

본문 내용...
```

### 지원할 마크다운 문법

- 제목(`#`~`######`), 문단, 줄바꿈
- **굵게**, *기울임*, ~~취소선~~, `인라인 코드`
- 링크, 이미지
- 순서 있는/없는 목록 (중첩 포함)
- 인용문(`>`), 수평선(`---`)
- 코드 블록(```` ``` ````) – 언어 이름을 `class="language-xxx"`로 붙임
- 표(GFM 테이블)

## 디자인 가이드

### 읽기 편한 레이아웃

- 본문 최대 너비는 `68ch` 정도로 제한합니다.
- 본문 글자 크기는 `1.0625rem`~`1.125rem`, 줄 간격은 `1.7` 안팎으로 합니다.
- 한글 폰트는 시스템 폰트 스택을 기본으로 합니다.
  `font-family: -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Pretendard", "Malgun Gothic", sans-serif;`
- 한글 줄바꿈은 `word-break: keep-all;`로 단어 단위로 끊습니다.
- 코드 블록은 가로 스크롤(`overflow-x: auto`)로 처리하고, 고정폭 폰트를 씁니다.

### 다크 모드

- 모든 색상은 `css/variables.css`의 **CSS 변수**로만 정의합니다. 다른 CSS 파일에 색상 값을 직접 쓰지 않습니다.
- 우선순위: ① 사용자가 직접 고른 테마(`localStorage`) → ② 운영체제 설정(`prefers-color-scheme`)
- `<html data-theme="dark">` 속성으로 테마를 바꿉니다.
- 페이지가 처음 뜰 때 화면이 번쩍이지 않도록, 테마를 정하는 작은 스크립트를 `<head>`에 인라인으로 넣습니다.
- 라이트·다크 모두 본문 글자와 배경의 명암비를 **WCAG AA(4.5:1) 이상**으로 맞춥니다.

### 반응형 (모바일 우선)

- 기본 스타일은 모바일 기준으로 쓰고, 큰 화면은 `@media (min-width: ...)`로 추가합니다.
- 기준점: `640px`(태블릿), `1024px`(데스크톱)
- 터치 영역(버튼, 링크)은 최소 `44px × 44px`로 만듭니다.
- `<meta name="viewport" content="width=device-width, initial-scale=1">`를 모든 HTML에 넣습니다.
- 이미지는 `max-width: 100%; height: auto;`로 화면을 넘지 않게 합니다.

### 접근성

- 시맨틱 태그(`header`, `nav`, `main`, `article`, `footer`)를 씁니다.
- 다크 모드 버튼에는 `aria-label`과 `aria-pressed`를 붙입니다.
- 키보드로 모든 기능을 쓸 수 있게 하고, `:focus-visible` 스타일을 지우지 않습니다.
- 사용자가 `prefers-reduced-motion`을 켰으면 전환 애니메이션을 끕니다.

## 코드 작성 규칙

- 주석은 **영어와 한글을 함께** 씁니다.

```javascript
// Convert markdown text to HTML string
// 마크다운 텍스트를 HTML 문자열로 변환
export function parseMarkdown(text) { ... }
```

- JavaScript는 ES Modules(`<script type="module">`)를 쓰고, `const`/`let`만 씁니다(`var` 금지).
- 함수는 한 가지 일만 하도록 작게 나눕니다.
- 들여쓰기 2칸, 문자열은 작은따옴표, 세미콜론을 붙입니다.
- CSS 클래스 이름은 소문자 하이픈 방식(`post-list`, `theme-toggle`)으로 씁니다.

## 보안 규칙

- **XSS 방지**: 마크다운 본문의 HTML 특수문자(`< > & " '`)는 반드시 이스케이프한 뒤 변환합니다. 원본 HTML을 그대로 통과시키지 않습니다.
- 링크·이미지 주소는 `http:`, `https:`, `mailto:`, 상대 경로만 허용합니다. `javascript:`나 `data:` 주소는 막습니다.
- 외부 링크에는 `rel="noopener noreferrer"`를 붙입니다.
- URL 파라미터(`slug`)는 정규식 `^[a-z0-9-]+$`로 검증하고, `posts/index.json`에 있는 값만 받습니다. 경로 조작(`../`)을 막기 위해서입니다.
- 사용자 입력이나 글 내용을 DOM에 넣을 때 `innerHTML`은 이스케이프된 파서 결과에만 쓰고, 그 밖에는 `textContent`를 씁니다.

## 실행 방법

`fetch()`는 `file://` 주소에서 동작하지 않으므로 **로컬 서버**로 실행합니다.

```powershell
npx serve .
```

- 루트의 `serve.json`은 `serve`의 주소 정리(`post.html` → `/post`) 기능을 끕니다. 이 기능이 켜져 있으면 `?slug=` 값이 사라져 글 상세 페이지가 열리지 않으므로 **지우지 않습니다**.
- Claude Code 데스크톱 앱에서는 `.claude/launch.json`의 `blog` 설정으로 같은 서버를 띄웁니다.

또는 Python이 있다면:

```powershell
python -m http.server 8000
```

그다음 브라우저에서 `http://localhost:8000`(serve는 `http://localhost:3000`)을 엽니다.

## 테스트

- 마크다운 변환기는 `tests/markdown.test.html`을 브라우저로 열어 확인하는 간단한 테스트 페이지를 둡니다(입력 → 기대 HTML 비교).
- 새 문법을 지원하거나 버그를 고치면 테스트 케이스를 함께 추가합니다.
- 변경 후에는 다음을 확인합니다.
  - 라이트/다크 모드 전환
  - 모바일(375px) / 데스크톱(1280px) 화면
  - XSS 테스트 글(`<script>`, `javascript:` 링크)이 실행되지 않는지

## 작업 방식

- 큰 변경은 먼저 계획을 설명하고 진행합니다.
- 요청받지 않은 커밋·푸시는 하지 않습니다.
- 새 파일이나 폴더를 만들 때는 위 디렉터리 구조를 따릅니다.
