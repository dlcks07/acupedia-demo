import React, { useEffect, useState } from 'react';
import {
  deleteWikiDraft,
  formatWikiDraftSavedAt,
  loadWikiDrafts,
  WikiDraft,
} from 'libs/wikiDraft';

interface WikiDraftListProps {
  isOpen: boolean;
  documentKey?: string;
  onClose: () => void;
  onRestore: (draft: WikiDraft) => void;
  onDraftsChange?: () => void;
}

function WikiDraftList({
  isOpen,
  documentKey,
  onClose,
  onRestore,
  onDraftsChange,
}: WikiDraftListProps) {
  const [drafts, setDrafts] = useState<WikiDraft[]>([]);
  const [filter, setFilter] = useState<'all' | 'current'>('all');

  useEffect(() => {
    if (!isOpen) return;
    setDrafts(loadWikiDrafts());
    setFilter(documentKey ? 'current' : 'all');
  }, [isOpen, documentKey]);

  if (!isOpen) return null;

  const visible =
    filter === 'current' && documentKey
      ? drafts.filter((draft) => draft.documentKey === documentKey)
      : drafts;

  const handleDelete = (draft: WikiDraft) => {
    if (!window.confirm(`"${draft.title}" 임시저장을 삭제하시겠습니까?`)) {
      return;
    }
    deleteWikiDraft(draft.id);
    setDrafts(loadWikiDrafts());
    onDraftsChange?.();
  };

  return (
    <div className="wikiDraft__overlay" onClick={onClose}>
      <div
        className="wikiDraft__modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="임시저장 목록"
      >
        <div className="wikiDraft__header">
          <div>
            <strong>임시저장 목록</strong>
            <p className="wikiDraft__subtitle">
              로컬/서버에 남아 있는 임시저장을 불러오거나 삭제할 수 있습니다.
              (데모)
            </p>
          </div>
          <button
            type="button"
            className="wikiDraft__close"
            onClick={onClose}
            aria-label="닫기"
          >
            ×
          </button>
        </div>

        <div className="wikiDraft__filters">
          <button
            type="button"
            className={`wikiDraft__filter${filter === 'all' ? ' active' : ''}`}
            onClick={() => setFilter('all')}
          >
            전체 ({drafts.length})
          </button>
          {documentKey && (
            <button
              type="button"
              className={`wikiDraft__filter${
                filter === 'current' ? ' active' : ''
              }`}
              onClick={() => setFilter('current')}
            >
              현재 문서 (
              {
                drafts.filter((draft) => draft.documentKey === documentKey)
                  .length
              }
              )
            </button>
          )}
        </div>

        <ul className="wikiDraft__list">
          {visible.length === 0 && (
            <li className="wikiDraft__empty">임시저장 항목이 없습니다.</li>
          )}
          {visible.map((draft) => (
            <li key={draft.id} className="wikiDraft__item">
              <div className="wikiDraft__itemMain">
                <div className="wikiDraft__itemTitleRow">
                  <span className="wikiDraft__itemTitle">{draft.title}</span>
                  <span
                    className={`wikiDraft__badge ${
                      draft.storage === 'server' ? 'server' : 'local'
                    }`}
                  >
                    {draft.storage === 'server' ? '서버' : '로컬'}
                  </span>
                </div>
                <p className="wikiDraft__itemMeta">
                  대상: {draft.documentKey === 'newWiki' ? '새 문서 작성' : draft.documentKey}
                  {' · '}
                  {formatWikiDraftSavedAt(draft.savedAt)}
                </p>
              </div>
              <div className="wikiDraft__itemActions">
                <button
                  type="button"
                  className="wikiDraft__btn primary"
                  onClick={() => onRestore(draft)}
                >
                  불러오기
                </button>
                <button
                  type="button"
                  className="wikiDraft__btn"
                  onClick={() => handleDelete(draft)}
                >
                  삭제
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default WikiDraftList;
