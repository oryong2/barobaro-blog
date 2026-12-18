// Dark mode toggle
// 다크 모드 전환
//
// Priority: 1) theme the user picked (localStorage)  2) OS setting (prefers-color-scheme)
// 우선순위: 1) 사용자가 직접 고른 테마(localStorage)  2) 운영체제 설정(prefers-color-scheme)

const STORAGE_KEY = 'theme';
const VALID_THEMES = ['light', 'dark'];
const media = window.matchMedia('(prefers-color-scheme: dark)');

// Read the saved theme, ignoring unexpected values
// 저장된 테마를 읽되, 허용되지 않은 값은 무시
function getSavedTheme() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return VALID_THEMES.includes(value) ? value : null;
  } catch (e) {
    return null; // storage may be blocked / 저장소가 차단되었을 수 있음
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch (e) {
    // Ignore: the theme still applies for this page view
    // 무시: 저장은 못 해도 현재 화면에는 적용됨
  }
}

function currentTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

// Sync the toggle buttons' accessible state with the current theme
// 토글 버튼의 접근성 속성을 현재 테마에 맞춤
function updateButtons() {
  const dark = currentTheme() === 'dark';
  document.querySelectorAll('.theme-toggle').forEach((button) => {
    button.setAttribute('aria-pressed', String(dark));
    button.setAttribute('aria-label', dark ? '라이트 모드 켜기' : '다크 모드 켜기');
    button.title = dark ? '라이트 모드로 전환' : '다크 모드로 전환';
  });
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  updateButtons();
}

// Wire up the toggle buttons and follow OS changes when no theme was picked
// 토글 버튼을 연결하고, 사용자가 고른 테마가 없으면 운영체제 설정 변경을 따라감
export function initTheme() {
  applyTheme(getSavedTheme() ?? (media.matches ? 'dark' : 'light'));

  document.querySelectorAll('.theme-toggle').forEach((button) => {
    button.addEventListener('click', () => {
      const next = currentTheme() === 'dark' ? 'light' : 'dark';
      saveTheme(next);
      applyTheme(next);
    });
  });

  media.addEventListener('change', (event) => {
    if (!getSavedTheme()) {
      applyTheme(event.matches ? 'dark' : 'light');
    }
  });
}
