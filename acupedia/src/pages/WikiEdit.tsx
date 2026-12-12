//import TUI from '../components/TUI';
import TinyMCEEditor from 'components/TinyMCEEditor';
import { useEffect, useRef, useState } from 'react';
import ReactDiffViewer from 'react-diff-viewer';
import { useLocation, useNavigate } from 'react-router-dom';
import { WikiRule } from 'components';
// import emailjs from '@emailjs/browser';
import MarkdownPreview from '@uiw/react-markdown-preview';
import { md } from 'components/md';
import { useQuery } from 'react-query';
import { wikiApi } from 'libs/api';
import { isMobile } from 'react-device-detect';
import { toast } from 'react-toastify';
import axiosInstance from 'components/AxiosInstance';
import { ClipLoader } from 'react-spinners';
import dayjs from 'dayjs';
import { useAppDispatch } from 'store';
import settingSlice from 'slices/setting';
import { Helmet } from 'react-helmet-async';
import WikiType, {
  wikiTemplates,
  WikiContentRequest,
} from 'components/WikiType';
import WikiDraftList from 'components/WikiDraftList';
import {
  getLatestWikiDraft,
  getWikiDraftById,
  getWikiDraftsForDocument,
  upsertWikiDraft,
  WikiDraft,
} from 'libs/wikiDraft';
import { checkWikiTitle } from 'libs/wikiTitleCheck';

