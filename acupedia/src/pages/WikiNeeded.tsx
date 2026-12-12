import React, { useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAppDispatch } from 'store';
import settingSlice from 'slices/setting';
import { cls } from 'libs/utils';
import {
  loadWikiNeededCategories,
  WikiNeededItem,
} from 'libs/wikiNeeded';
import '../styles/wiki.css';

type ViewPlan = 'A' | 'B';

const B_PREVIEW_GROUP = '다';
const B_PREVIEW_LIMIT = 5;

const INITIALS = [
  '가',
  '나',
  '다',
  '라',
  '마',
  '바',
  '사',
  '아',
  '자',
  '차',
  '카',
  '타',
  '파',
  '하',
];

const CHOSEONG_TO_GROUP: Record<string, string> = {
  ㄱ: '가',
  ㄲ: '가',
  ㄴ: '나',
  ㄷ: '다',
  ㄸ: '다',
  ㄹ: '라',
  ㅁ: '마',
  ㅂ: '바',
  ㅃ: '바',
  ㅅ: '사',
  ㅆ: '사',
  ㅇ: '아',
  ㅈ: '자',
  ㅉ: '자',
  ㅊ: '차',
  ㅋ: '카',
  ㅌ: '타',
  ㅍ: '파',
  ㅎ: '하',
};

function hangulGroup(title: string) {
  const ch = title.trim()[0];
  if (!ch) return '기타';
  const code = ch.charCodeAt(0);
  if (code < 0xac00 || code > 0xd7a3) return '기타';
  const choseong = [
    'ㄱ',
    'ㄲ',
    'ㄴ',
    'ㄷ',
    'ㄸ',
    'ㄹ',
    'ㅁ',
    'ㅂ',
    'ㅃ',
    'ㅅ',
    'ㅆ',
    'ㅇ',
    'ㅈ',
    'ㅉ',
    'ㅊ',
    'ㅋ',
    'ㅌ',
    'ㅍ',
    'ㅎ',
  ][Math.floor((code - 0xac00) / 588)];
  return CHOSEONG_TO_GROUP[choseong] || '기타';
}

