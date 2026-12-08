// AZIT : Star&Moon — 그림(JPEG) 여러 장을 A4 PDF 파일 하나로 묶는다 (결과지 PDF 저장에 쓴다)
// 쪽마다 JPEG 한 장을 위 여백부터 가로 폭에 맞춰 놓는다. 따로 라이브러리 없이 PDF 구조를 직접 적는다.

const A4 = { w: 595.28, h: 841.89 }; // pt
export const PDF_MARGIN = 30; // pt (약 10.6mm)
export const PDF_BOX = { w: A4.w - PDF_MARGIN * 2, h: A4.h - PDF_MARGIN * 2 };

const enc = new TextEncoder();

// PDF 문자열(제목)은 UTF-16BE 16진수로 적는다
function pdfText(s) {
  let hex = 'FEFF';
  for (const ch of String(s)) {
    const cp = ch.codePointAt(0);
    if (cp > 0xffff) {
      const v = cp - 0x10000;
      hex += (0xd800 + (v >> 10)).toString(16).padStart(4, '0') + (0xdc00 + (v & 0x3ff)).toString(16).padStart(4, '0');
    } else hex += cp.toString(16).padStart(4, '0');
  }
  return `<${hex.toUpperCase()}>`;
}

const n2 = (x) => (Math.round(x * 100) / 100).toString();

// pages: [{ jpeg: Uint8Array, w: 그림 가로 px, h: 그림 세로 px }]
// 그림의 가로가 PDF_BOX.w에 맞춰지고, 세로는 같은 비율로 줄어든다 (PDF_BOX.h를 넘지 않게 잘라서 넘겨야 한다)
export function buildPdf(pages, { title = '' } = {}) {
  const parts = [];
  const offsets = [];
  let size = 0;
  const push = (chunk) => {
    const b = typeof chunk === 'string' ? enc.encode(chunk) : chunk;
    parts.push(b);
    size += b.length;
  };
  // 객체 번호: 1 카탈로그, 2 쪽 목록, 3 정보, 그 뒤로 쪽마다 [쪽, 내용, 그림]
  const pageId = (i) => 4 + i * 3;
  const obj = (id, body) => {
    offsets[id] = size;
    push(`${id} 0 obj\n`);
    if (Array.isArray(body)) body.forEach(push); else push(body);
    push('\nendobj\n');
  };

  push('%PDF-1.4\n');
  push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a])); // 바이너리 표시
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${pageId(i)} 0 R`).join(' ')}] >>`);
  obj(3, `<< /Title ${pdfText(title)} /Producer ${pdfText('AZIT : Star&Moon')} >>`);
  pages.forEach((p, i) => {
    const id = pageId(i);
    const drawW = PDF_BOX.w;
    const drawH = Math.min(PDF_BOX.h, (p.h / p.w) * drawW);
    const x = PDF_MARGIN;
    const y = A4.h - PDF_MARGIN - drawH;
    const content = `q ${n2(drawW)} 0 0 ${n2(drawH)} ${n2(x)} ${n2(y)} cm /Im0 Do Q`;
    obj(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.w} ${A4.h}] /Resources << /XObject << /Im0 ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R >>`);
    obj(id + 1, `<< /Length ${enc.encode(content).length} >>\nstream\n${content}\nendstream`);
    obj(id + 2, [`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`, p.jpeg, '\nendstream']);
  });
  const total = 4 + pages.length * 3;
  const xref = size;
  let table = `xref\n0 ${total}\n0000000000 65535 f \n`;
  for (let id = 1; id < total; id++) table += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  push(table);
  push(`trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
