/**
 * 위키 임시저장 데모 데이터.
 * 서버 연동 전 localStorage에 저장합니다.
 */

export type WikiDraftStorage = 'local' | 'server';

export interface WikiDraft {
  id: string;
  /** 편집 대상 식별자. 새 문서는 'newWiki', 기존 문서는 문서 제목 */
  documentKey: string;
  title: string;
  content: string;
  savedAt: string;
  storage: WikiDraftStorage;
}

const STORAGE_KEY = 'acupedia.wikiDrafts';

export function createWikiDraftId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

const DEMO_DRAFTS: WikiDraft[] = [
  {
    id: 'demo-newwiki-1',
    documentKey: 'newWiki',
    title: '합곡',
    content: `
      <h2>1. 개요</h2>
      <p>합곡(合谷)은 수양명대장경의 원혈로, 임상에서 가장 자주 쓰이는 경혈 중 하나입니다. (임시저장 데모)</p>
      <h2>2. 위치</h2>
      <p>손등에서 제1·제2 중수골 사이, 제2 중수골 요측 중점에 취혈합니다.</p>
    `,
    savedAt: '2026-03-18T14:22:00+09:00',
    storage: 'local',
  },
  {
    id: 'demo-hapgok-1',
    documentKey: '합곡',
    title: '합곡',
    content: `
      <h2>1. 개요</h2>
      <p>기존 「합곡」 문서 편집 중 임시저장한 내용입니다. 합곡 편집에 다시 들어올 때만 복원 안내가 뜹니다.</p>
    `,
    savedAt: '2026-03-17T09:10:00+09:00',
    storage: 'server',
  },
  {
    id: 'demo-joksamni-1',
    documentKey: '족삼리',
    title: '족삼리',
    content: `
      <h2>1. 개요</h2>
      <p>족삼리 편집 임시저장 데모입니다. 합곡 편집 화면에서는 이 항목의 복원 안내가 뜨지 않습니다.</p>
    `,
    savedAt: '2026-03-16T21:05:00+09:00',
    storage: 'local',
  },
];

function sortBySavedAt(drafts: WikiDraft[]) {
  return drafts
    .slice()
    .sort(
      (a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
    );
}

export function loadWikiDrafts(): WikiDraft[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return sortBySavedAt(parsed);
    }
  } catch {
    // ignore
  }
  saveWikiDrafts(DEMO_DRAFTS);
  return sortBySavedAt(DEMO_DRAFTS);
}

export function saveWikiDrafts(drafts: WikiDraft[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts));
}

export function getWikiDraftsForDocument(documentKey: string): WikiDraft[] {
  return loadWikiDrafts().filter((draft) => draft.documentKey === documentKey);
}

export function getLatestWikiDraft(documentKey: string): WikiDraft | null {
  return getWikiDraftsForDocument(documentKey)[0] || null;
}

export function upsertWikiDraft(input: {
  documentKey: string;
  title: string;
  content: string;
  storage?: WikiDraftStorage;
}): WikiDraft {
  const drafts = loadWikiDrafts();
  const existingIndex = drafts.findIndex(
    (draft) =>
      draft.documentKey === input.documentKey &&
      draft.storage === (input.storage || 'local')
  );

  const next: WikiDraft = {
    id:
      existingIndex >= 0
        ? drafts[existingIndex].id
        : createWikiDraftId(),
    documentKey: input.documentKey,
    title: input.title.trim() || '(제목 없음)',
    content: input.content,
    savedAt: new Date().toISOString(),
    storage: input.storage || 'local',
  };

  if (existingIndex >= 0) {
    drafts[existingIndex] = next;
  } else {
    drafts.unshift(next);
  }

  saveWikiDrafts(drafts);
  return next;
}

export function deleteWikiDraft(id: string) {
  saveWikiDrafts(loadWikiDrafts().filter((draft) => draft.id !== id));
}

export function formatWikiDraftSavedAt(iso: string) {
  try {
    return new Date(iso).toLocaleString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}