function WikiNeeded() {
  const navigation = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const [plan, setPlan] = useState<ViewPlan>('A');
  const [openGroups, setOpenGroups] = useState<string[]>([]);
  const [daExpanded, setDaExpanded] = useState(false);

  const groups = useMemo(() => {
    const items = loadWikiNeededCategories().flatMap((category) =>
      category.items.map((item) => ({
        ...item,
        categoryName: category.name,
      }))
    );
    const unique = new Map<string, (typeof items)[number]>();
    items.forEach((item) => {
      if (!unique.has(item.title)) unique.set(item.title, item);
    });

    const bucket: Record<string, (typeof items)[number][]> = {};
    Array.from(unique.values())
      .sort((a, b) => a.title.localeCompare(b.title, 'ko'))
      .forEach((item) => {
        const key = hangulGroup(item.title);
        if (!bucket[key]) bucket[key] = [];
        bucket[key].push(item);
      });

    return [...INITIALS, '기타']
      .filter((key) => (bucket[key] || []).length > 0)
      .map((key) => ({ key, items: bucket[key] }));
  }, []);

  const isOpen = (key: string) => plan === 'B' || openGroups.includes(key);

  const toggleGroup = (key: string) => {
    if (plan === 'B') return;
    setOpenGroups((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const onItemClick = (item: WikiNeededItem) => {
    const jwtToken = sessionStorage.getItem('jwtToken');
    const authority = sessionStorage.getItem('authority');

    if (!jwtToken) {
      dispatch(
        settingSlice.actions.setLastPageBeforeLogin({
          lastPageBeforeLogin: location.pathname + location.search,
        })
      );
      navigation('/login');
      return;
    }

    if (
      authority !== 'ADMIN' &&
      authority !== 'DOCTOR' &&
      authority !== 'STUDENT'
    ) {
      toast(
        '일반회원은 위키 작성 권한이 없습니다. 한의사/한의대생은 등업을 통해 편집권한을 얻으시기 바랍니다.'
      );
      return;
    }

    navigation(
      { pathname: '/wikiEdit', search: '?title=newWiki' },
      { state: item.title }
    );
  };

  return (
    <div className="subLeft__container">
      <Helmet>
        <title>작성이 필요한 문서 - 아큐피디아</title>
        <meta name="description" content="아큐피디아에서 작성이 필요한 위키 문서 목록을 확인할 수 있습니다."/>
        <link rel="canonical" href="https://www.acupedia.net/wikiNeeded"/>
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="아큐피디아" />
        <meta property="og:title" content="작성이 필요한 문서 - 아큐피디아"/>
        <meta property="og:description" content="아큐피디아에서 작성이 필요한 위키 문서 목록을 확인할 수 있습니다."/>
        <meta property="og:url" content="https://www.acupedia.net/wikiNeeded"/>
        <meta property="og:image" content="https://www.acupedia.net/icons/acupedia.png"/>
      </Helmet>

      <div className="subLeft__titleBox wikiNeeded__titleRow">
        <span className="subLeft__title">작성이 필요한 문서</span>
        <div className="wikiNeeded__plans" role="tablist" aria-label="목록 표시 방식">
          <button
            type="button"
            className={cls(
              'wikiNeeded__plan',
              plan === 'A' ? 'active' : ''
            )}
            onClick={() => {
              setPlan('A');
              setDaExpanded(false);
            }}
          >
            A안
          </button>
          <button
            type="button"
            className={cls(
              'wikiNeeded__plan',
              plan === 'B' ? 'active' : ''
            )}
            onClick={() => {
              setPlan('B');
              setDaExpanded(false);
            }}
          >
            B안
          </button>
        </div>
      </div>

      <div className="wikiNeeded">
        <p className="wikiNeeded__desc">
          {plan === 'A'
            ? 'A안: 가나다 상위항목이 접힌 상태로 표시됩니다. 상위항목을 누르면 하위 문서가 열립니다.'
            : 'B안: 가나다 상위항목이 모두 펼쳐진 상태로 표시됩니다. 다 항목은 하위 문서 5개만 먼저 보이고, 더 펼치기를 누르면 전체가 열립니다.'}{' '}
          문서명을 누르면 새 위키 작성을 시작할 수 있습니다.
        </p>

        {groups.length === 0 ? (
          <p className="wikiNeeded__empty">등록된 문서가 없습니다.</p>
        ) : (
          <div className="wikiNeeded__tree">
            {groups.map((group) => {
              const opened = isOpen(group.key);
              return (
                <section key={group.key} className="wikiNeeded__group">
                  <button
                    type="button"
                    className={cls(
                      'wikiNeeded__groupHead',
                      opened ? 'open' : ''
                    )}
                    onClick={() => toggleGroup(group.key)}
                    aria-expanded={opened}
                  >
                    <span className="wikiNeeded__caret">{opened ? '▾' : '▸'}</span>
                    <span>{group.key}</span>
                    <span className="wikiNeeded__groupCount">
                      {group.items.length}
                    </span>
                  </button>
                  {opened && (
                    <>
                      <ul className="wikiNeeded__groupList">
                        {(plan === 'B' &&
                        group.key === B_PREVIEW_GROUP &&
                        !daExpanded
                          ? group.items.slice(0, B_PREVIEW_LIMIT)
                          : group.items
                        ).map((item) => (
                          <li key={item.id} className="wikiNeeded__groupItem">
                            <button
                              type="button"
                              className="wikiNeeded__link"
                              onClick={() => onItemClick(item)}
                            >
                              {item.title}
                            </button>
                            <span className="wikiNeeded__itemCat">
                              {item.categoryName}
                            </span>
                          </li>
                        ))}
                      </ul>
                      {plan === 'B' &&
                        group.key === B_PREVIEW_GROUP &&
                        !daExpanded &&
                        group.items.length > B_PREVIEW_LIMIT && (
                          <div className="wikiNeeded__moreRow">
                            <span className="wikiNeeded__moreDots" aria-hidden="true">
                              ...
                            </span>
                            <button
                              type="button"
                              className="wikiNeeded__more"
                              onClick={() => setDaExpanded(true)}
                            >
                              더 펼치기
                            </button>
                          </div>
                        )}
                    </>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default WikiNeeded;
