/**
 * 새 위키 제목 중복·유사 제목 확인.
 * 서버가 없는 데모에서는 기존 위키 제목 목록을 기준으로 비교합니다.
 */

export interface WikiTitleCheckResult {
  query: string;
  exact: string | null;
  similar: string[];
}

const EXISTING_WIKI_TITLES = [
  '합곡',
  '합곡(合谷)',
  '합곡혈의 임상적 활용',
  '합곡혈의 해부학적 구조',
  '족삼리',
  '족삼리(足三里)',
  '태충',
  '백회',
];

function normalizeTitle(value: string) {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

function compactTitle(value: string) {
  return normalizeTitle(value)
    .replace(/\([^)]*\)/g, '')
    .replace(/[()（）]/g, '')
    .replace(/\s+/g, '');
}

function isSimilarTitle(query: string, candidate: string) {
  const queryNorm = normalizeTitle(query);
  const candidateNorm = normalizeTitle(candidate);
  const queryCompact = compactTitle(query);
  const candidateCompact = compactTitle(candidate);

  if (!queryCompact || !candidateCompact) return false;

  return (
    candidateNorm.includes(queryNorm) ||
    queryNorm.includes(candidateNorm) ||
    candidateCompact.includes(queryCompact) ||
    queryCompact.includes(candidateCompact)
  );
}

export function checkWikiTitle(title: string): WikiTitleCheckResult {
  const query = title.trim();
  const queryNorm = normalizeTitle(query);
  const exact =
    EXISTING_WIKI_TITLES.find((item) => normalizeTitle(item) === queryNorm) ||
    null;

  const similar = EXISTING_WIKI_TITLES.filter(
    (item) => item !== exact && isSimilarTitle(query, item)
  );

  return { query, exact, similar };
}