function WikiEdit() {
  const dispatch = useAppDispatch();
  const navigation = useNavigate();
  const location = useLocation();
  const [newString, setNewString] = useState('');
  const title = decodeURI(
    location?.search?.split('?')[1].split('&')[0].split('=')[1],
  );
  const curSearch =
    location.search.split('?')[location.search.split('?').length - 1];
  const curLocation = location.pathname + location.search;
  const [curTitle, setCurTitle] = useState('');
  const authority = sessionStorage.getItem('authority');
  const [jwtToken, setJwtToken] = useState(sessionStorage.getItem('jwtToken'));
  const [isLoading, setIsLoading] = useState(false);
  const [contentRequest, setContentRequest] =
    useState<WikiContentRequest | null>(null);
  const [isDraftListOpen, setDraftListOpen] = useState(false);
  const [draftCount, setDraftCount] = useState(0);
  const [titleCheckKey, setTitleCheckKey] = useState(0);
  const getEditorTextRef = useRef<() => string>(() => '');
  const requestKey = useRef(0);
  const draftPromptedRef = useRef(false);
  const documentKey = title === 'newWiki' ? 'newWiki' : title;

  const refreshDraftCount = () => {
    setDraftCount(getWikiDraftsForDocument(documentKey).length);
  };
  const { data, isLoading: wikiLoading } = useQuery(
    ['wikiDetail', title],
    wikiApi.wikiDocument,
    {
      enabled: title !== 'newWiki',
      onSuccess: (data) => setCurTitle(data?.data?.title),
    },
  );
  const content = data?.data?.content?.replace(/\\n/g, '\n') || '';
  // console.log(location.state);

  const onReadClick = () => {
    navigation({
      pathname: '/wikiDetail',
      search: `?title=${title}`,
    });
  };
  const onHistoryClick = () => {
    navigation({
      pathname: '/wikiHistory',
      search: `?title=${title}&index=1`,
    });
  };

  // const templateParams = {
  //   title: `${curTitle}`,
  // };

  const onSubmitClick = async () => {
    // 새 위키 작성
    if (curTitle === 'newWiki') {
      if (isMobile) {
        alert('해당 제목으로 만들 수 없습니다.');
        return;
      } else {
        toast('해당 제목으로 만들 수 없습니다.');
        return;
      }
    }
    if (title === 'newWiki') {
      const titleCheck = checkWikiTitle(curTitle);
      if (titleCheck.exact) {
        setTitleCheckKey((key) => key + 1);
        toast('이미 동일한 제목의 위키가 있습니다. 동일 제목은 게시할 수 없습니다.');
        return;
      }
    }
    if (
      curTitle.length === 0 ||
      (newString.length === 0 && content.length === 0)
    ) {
      if (isMobile) {
        alert('제목 또는 내용을 입력해주세요.');
        return;
      } else {
        toast('제목 또는 내용을 입력해주세요.');
        return;
      }
    }
    const time = new Date();
    setIsLoading(true);
    const response = await axiosInstance
      .post(
        `/history/submit`,
        {
          content: newString.length === 0 ? content : newString,
          createdAt: time.toISOString(),
          title: curTitle,
          previousTitle: curTitle !== title ? title : null,
        },
        {
          headers: {
            Authorization: `Bearer ${jwtToken}`,
          },
        },
      )
      .finally(() => setIsLoading(false));
    console.log(response);
    if (response.status === 200) {
      if (isMobile) {
        alert('저장되었습니다. ');
      } else {
        toast('저장되었습니다. ');
      }
      if (title === 'newWiki') {
        navigation('/');
      } else {
        navigation({
          pathname: '/wikiDetail',
          search: `?title=${curTitle}`,
        });
      }
    }
  };

  const onCancelClick = () => {
    navigation(-1);
  };

  const handleApplyContent = (html: string, message: string) => {
    const current = getEditorTextRef.current().trim();
    if (current) {
      const ok = window.confirm(
        `${message}\n\n현재 편집 중인 내용은 삭제됩니다.`
      );
      if (!ok) return false;
    }
    requestKey.current += 1;
    setContentRequest({ key: requestKey.current, html });
    return true;
  };

  const restoreDraft = (draft: WikiDraft) => {
    setCurTitle(draft.title === '(제목 없음)' ? '' : draft.title);
    setTitleCheckKey((key) => key + 1);
    requestKey.current += 1;
    setContentRequest({ key: requestKey.current, html: draft.content });
    setDraftListOpen(false);
    refreshDraftCount();
    toast(`"${draft.title}" 임시저장을 불러왔습니다.`);
  };

  const onTempSaveClick = () => {
    const contentToSave =
      newString.length > 0 ? newString : content || '';
    if (!contentToSave.trim() && !curTitle.trim()) {
      toast('저장할 제목 또는 내용이 없습니다.');
      return;
    }
    const draft = upsertWikiDraft({
      documentKey,
      title: curTitle || (title === 'newWiki' ? '(제목 없음)' : title),
      content: contentToSave,
      storage: 'local',
    });
    refreshDraftCount();
    toast(`"${draft.title}"을(를) 임시저장했습니다. (데모 · 로컬)`);
  };

  const checkEnter = (e: any) => {
    if (e.key === 'Enter') {
      e.preventDefault();
    }
  };

  const refreshJwtToken = () => {
    setJwtToken(sessionStorage.getItem('jwtToken'));
  };

  useEffect(() => {
    if (title === 'newWiki' && typeof location.state === 'string') {
      setCurTitle(location.state);
      setTitleCheckKey((key) => key + 1);
    }
    const draftId =
      title === 'newWiki' &&
      location.state &&
      typeof location.state === 'object' &&
      'draftId' in (location.state as { draftId?: string })
        ? (location.state as { draftId?: string }).draftId
        : undefined;
    if (draftId) {
      const draft = getWikiDraftById(draftId);
      if (draft) {
        draftPromptedRef.current = true;
        setCurTitle(draft.title === '(제목 없음)' ? '' : draft.title);
        setTitleCheckKey((key) => key + 1);
        requestKey.current += 1;
        setContentRequest({ key: requestKey.current, html: draft.content });
        toast(`"${draft.title}" 임시저장을 불러왔습니다.`);
      }
    }
    window.addEventListener('storage', refreshJwtToken);

    return () => {
      window.removeEventListener('storage', refreshJwtToken);
    };
  }, []);

  useEffect(() => {
    refreshDraftCount();
  }, [documentKey]);

  useEffect(() => {
    if (!isDraftListOpen) refreshDraftCount();
  }, [isDraftListOpen]);

  useEffect(() => {
    if (!jwtToken) {
      dispatch(
        settingSlice.actions.setLastPageBeforeLogin({
          lastPageBeforeLogin: curLocation,
        }),
      );
      navigation('/login');
    }
  }, [jwtToken]);

  // 같은 문서에 재진입했을 때만 복원 안내 (다른 문서 임시저장은 무시)
  useEffect(() => {
    if (!jwtToken || draftPromptedRef.current) return;
    draftPromptedRef.current = true;

    const incomingTitle =
      title === 'newWiki' && typeof location.state === 'string'
        ? location.state.trim()
        : '';
    const latest = incomingTitle
      ? getWikiDraftsForDocument(documentKey).find(
          (draft) => draft.title === incomingTitle
        ) || null
      : getLatestWikiDraft(documentKey);
    if (!latest) return;

    const label =
      latest.title && latest.title !== '(제목 없음)'
        ? `"${latest.title}"`
        : '이 문서';
    const ok = window.confirm(
      `${label}의 임시저장된 내용이 있습니다.\n\n저장 시각: ${new Date(
        latest.savedAt
      ).toLocaleString('ko-KR')}\n저장 위치: ${
        latest.storage === 'server' ? '서버' : '로컬'
      }\n\n복원하시겠습니까?`
    );
    if (ok) restoreDraft(latest);
  }, [jwtToken, documentKey]);

  // useEffect(() => {
  //   if (data?.status === 'BAD_REQUEST') {
  //     navigation('/404');
  //   }
  // }, [data]);

  if (data?.status === 'BAD_REQUEST') {
    return null;
  }

  return wikiLoading ? null : (
    <div className="subLeft__container">
      <Helmet>
        <title>{`${
          title === 'newWiki'
            ? curTitle.trim() || '새 위키 작성'
            : title
        } - 아큐피디아 위키 편집`}</title>
        <meta
          name="description"
          content="아큐피디아 위키 문서 편집 페이지입니다."
        />
        <meta name="robots" content="noindex, nofollow" />
        <link
          rel="canonical"
          href={`https://www.acupedia.net/wikiEdit?title=${encodeURIComponent(
            title,
          )}`}
        />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="아큐피디아" />
        <meta
          property="og:title"
          content={`${
            title === 'newWiki'
              ? curTitle.trim() || '새 위키 작성'
              : title
          } - 아큐피디아 위키 편집`}
        />
        <meta
          property="og:description"
          content="아큐피디아 위키 문서 편집 페이지입니다."
        />
        <meta
          property="og:url"
          content={`https://www.acupedia.net/wikiEdit?title=${encodeURIComponent(
            title,
          )}`}
        />
        <meta
          property="og:image"
          content="https://www.acupedia.net/icons/acupedia.png"
        />
      </Helmet>
      {curSearch !== 'admin' ? (
        <div className="subLeft_pageTit">
          {title === 'newWiki' ? '새 위키문서 작성' : '편집하기'}
        </div>
      ) : null}

      {title === 'newWiki' ? (
        <WikiType
          title={curTitle}
          onTitleChange={setCurTitle}
          onApplyContent={handleApplyContent}
          onOpenDraftList={() => setDraftListOpen(true)}
          draftCount={draftCount}
          autoCheckKey={titleCheckKey}
        />
      ) : (
      <div className="subLeft__header">
        <div className="subLeft__titleBox wikiType__titleBox">
            <>
              {authority === 'ADMIN' ? (
                <textarea
                  maxLength={40}
                  className="subLeft__title"
                  placeholder="제목을 입력하세요."
                  value={curTitle}
                  onChange={(e) => setCurTitle(e.target.value)}
                  onKeyPress={checkEnter}
                  autoFocus
                />
              ) : (
                <span className="subLeft__title">{title}</span>
              )}
              <button
                type="button"
                className="wikiType__draftBtn"
                onClick={() => setDraftListOpen(true)}
                aria-label={
                  draftCount > 0
                    ? `임시저장목록, ${draftCount}개`
                    : '임시저장목록'
                }
              >
                임시저장목록
                {draftCount > 0 && (
                  <span className="wikiType__draftBadge">
                    {draftCount > 99 ? '99+' : draftCount}
                  </span>
                )}
              </button>
            </>
        </div>

        <div className="subLeft__tools">
            <div className="subLeft__toolbar">
              <span onClick={onReadClick} className="subLeft__btn">
                읽기
              </span>
              <span className="subLeft__btn current">편집</span>
              <span onClick={onHistoryClick} className="subLeft__btn">
                히스토리
              </span>
            </div>
            <div className="subLeft__editInfo">
              <p className="subLeft__editRow">
                <span className="subLeft__editLabel"> 최종 편집자</span>
                <span className="subLeft__editorName">
                  {data?.data?.nickname}
                </span>
                <span className="subLeft__editRole">
                  {data?.data?.authority === 'ADMIN'
                    ? '어드민'
                    : data?.data?.authority === 'DOCTOR'
                    ? '한의사'
                    : data?.data?.authority === 'STUDENT'
                    ? '한의대생'
                    : '일반회원'}
                </span>
              </p>
              <p className="subLeft__editRow">
                <span className="subLeft__editLabel">최종 편집일시</span>
                <span>
                  {data?.data?.lastModifiedAt
                    ? dayjs(data?.data?.lastModifiedAt).format(
                        'YYYY-MM-DD HH:mm:ss',
                      )
                    : ''}
                </span>
              </p>
            </div>
        </div>
      </div>
      )}
      {title !== 'newWiki' ? (
        <>
          <div className="diffHeader">
            <span>최신판</span>
            <span>당신의 편집</span>
          </div>

          <div className="diffContainer">
            <ReactDiffViewer
              showDiffOnly={false}
              oldValue={content}
              newValue={newString}
              splitView={true}
            />
          </div>
        </>
      ) : null}

      <div className="wikiEdit__link" style={{ display: 'none' }}>
        <button
          onClick={() =>
            window.open(
              'https://gist.github.com/ihoneymon/652be052a0727ad59601',
            )
          }
          className="wikiEdit__link-btn"
        >
          아큐피디아 편집기 사용설명서
        </button>
      </div>

      <div className="wickEditor-wrap">
        {/* { <TUI oldString={content} setNewString={setNewString} />} */}
        <TinyMCEEditor
          oldString={content}
          setNewString={setNewString}
          initialTemplate={
            title === 'newWiki' ? wikiTemplates.acupointTheory : undefined
          }
          contentRequest={contentRequest}
          onBindEditor={(getText) => {
            getEditorTextRef.current = getText;
          }}
        />
      </div>

      <div className="wikiEdit__btm-btns">
        <span onClick={onTempSaveClick} className="btn grey">
          임시저장
        </span>
        <span onClick={onSubmitClick} className="btn blue02">
          {isLoading ? <ClipLoader size={20} /> : '완료'}
        </span>
        <span onClick={onCancelClick} className="btn grey">
          취소
        </span>
      </div>

      <div className="subLeft__rules">
        <WikiRule />
      </div>

      <WikiDraftList
        isOpen={isDraftListOpen}
        documentKey={documentKey}
        onClose={() => setDraftListOpen(false)}
        onRestore={restoreDraft}
        onDraftsChange={refreshDraftCount}
      />
    </div>
  );
}

export default WikiEdit;
