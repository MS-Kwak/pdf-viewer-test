'use client';

import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';

// PDF.js worker 설정
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.js`;

interface TOCItem {
  title: string;
  page: number;
}

interface PDFViewerProps {
  fileUrl: string;
  title?: string;
  toc?: TOCItem[];
}

export default function PDFViewer({
  fileUrl,
  title = 'PDF 문서',
  toc = [],
}: PDFViewerProps) {
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [scale, setScale] = useState<number>(1.0);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchText, setSearchText] = useState<string>('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [pageInputValue, setPageInputValue] = useState<string>('1');
  const [password, setPassword] = useState<string | undefined>(
    undefined
  );
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [showPasswordModal, setShowPasswordModal] =
    useState<boolean>(false);
  const [passwordError, setPasswordError] = useState<boolean>(false);
  const [tocOpen, setTocOpen] = useState<boolean>(false);
  const [topBarOpen, setTopBarOpen] = useState<boolean>(true);
  const [bottomBarOpen, setBottomBarOpen] = useState<boolean>(true);
  const [scrollMode, setScrollMode] = useState<'scroll' | 'flip'>(
    'scroll'
  );
  const [scrollGuideVisible, setScrollGuideVisible] =
    useState<boolean>(false);

  const pdfDocRef = useRef<any>(null);
  const dBookRef = useRef<HTMLDivElement>(null);
  const currentPageRef = useRef<number>(currentPage);

  // currentPage가 변경될 때마다 ref 업데이트
  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  // 렌더링할 페이지 범위 계산 (현재 페이지 ± 3 페이지만 렌더링)
  const getPageRange = useCallback(() => {
    const buffer = scrollMode === 'scroll' ? 3 : 0; // 스크롤 모드: 앞뒤 3페이지, 플립 모드: 현재만
    const start = Math.max(1, currentPage - buffer);
    const end = Math.min(numPages, currentPage + buffer);
    return { start, end };
  }, [currentPage, numPages, scrollMode]);

  // PDF 로드 완료
  const onDocumentLoadSuccess = (pdf: any) => {
    setNumPages(pdf.numPages);
    pdfDocRef.current = pdf;
    setShowPasswordModal(false);
    setPasswordError(false);
  };

  // PDF 로드 실패 처리
  const onDocumentLoadError = (error: any) => {
    if (error.name === 'PasswordException') {
      setShowPasswordModal(true);
      setPasswordError(password !== undefined && password !== '');
    }
  };

  // 비밀번호 제출
  const handlePasswordSubmit = () => {
    setPassword(passwordInput);
    setPasswordError(false);
  };

  // 페이지 이동
  const goToPage = useCallback(
    (page: number) => {
      if (page >= 1 && page <= numPages) {
        setCurrentPage(page);
        setPageInputValue(String(page));

        // 스크롤 모드에 따라 페이지로 스크롤
        setTimeout(() => {
          const pageElement = document.querySelector(
            `[data-page-number="${page}"]`
          ) as HTMLElement;

          if (pageElement && dBookRef.current) {
            if (scrollMode === 'scroll') {
              // 세로 스크롤: 페이지 상단으로 스크롤
              pageElement.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
              });
            } else {
              // 가로 스크롤: 페이지 중앙으로 스크롤
              const container = dBookRef.current;
              const pageLeft = pageElement.offsetLeft;
              const containerWidth = container.clientWidth;
              const pageWidth = pageElement.clientWidth;
              const scrollLeft =
                pageLeft - (containerWidth - pageWidth) / 2;

              container.scrollTo({
                left: scrollLeft,
                behavior: 'smooth',
              });
            }
          }
        }, 100);
      }
    },
    [numPages, scrollMode]
  );

  // 페이지 입력 처리
  const handlePageInput = (
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Enter') {
      const page = parseInt(pageInputValue);
      if (!isNaN(page)) {
        goToPage(page);
      }
    }
  };

  // 줌 조절
  const zoomIn = () => setScale((prev) => Math.min(prev + 0.25, 3));
  const zoomOut = () =>
    setScale((prev) => Math.max(prev - 0.25, 0.5));

  // 스크롤 모드 토글
  const toggleScrollMode = useCallback(() => {
    const newMode = scrollMode === 'scroll' ? 'flip' : 'scroll';
    setScrollMode(newMode);
    setScrollGuideVisible(true);

    // 3초 후 팝업 자동 숨김
    setTimeout(() => {
      setScrollGuideVisible(false);
    }, 3000);
  }, [scrollMode]);

  // PDF 다운로드
  const downloadPDF = () => {
    const link = document.createElement('a');
    link.href = fileUrl;
    link.download = 'document.pdf';
    link.click();
  };

  // 검색 기능
  const handleSearch = useCallback(async () => {
    if (!searchText.trim() || !pdfDocRef.current) {
      setSearchResults([]);
      return;
    }

    const results: any[] = [];
    const pdf = pdfDocRef.current;

    try {
      for (let i = 1; i <= numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const text = textContent.items
          .map((item: any) => item.str)
          .join(' ');

        if (text.toLowerCase().includes(searchText.toLowerCase())) {
          results.push({
            page: i,
            text: text.substring(0, 150) + '...',
          });
        }
      }
      setSearchResults(results);
    } catch (error) {
      console.error('검색 중 오류:', error);
      setSearchResults([]);
    }
  }, [searchText, numPages]);

  // PDF 로드 완료 시 첫 페이지로 이동
  useEffect(() => {
    if (numPages > 0) {
      setCurrentPage(1);
      setPageInputValue('1');

      // 스크롤 위치 초기화
      if (dBookRef.current) {
        dBookRef.current.scrollTop = 0;
        dBookRef.current.scrollLeft = 0;
      }
    }
  }, [numPages]);

  // 스크롤 모드 변경 시 처리
  useEffect(() => {
    if (numPages === 0 || !dBookRef.current) return;

    const savedPage = currentPageRef.current;

    // 스크롤 위치 초기화
    dBookRef.current.scrollTop = 0;
    dBookRef.current.scrollLeft = 0;

    // DOM 업데이트 대기 후 페이지 위치로 이동
    const timer = setTimeout(() => {
      if (dBookRef.current) {
        if (scrollMode === 'scroll' && savedPage > 1) {
          // 스크롤 모드: 해당 페이지로 스크롤
          const pageElement = document.querySelector(
            `[data-page-number="${savedPage}"]`
          ) as HTMLElement;

          if (pageElement) {
            pageElement.scrollIntoView({
              behavior: 'auto',
              block: 'start',
            });
          }
        }
        // flip 모드는 currentPage가 이미 유지되므로 별도 처리 불필요
      }
    }, 350); // 약간 더 긴 지연으로 DOM 업데이트 보장

    return () => clearTimeout(timer);
  }, [scrollMode, numPages]);

  // 검색어 변경 시 자동 검색
  useEffect(() => {
    if (searchOpen && searchText.trim()) {
      const timer = setTimeout(() => {
        handleSearch();
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setSearchResults([]);
    }
  }, [searchText, searchOpen]);

  // 스크롤 모드에서 현재 페이지 추적
  useEffect(() => {
    if (
      scrollMode !== 'scroll' ||
      numPages === 0 ||
      !dBookRef.current
    )
      return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio > 0.5) {
            const pageNum = parseInt(
              entry.target.getAttribute('data-page-number') || '1',
              10
            );
            if (pageNum >= 1 && pageNum <= numPages) {
              setCurrentPage(pageNum);
              setPageInputValue(String(pageNum));
            }
          }
        });
      },
      {
        root: dBookRef.current,
        threshold: 0.5,
        rootMargin: '-100px 0px -100px 0px',
      }
    );

    // 모든 페이지 요소 관찰 (약간의 지연을 두고)
    const timeout = setTimeout(() => {
      const pageElements = document.querySelectorAll('.pdf-page');
      pageElements.forEach((element) => observer.observe(element));
    }, 300);

    return () => {
      clearTimeout(timeout);
      observer.disconnect();
    };
  }, [scrollMode, numPages, currentPage]); // currentPage 의존성 추가

  // 키보드 단축키
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'f') {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === 'ArrowLeft') goToPage(currentPage - 1);
      if (e.key === 'ArrowRight') goToPage(currentPage + 1);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentPage, numPages, goToPage]);

  // Document options 메모이제이션
  const documentOptions = useMemo(
    () => (password ? { password } : {}),
    [password]
  );

  return (
    <div id="Wrap">
      {/* Password Modal */}
      {showPasswordModal && (
        <div className="password-modal-overlay">
          <div className="password-modal">
            <h2>비밀번호 입력</h2>
            <p>이 PDF 파일은 비밀번호로 보호되어 있습니다.</p>
            {passwordError && (
              <p className="error">
                비밀번호가 올바르지 않습니다. 다시 시도해주세요.
              </p>
            )}
            <input
              type="password"
              className="password-input"
              placeholder="비밀번호를 입력하세요"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              onKeyPress={(e) =>
                e.key === 'Enter' && handlePasswordSubmit()
              }
              autoFocus
            />
            <div className="password-buttons">
              <button
                className="password-btn"
                onClick={handlePasswordSubmit}
              >
                확인
              </button>
              <button
                className="password-btn"
                onClick={() => setShowPasswordModal(false)}
              >
                취소
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Header */}
      <div id="topWrap" className={searchOpen ? 'hidden' : ''}>
        <div className={`top_box ${topBarOpen ? '' : 'closed'}`}>
          <div className="container">
            <ul className="tb_menu">
              <li
                className="btn_menu"
                onClick={() => setTocOpen(!tocOpen)}
              >
                <i></i>
              </li>
              <li
                className="btn_search"
                onClick={() => setSearchOpen(!searchOpen)}
              >
                <i></i>
              </li>
              <li className="btn_pdf" onClick={downloadPDF}>
                <i></i>
              </li>
              <li
                className={`btn_scroll ${scrollMode}`}
                onClick={toggleScrollMode}
              >
                <i></i>
              </li>
              <li className="btn_zoomin" onClick={zoomIn}>
                <i></i>
              </li>
              <li className="btn_zoomout" onClick={zoomOut}>
                <i></i>
              </li>
            </ul>
          </div>
        </div>
        <div
          className={`top_btn ${topBarOpen ? '' : 'off'}`}
          onClick={() => setTopBarOpen(!topBarOpen)}
        ></div>
      </div>

      {/* Table of Contents */}
      {tocOpen && (
        <div
          className="toc-overlay"
          onClick={() => setTocOpen(false)}
        ></div>
      )}
      <div id="t_of_cnt" className={tocOpen ? 'active' : ''}>
        <div className="toc-header">
          <h2>목차</h2>
          <button
            className="toc-close"
            onClick={() => setTocOpen(false)}
          >
            ✕
          </button>
        </div>
        <div className="tocWrap">
          <ul>
            {toc.map((item, idx) => (
              <li
                key={idx}
                onClick={() => {
                  goToPage(item.page);
                  setTocOpen(false);
                }}
              >
                <span className="toc-title">{item.title}</span>
                <span className="toc-page">p.{item.page}</span>
              </li>
            ))}
            {toc.length === 0 && (
              <li className="toc-empty">목차가 없습니다</li>
            )}
          </ul>
        </div>
      </div>

      {/* Search Overlay */}
      {searchOpen && (
        <div className="search-overlay">
          <div className="search-top-bar">
            <input
              type="text"
              placeholder="검색어를 입력하세요"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              autoFocus
            />
            <div className="search-nav">
              {searchResults.length > 0 && (
                <>
                  <button
                    className="btn_nav_up"
                    onClick={() => {
                      const currentIdx = searchResults.findIndex(
                        (r) => r.page === currentPage
                      );
                      if (currentIdx > 0) {
                        goToPage(searchResults[currentIdx - 1].page);
                      } else if (searchResults.length > 0) {
                        goToPage(
                          searchResults[searchResults.length - 1].page
                        );
                      }
                    }}
                  >
                    ▲
                  </button>
                  <button
                    className="btn_nav_down"
                    onClick={() => {
                      const currentIdx = searchResults.findIndex(
                        (r) => r.page === currentPage
                      );
                      if (
                        currentIdx < searchResults.length - 1 &&
                        currentIdx !== -1
                      ) {
                        goToPage(searchResults[currentIdx + 1].page);
                      } else {
                        goToPage(searchResults[0].page);
                      }
                    }}
                  >
                    ▼
                  </button>
                </>
              )}
              <button
                className="btn_search_close"
                onClick={() => {
                  setSearchOpen(false);
                  setSearchText('');
                  setSearchResults([]);
                }}
              >
                ✕
              </button>
            </div>
          </div>
          {searchText.trim() && (
            <div
              className="search-results-panel"
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  setSearchOpen(false);
                  setSearchText('');
                  setSearchResults([]);
                }
              }}
            >
              <div className="result-count">
                {searchResults.length > 0
                  ? `${searchResults.length}개 결과`
                  : '결과 없음'}
              </div>
              {searchResults.length > 0 && (
                <div className="search-results-list">
                  {searchResults.map((result, idx) => (
                    <div
                      key={idx}
                      className={`search-result-item ${
                        result.page === currentPage ? 'active' : ''
                      }`}
                      onClick={() => {
                        goToPage(result.page);
                      }}
                    >
                      <div className="result-page">
                        페이지 {result.page}
                      </div>
                      <div className="result-text">{result.text}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Scroll Guide Popup */}
      {scrollGuideVisible && (
        <div className="scroll-guide-overlay">
          <div className="scroll-guide">
            {scrollMode === 'scroll' ? (
              <>
                <div className="scroll-icon vertical">↕</div>
                <div className="scroll-text">상하로 스크롤하세요</div>
              </>
            ) : (
              <>
                <div className="scroll-icon horizontal">↔</div>
                <div className="scroll-text">좌우로 넘기세요</div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Content Wrap */}
      <div id="contentWrap">
        <div id="dBook" className={scrollMode} ref={dBookRef}>
          <Document
            key={`${scrollMode}-${password || 'no-password'}`}
            file={fileUrl}
            onLoadSuccess={onDocumentLoadSuccess}
            onLoadError={onDocumentLoadError}
            options={documentOptions}
            loading={
              <div id="loadWrap" className="active">
                <div className="loading">
                  <div className="text">PDF 로딩 중...</div>
                </div>
              </div>
            }
            error={
              <div id="loadWrap" className="active">
                <div className="loading">
                  <div className="text">
                    PDF를 불러올 수 없습니다.
                  </div>
                </div>
              </div>
            }
          >
            {scrollMode === 'scroll' ? (
              // 스크롤 모드: 현재 페이지 주변만 렌더링
              (() => {
                const { start, end } = getPageRange();
                const pages = [];
                const avgPageHeight = 1100; // 평균 페이지 높이 (A4 기준)

                // 빈 공간 (위)
                if (start > 1) {
                  pages.push(
                    <div
                      key="spacer-top"
                      style={{
                        height: `${
                          (start - 1) * avgPageHeight * scale
                        }px`,
                        width: '100%',
                      }}
                    />
                  );
                }

                // 실제 렌더링할 페이지들
                for (let i = start; i <= end; i++) {
                  pages.push(
                    <div
                      key={`page_${i}`}
                      className="pdf-page"
                      data-page-number={i}
                    >
                      <Page
                        pageNumber={i}
                        scale={scale}
                        renderTextLayer={false}
                        renderAnnotationLayer={false}
                        loading={
                          <div
                            style={{
                              height: `${avgPageHeight * scale}px`,
                              width: '800px',
                              background: '#f0f0f0',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            로딩 중...
                          </div>
                        }
                      />
                    </div>
                  );
                }

                // 빈 공간 (아래)
                if (end < numPages) {
                  pages.push(
                    <div
                      key="spacer-bottom"
                      style={{
                        height: `${
                          (numPages - end) * avgPageHeight * scale
                        }px`,
                        width: '100%',
                      }}
                    />
                  );
                }

                return pages;
              })()
            ) : (
              // 플립 모드: 현재 페이지만 렌더링
              <div
                className="pdf-page"
                data-page-number={currentPage}
              >
                <Page
                  pageNumber={currentPage}
                  scale={scale}
                  renderTextLayer={false}
                  renderAnnotationLayer={false}
                />
              </div>
            )}
          </Document>
        </div>
        <div
          className={`btn_cnt ${scrollMode} prev`}
          onClick={() => goToPage(currentPage - 1)}
        ></div>
        <div
          className={`btn_cnt ${scrollMode} next`}
          onClick={() => goToPage(currentPage + 1)}
        ></div>
      </div>

      {/* Bottom Footer */}
      <div id="btmWrap">
        <div
          className={`btm_btn ${bottomBarOpen ? '' : 'off'}`}
          onClick={() => setBottomBarOpen(!bottomBarOpen)}
        ></div>
        <div className={`btm_box ${bottomBarOpen ? '' : 'closed'}`}>
          <div className="container">
            <ul className={`page_nav ${scrollMode}`}>
              <li className="first" onClick={() => goToPage(1)}></li>
              <li
                className="prev"
                onClick={() => goToPage(currentPage - 1)}
              ></li>
              <li className="page_num">
                <span id="page" className="color_p">
                  {currentPage}
                </span>{' '}
                / <span id="total">{numPages}</span>
              </li>
              <li
                className="next"
                onClick={() => goToPage(currentPage + 1)}
              ></li>
              <li
                className="last"
                onClick={() => goToPage(numPages)}
              ></li>
            </ul>
            <div className="page_search">
              <input
                type="text"
                className="sch_box"
                value={pageInputValue}
                onChange={(e) => setPageInputValue(e.target.value)}
                onKeyPress={handlePageInput}
              />
              <button
                type="button"
                className="btn_go"
                onClick={() => goToPage(parseInt(pageInputValue))}
              >
                GO
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
