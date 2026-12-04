# 원어민 카피 검수 패킷

10개 신규 로케일 + 카테고리 라벨의 원어민 검수용 묶음. 앱이 실제로 렌더하는 값을 그대로 담는다.

> 생성: `node scripts/export-locale-review.mjs`. 손으로 고치지 않는다 — 원본은
> `src/i18n/*.ts` · `src/ui/copy.ts`이고 이 문서는 그 렌더 결과다.

## 무엇을 누구에게

| 파일 | 대상 언어 | 검수자 |
|---|---|---|
| [`locales/zh-CN.md`](locales/zh-CN.md) | 简体中文 | ______ |
| [`locales/zh-TW.md`](locales/zh-TW.md) | 繁體中文 | ______ |
| [`locales/ja.md`](locales/ja.md) | 日本語 | ______ |
| [`locales/th.md`](locales/th.md) | ไทย | ______ |
| [`locales/mn.md`](locales/mn.md) | Монгол | ______ |
| [`locales/ru.md`](locales/ru.md) | Русский | ______ |
| [`locales/vi.md`](locales/vi.md) | Tiếng Việt | ______ |
| [`locales/id.md`](locales/id.md) | Bahasa Indonesia | ______ |
| [`locales/es.md`](locales/es.md) | Español | ______ |
| [`locales/fr.md`](locales/fr.md) | Français | ______ |
| [`category-labels.md`](category-labels.md) | 공통(L1 13개 × 12) | 언어별 검수자 |

## 절차

1. 검수자에게 해당 언어 파일 1개(+카테고리 라벨 표)를 준다.
2. 검수자는 각 행의 "판정" 칸에 `OK` / `수정: …` / `질문: …`을 적고 서명한다.
3. 수정 제안은 `src/i18n/<locale>.ts`에 반영하고 `node scripts/export-locale-review.mjs`를
   다시 돌려 패킷을 갱신한다.
4. Bible 비준은 별도다 — 이 패킷은 초안 검수 자료이고, 카피 정본은 Bible이다.

## 재생성

```bash
node scripts/export-locale-review.mjs
```

현재 대상: 상수 120키 · 문장 템플릿 35키 · 카테고리 라벨 13개 × 12로케일.
