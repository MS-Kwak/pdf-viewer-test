'use client';

import dynamic from 'next/dynamic';

const PDFViewer = dynamic(() => import('@/components/PDFViewer'), {
  ssr: false,
  loading: () => (
    <div className="loading-spinner">PDF 뷰어 로딩 중...</div>
  ),
});

export default function Home() {
  const tableOfContents = [
    { title: '표지', page: 1 },
    { title: 'I. 보험계약의 개요', page: 20 },
    { title: 'II. 소비자가 반드시 알아두어야 할 유의사항', page: 21 },
    { title: 'III. 보험용어 해설', page: 28 },
    { title: 'IV. 보험금 지급절차 안내', page: 33 },
    { title: 'V. 주요내용 요약표', page: 38 },
    { title: '보통약관', page: 43 },
    { title: '특별약관', page: 95 },
    { title: '별표', page: 280 },
  ];

  return (
    <main>
      <PDFViewer
        fileUrl="/sample.pdf"
        title="KB 다이렉트 플러스 운전자보험"
        toc={tableOfContents}
      />
    </main>
  );
}
