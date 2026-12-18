// Parse YAML-like front matter at the top of a markdown file
// 마크다운 파일 맨 위의 YAML 형식 front matter 파싱
//
// Supports simple "key: value" pairs and inline arrays like "tags: [a, b]".
// 간단한 "키: 값" 형식과 "tags: [a, b]" 같은 한 줄 배열만 지원합니다.

const RE_FRONTMATTER = /^﻿?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

// Remove surrounding quotes from a value
// 값을 감싼 따옴표 제거
function unquote(value) {
  const v = value.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1);
  }
  return v;
}

// Convert a raw value string into a string or an array of strings
// 값 문자열을 문자열 또는 문자열 배열로 변환
function parseValue(raw) {
  const value = raw.trim();
  if (value.startsWith('[') && value.endsWith(']')) {
    return value
      .slice(1, -1)
      .split(',')
      .map(unquote)
      .filter((item) => item.length > 0);
  }
  return unquote(value);
}

// Split a markdown document into { data, content }
// 마크다운 문서를 { data(메타데이터), content(본문) }로 분리
export function parseFrontMatter(text) {
  const source = typeof text === 'string' ? text : '';
  const match = source.match(RE_FRONTMATTER);
  if (!match) {
    return { data: {}, content: source };
  }

  // Use a prototype-less object so keys like "__proto__" cannot pollute Object.prototype
  // 프로토타입 없는 객체를 써서 "__proto__" 같은 키로 인한 오염을 막음
  const data = Object.create(null);
  for (const line of match[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (kv) {
      data[kv[1]] = parseValue(kv[2]);
    }
  }

  return { data, content: source.slice(match[0].length) };
}
