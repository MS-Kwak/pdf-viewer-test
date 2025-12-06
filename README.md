# PDF 뷰어 (Next.js + PDF.js)

KB손보 스타일 PDF 뷰어를 PDF.js 기반으로 재구현한 연습 프로젝트입니다.

## 기능

- ✅ PDF 렌더링 (Canvas 기반)
- ✅ 페이지 네비게이션 (이전/다음/첫/끝 페이지)
- ✅ 페이지 번호 직접 입력
- ✅ 확대/축소 (25% 단위)
- ✅ 썸네일 미리보기
- ✅ 목차 (TOC) 표시
- ✅ 텍스트 검색
- ✅ PDF 다운로드
- ✅ 키보드 단축키 (Ctrl+F: 검색, ←→: 페이지 이동)
- ✅ 반응형 디자인 (모바일 대응)

## 기술 스택

- **Next.js 14** (App Router)
- **React 18**
- **TypeScript**
- **react-pdf** (PDF.js 래퍼)
- **pdfjs-dist** (Mozilla PDF.js)

## 시작하기

```bash
# 패키지 설치
npm install

# 개발 서버 실행
npm run dev

# 빌드
npm run build
```

브라우저에서 http://localhost:3000 접속

## 파일 구조

```
PDF_sample_nextjs/
├── public/
│   └── sample.pdf          # 테스트용 PDF 파일
├── src/
│   ├── app/
│   │   ├── globals.css     # 전역 스타일
│   │   ├── layout.tsx      # 루트 레이아웃
│   │   └── page.tsx        # 메인 페이지
│   └── components/
│       └── PDFViewer.tsx   # PDF 뷰어 컴포넌트
├── package.json
├── tsconfig.json
└── next.config.js
```

## KB손보 원본 vs 이 구현

| 기능 | KB손보 (SVG 변환) | 이 프로젝트 (PDF.js) |
|------|------------------|---------------------|
| 렌더링 | 서버에서 SVG 사전 변환 | 클라이언트 Canvas 렌더링 |
| 검색 | JSON 인덱스 파일 | PDF 텍스트 레이어 직접 검색 |
| 용량 | SVG + JSON (더 큼) | PDF 원본만 필요 |
| 변환 과정 | 서버 전처리 필요 | 없음 |

## 추가 개선 아이디어

- [ ] 인쇄 기능
- [ ] 페이지 회전
- [ ] 전체 화면 모드
- [ ] 텍스트 선택 및 복사
- [ ] 하이라이트 표시
- [ ] 북마크 저장 (localStorage)
