---
title: 오늘 배운 것
date: 2026-12-18
tags: [회고, HTML, CSS, JavaScript]
description: Claude Code로 블로그를 만들면서 배운 HTML, CSS, JavaScript의 역할을 정리했습니다.
---

오늘은 Claude Code와 함께 프레임워크 없이 이 블로그를 만들었습니다. 만들면서 웹 페이지를 이루는 세 가지 기술이 각각 어떤 일을 하는지 확실히 알게 되어 정리해 둡니다.

한 줄로 줄이면 이렇습니다.

> **HTML은 뼈대, CSS는 옷, JavaScript는 움직임**입니다.

## HTML – 페이지의 뼈대

HTML은 화면에 **무엇이 있는지**를 정합니다. 제목, 본문, 링크, 버튼 같은 내용과 구조를 담당합니다.

- 이 블로그에는 `index.html`(글 목록)과 `post.html`(글 상세) 두 페이지가 있습니다.
- `header`, `main`, `article`, `footer` 같은 **시맨틱 태그**를 쓰면 화면 읽기 프로그램이나 검색 엔진도 페이지 구조를 이해할 수 있습니다.
- `<meta name="viewport">` 한 줄이 있어야 휴대폰에서 화면이 제대로 맞춰집니다.

```html
<!-- Page skeleton -->
<!-- 페이지 뼈대 -->
<header>사이트 이름과 다크 모드 버튼</header>
<main>글 목록이나 본문</main>
<footer>저작권 표시</footer>
```

## CSS – 페이지의 옷

CSS는 화면이 **어떻게 보이는지**를 정합니다. 색, 글꼴, 간격, 배치를 담당합니다.

- **CSS 변수**에 색을 모아 두면 다크 모드를 쉽게 만들 수 있습니다. `data-theme="dark"`일 때 변수 값만 바꾸면 사이트 전체 색이 바뀝니다.
- **모바일 우선**으로 작은 화면 스타일을 먼저 쓰고, 큰 화면은 `@media (min-width: ...)`로 덧붙였습니다.
- 본문 너비를 `68ch`로 제한하고 줄 간격을 넉넉하게 주면 글이 훨씬 읽기 편해집니다.
- 한글은 `word-break: keep-all`을 주어야 단어 중간에서 줄이 끊기지 않습니다.

```css
/* Colors change by theme */
/* 테마에 따라 색만 바뀜 */
:root { --color-bg: #ffffff; --color-text: #1f2328; }
:root[data-theme="dark"] { --color-bg: #0f1115; --color-text: #e6e8eb; }
body { background: var(--color-bg); color: var(--color-text); }
```

## JavaScript – 페이지의 움직임

JavaScript는 페이지가 **어떻게 동작하는지**를 정합니다. 데이터를 불러오고, 화면을 바꾸고, 클릭에 반응합니다.

- `fetch()`로 `posts/index.json`과 마크다운 파일을 불러옵니다.
- 직접 만든 변환기가 마크다운을 HTML로 바꿔 화면에 넣습니다.
- 다크 모드 버튼을 누르면 테마를 바꾸고, `localStorage`에 저장해 다음에 와도 기억합니다.

```javascript
// Toggle the theme and remember it
// 테마를 바꾸고 기억해 두기
const next = currentTheme() === 'dark' ? 'light' : 'dark';
document.documentElement.dataset.theme = next;
localStorage.setItem('theme', next);
```

## 세 기술의 역할 비교

| 기술 | 역할 | 이 블로그에서 한 일 |
|:-----|:-----|:-----|
| HTML | 구조와 내용 | 페이지 뼈대, 시맨틱 태그 |
| CSS | 모양과 배치 | 다크 모드, 반응형, 읽기 편한 글꼴 |
| JavaScript | 동작과 데이터 | 글 불러오기, 마크다운 변환, 테마 전환 |

## 덤으로 배운 것

1. **보안도 처음부터 챙겨야 합니다.** 글 내용의 `<`, `>` 같은 문자를 이스케이프하지 않으면 남이 심은 스크립트가 실행될 수 있습니다.
2. **브라우저는 로컬 파일을 바로 읽지 못합니다.** `fetch()`를 쓰려면 `npx serve .` 같은 로컬 서버가 필요합니다.
3. **도구의 기본 설정도 확인해야 합니다.** `serve`가 주소를 정리하면서 `?slug=` 값을 지우는 바람에 글이 안 열렸고, `serve.json`으로 해결했습니다.

세 기술을 각자 맡은 일에 맞게 나눠 쓰니 코드가 훨씬 정리되고, 고칠 곳도 금방 찾을 수 있었습니다. 다음에는 글 검색 기능을 만들어 보고 싶습니다.
