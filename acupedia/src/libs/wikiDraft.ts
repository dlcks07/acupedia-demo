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

export const WIKI_DRAFT_RETENTION_DAYS = 30;

const STORAGE_KEY = 'acupedia.wikiDrafts';
const MYPAGE_SEED_KEY = 'acupedia.wikiDrafts.mypageSeeded';

const daysAgoIso = (days: number, hour = 14) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 22, 0, 0);
  if (date.getTime() > Date.now()) {
    date.setTime(Date.now() - 60 * 60 * 1000);
  }
  return date.toISOString();
};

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
    savedAt: daysAgoIso(0, 14),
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
    savedAt: daysAgoIso(1, 9),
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
    savedAt: daysAgoIso(2, 21),
    storage: 'local',
  },
];

/** 마이페이지 ‘작성중인 위키’ 데모용 새 문서 임시저장 */
const MYPAGE_DEMO_DRAFTS: WikiDraft[] = [
  {
    id: 'demo-mypage-hapgok',
    documentKey: 'newWiki',
    title: '합곡(合谷)',
    content: `
      <h2>1. 개요</h2>
      <p>합곡(合谷) 새 위키 작성 중 임시저장한 내용입니다. (마이페이지 데모)</p>
    `,
    savedAt: daysAgoIso(1),
    storage: 'server',
  },
  {
    id: 'demo-mypage-joksamni',
    documentKey: 'newWiki',
    title: '족삼리(足三里)',
    content: `
      <h2>1. 개요</h2>
      <p>족삼리(足三里) 새 위키 작성 중 임시저장한 내용입니다. (마이페이지 데모)</p>
    `,
    savedAt: daysAgoIso(6, 9),
    storage: 'server',
  },
  {
    id: 'demo-mypage-bojung',
    documentKey: 'newWiki',
    title: '보중익기탕(補中益氣湯)',
    content: `
      <h2>1. 개요</h2>
      <p>보중익기탕(補中益氣湯) 새 위키 작성 중 임시저장한 내용입니다. (마이페이지 데모)</p>
    `,
    savedAt: daysAgoIso(21, 18),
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

function pruneExpiredDrafts(drafts: WikiDraft[]): WikiDraft[] {
  const now = Date.now();
  const maxAge = WIKI_DRAFT_RETENTION_DAYS * 24 * 60 * 60 * 1000;
  return drafts
    .map((draft) => {
      if (new Date(draft.savedAt).getTime() > now) {
        return { ...draft, savedAt: new Date(now - 60 * 60 * 1000).toISOString() };
      }
      return draft;
    })
    .filter((draft) => now - new Date(draft.savedAt).getTime() <= maxAge);
}

export function loadWikiDrafts(): WikiDraft[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const pruned = pruneExpiredDrafts(parsed);
        if (pruned.length !== parsed.length) saveWikiDrafts(pruned);
        return sortBySavedAt(pruned);
      }
    }
  } catch {
    // ignore
  }
  saveWikiDrafts(DEMO_DRAFTS);
  return sortBySavedAt(DEMO_DRAFTS);
}

/** 새 위키 작성용 임시저장만 반환. 데모 항목이 없으면 한 번 채워 넣습니다. */
export function loadInProgressWikiDrafts(): WikiDraft[] {
  let drafts = loadWikiDrafts();
  const seeded = localStorage.getItem(MYPAGE_SEED_KEY);

  if (!seeded) {
    const ids = new Set(drafts.map((draft) => draft.id));
    const missing = MYPAGE_DEMO_DRAFTS.filter((draft) => !ids.has(draft.id));
    if (missing.length) {
      drafts = [...missing, ...drafts];
      saveWikiDrafts(drafts);
    }
    localStorage.setItem(MYPAGE_SEED_KEY, '1');
  }

  return sortBySavedAt(
    drafts.filter((draft) => draft.documentKey === 'newWiki')
  );
}

export function getWikiDraftById(id: string): WikiDraft | null {
  return loadWikiDrafts().find((draft) => draft.id === id) || null;
}

export function getDraftRemainingDays(savedAt: string): number {
  const elapsed = Math.max(
    0,
    Math.floor((Date.now() - new Date(savedAt).getTime()) / (24 * 60 * 60 * 1000))
  );
  return Math.min(
    WIKI_DRAFT_RETENTION_DAYS,
    Math.max(0, WIKI_DRAFT_RETENTION_DAYS - elapsed)
  );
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
