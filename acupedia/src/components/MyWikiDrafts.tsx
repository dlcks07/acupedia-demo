import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  deleteWikiDraft,
  formatWikiDraftSavedAt,
  getDraftRemainingDays,
  loadInProgressWikiDrafts,
  WikiDraft,
  WIKI_DRAFT_RETENTION_DAYS,
} from 'libs/wikiDraft';

interface Props {
  onBackClick: () => void;
}

function MyWikiDrafts({ onBackClick }: Props) {
  const navigation = useNavigate();
  const [drafts, setDrafts] = useState<WikiDraft[]>(() =>
    loadInProgressWikiDrafts()
  );

  const onContinue = (draft: WikiDraft) => {
    navigation(
      { pathname: '/wikiEdit', search: '?title=newWiki' },
      { state: { draftId: draft.id } }
    );
  };

  const onDelete = (draft: WikiDraft) => {
    if (!window.confirm(`"${draft.title}" 작성중인 위키를 삭제하시겠습니까?`)) {
      return;
    }
    deleteWikiDraft(draft.id);
    setDrafts(loadInProgressWikiDrafts());
  };

  return (
    <div className="myDraft">
      <p className="myDraft__notice">
        임시저장된 위키는 마지막 저장일로부터 {WIKI_DRAFT_RETENTION_DAYS}일간
        보관됩니다. 보관기간이 지나면 자동으로 삭제됩니다.
      </p>

      {drafts.length === 0 ? (
        <p className="myDraft__empty">작성중인 위키가 없습니다.</p>
      ) : (
        <ul className="myDraft__list">
          {drafts.map((draft) => {
            const remaining = getDraftRemainingDays(draft.savedAt);
            return (
              <li key={draft.id} className="myDraft__item">
                <div className="myDraft__main">
                  <p className="myDraft__title">{draft.title}</p>
                  <p className="myDraft__meta">
                    마지막 저장: {formatWikiDraftSavedAt(draft.savedAt)}
                    <span className="myDraft__dot">·</span>
                    남은 보관기간: {remaining}일
                    <span
                      className={`myDraft__badge ${
                        draft.storage === 'server' ? 'server' : 'local'
                      }`}
                    >
                      {draft.storage === 'server' ? '서버' : '로컬'}
                    </span>
                  </p>
                </div>
                <div className="myDraft__actions">
                  <button
                    type="button"
                    className="myDraft__btn primary"
                    onClick={() => onContinue(draft)}
                  >
                    이어쓰기
                  </button>
                  <button
                    type="button"
                    className="myDraft__btn"
                    onClick={() => onDelete(draft)}
                  >
                    삭제
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mypage__btn-row">
        <button type="button" className="btn grey" onClick={onBackClick}>
          뒤로
        </button>
      </div>
    </div>
  );
}

export default MyWikiDrafts;
