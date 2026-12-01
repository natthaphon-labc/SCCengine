import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Presentation,
  Globe,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import {
  detectDocumentKind,
  formatFileSize,
  getTrainingFile,
  normalizeChapterAttachments,
  parseTrainingExternalUrl,
} from '../utils/trainingFileStore';

function getKindMeta(kind, lang) {
  const th = lang === 'th';
  switch (kind) {
    case 'pdf':
      return {
        label: 'PDF',
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
        Icon: FileText,
      };
    case 'word':
    case 'word-legacy':
      return {
        label: 'Word',
        badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
        Icon: FileText,
      };
    case 'excel':
      return {
        label: 'Excel / Sheet',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        Icon: FileSpreadsheet,
      };
    case 'powerpoint':
    case 'powerpoint-legacy':
      return {
        label: 'PowerPoint',
        badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
        Icon: Presentation,
      };
    case 'google-doc':
      return {
        label: 'Google Docs',
        badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
        Icon: Globe,
      };
    case 'google-sheet':
      return {
        label: 'Google Sheets',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        Icon: FileSpreadsheet,
      };
    case 'google-slide':
      return {
        label: 'Google Slides',
        badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
        Icon: Presentation,
      };
    case 'google-form':
      return {
        label: 'Google Forms',
        badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
        Icon: Globe,
      };
    case 'google-drive':
      return {
        label: 'Google Drive',
        badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
        Icon: Globe,
      };
    case 'image':
      return {
        label: th ? 'รูปภาพ' : 'Image',
        badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        Icon: ImageIcon,
      };
    case 'video':
      return {
        label: th ? 'วิดีโอ' : 'Video',
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
        Icon: Globe,
      };
    default:
      return {
        label: th ? 'เอกสาร' : 'Document',
        badgeClass: 'bg-gray-100 text-gray-700 border-gray-200',
        Icon: FileText,
      };
  }
}

export default function TrainingDocumentViewer({ chapter, lang }) {
  const attachments = useMemo(() => normalizeChapterAttachments(chapter), [chapter]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Loaded binary / parsed state for active attachment
  const [blobUrl, setBlobUrl] = useState('');
  const [rawRecord, setRawRecord] = useState(null);
  const [wordHtml, setWordHtml] = useState('');
  const [excelSheets, setExcelSheets] = useState([]);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [textContent, setTextContent] = useState('');
  const [pptxMode, setPptxMode] = useState('list');
  const [pptxSlideCount, setPptxSlideCount] = useState(0);

  const pptxContainerRef = useRef(null);
  const pptxPreviewerRef = useRef(null);

  const activeAtt = attachments[activeIndex] || null;

  const parsedExternal = useMemo(
    () => (activeAtt?.url ? parseTrainingExternalUrl(activeAtt.url) : null),
    [activeAtt]
  );

  const kind = useMemo(() => {
    if (!activeAtt) return 'unknown';
    return detectDocumentKind({
      fileName: activeAtt.name,
      mimeType: activeAtt.mimeType,
      url: activeAtt.url,
    });
  }, [activeAtt]);

  // Load & parse document content whenever active attachment changes
  useEffect(() => {
    let cancelled = false;
    let createdObjectUrl = '';

    const cleanupPptx = () => {
      if (pptxPreviewerRef.current) {
        try {
          pptxPreviewerRef.current.destroy();
        } catch {
          // ignore destroy errors
        }
        pptxPreviewerRef.current = null;
      }
      if (pptxContainerRef.current) {
        pptxContainerRef.current.innerHTML = '';
      }
    };

    const loadAttachment = async () => {
      cleanupPptx();
      setErrorMsg('');
      setWordHtml('');
      setExcelSheets([]);
      setActiveSheetIdx(0);
      setTextContent('');
      setRawRecord(null);
      setBlobUrl('');
      setPptxSlideCount(0);

      if (!activeAtt) return;

      // Placeholder (e.g., seeded sample chapter without actual uploaded file)
      if (!activeAtt.fileStorageId && !activeAtt.url) {
        return;
      }

      // External URL / Google Workspace / Embed link
      if (!activeAtt.fileStorageId && activeAtt.url) {
        return;
      }

      setLoading(true);
      try {
        const record = await getTrainingFile(activeAtt.fileStorageId);
        if (cancelled) return;

        if (!record || !record.data) {
          setErrorMsg(
            lang === 'th'
              ? 'ไม่พบข้อมูลไฟล์ในเบราว์เซอร์เครื่องนี้ (อาจถูกล้างแคชหรืออัปโหลดจากเครื่องอื่นในโหมด Frontend-only)'
              : 'File data was not found in this browser storage (it may have been uploaded on another device in Frontend-only mode).'
          );
          setLoading(false);
          return;
        }

        setRawRecord(record);

        const effectiveMime =
          record.type ||
          activeAtt.mimeType ||
          (kind === 'pdf' ? 'application/pdf' : 'application/octet-stream');
        const fileBlob = new Blob([record.data], { type: effectiveMime });
        createdObjectUrl = URL.createObjectURL(fileBlob);
        setBlobUrl(createdObjectUrl);

        if (kind === 'word') {
          const mammothModule = await import('mammoth');
          const mammoth = mammothModule.default || mammothModule;
          const result = await mammoth.convertToHtml({
            arrayBuffer: record.data.slice(0),
          });
          if (!cancelled) {
            setWordHtml(result.value || '');
          }
        } else if (kind === 'excel') {
          const XLSX = await import('xlsx');
          const workbook = XLSX.read(new Uint8Array(record.data), { type: 'array' });
          const parsedSheets = workbook.SheetNames.map((sheetName) => {
            const ws = workbook.Sheets[sheetName];
            const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
            return { name: sheetName, rows };
          });
          if (!cancelled) {
            setExcelSheets(parsedSheets);
            setActiveSheetIdx(0);
          }
        } else if (kind === 'text') {
          const decoded = new TextDecoder('utf-8').decode(record.data);
          if (!cancelled) {
            setTextContent(decoded);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            (lang === 'th' ? 'ไม่สามารถเปิดอ่านไฟล์ได้: ' : 'Failed to open document: ') +
              (err?.message || 'Unknown error')
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadAttachment();

    return () => {
      cancelled = true;
      cleanupPptx();
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [activeAtt, kind, lang]);

  // Render PowerPoint slides whenever rawRecord / pptxMode / expanded changes
  useEffect(() => {
    if (kind !== 'powerpoint' || !rawRecord?.data || !pptxContainerRef.current) return;

    let cancelled = false;
    const container = pptxContainerRef.current;

    const renderPptx = async () => {
      if (pptxPreviewerRef.current) {
        try {
          pptxPreviewerRef.current.destroy();
        } catch {
          // ignore
        }
        pptxPreviewerRef.current = null;
      }
      container.innerHTML = '';

      try {
        const { init } = await import('pptx-preview');
        if (cancelled || !container) return;

        const containerWidth = container.clientWidth || (isExpanded ? 900 : 720);
        const width = Math.max(320, Math.min(containerWidth - 16, isExpanded ? 960 : 760));
        const height = isExpanded ? 540 : 420;

        const previewer = init(container, {
          width,
          height,
          mode: pptxMode,
        });
        pptxPreviewerRef.current = previewer;
        const pptxDoc = await previewer.preview(rawRecord.data.slice(0));
        if (!cancelled) {
          setPptxSlideCount(pptxDoc?.slides?.length || previewer.slideCount || 0);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            (lang === 'th' ? 'ไม่สามารถแสดงสไลด์ PowerPoint ได้: ' : 'Failed to render PowerPoint: ') +
              (err?.message || 'Unknown error')
          );
        }
      }
    };

    renderPptx();

    return () => {
      cancelled = true;
      if (pptxPreviewerRef.current) {
        try {
          pptxPreviewerRef.current.destroy();
        } catch {
          // ignore
        }
        pptxPreviewerRef.current = null;
      }
      container.innerHTML = '';
    };
  }, [kind, rawRecord, pptxMode, isExpanded, lang]);

  if (attachments.length === 0) return null;

  const meta = getKindMeta(kind, lang);
  const KindIcon = meta.Icon;

  const handleDownloadFile = () => {
    if (blobUrl) {
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = activeAtt?.name || 'document';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else if (parsedExternal?.openUrl) {
      window.open(parsedExternal.openUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const renderViewerBody = () => {
    if (!activeAtt) return null;

    if (!activeAtt.fileStorageId && !activeAtt.url) {
      return (
        <div className="p-6 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 flex items-start gap-3">
          <FileText className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold">
              {lang === 'th' ? 'เอกสารตัวอย่าง: ' : 'Sample Attachment: '}
              {activeAtt.name}
            </div>
            <p className="text-amber-800/80">
              {lang === 'th'
                ? 'รายการนี้เป็นชื่อไฟล์ตัวอย่างเริ่มต้น ผู้ดูแลสามารถกดแก้ไขบทเรียนเพื่ออัปโหลดไฟล์จริง (PDF, Word, Excel, PowerPoint) หรือแนบลิงก์ Google Docs / Sheets / Slides ได้ทันที'
                : 'This is a sample placeholder. Edit this chapter to upload a real file (PDF, Word, Excel, PowerPoint) or attach a Google Docs / Sheets / Slides link.'}
            </p>
          </div>
        </div>
      );
    }

    if (loading) {
      return (
        <div className="h-72 flex flex-col items-center justify-center gap-2 text-xs text-gray-500 bg-gray-50">
          <Loader2 className="w-6 h-6 animate-spin text-[#4B89F3]" />
          <span>{lang === 'th' ? 'กำลังโหลดและแปลงเอกสาร...' : 'Loading document preview...'}</span>
        </div>
      );
    }

    if (errorMsg) {
      return (
        <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2.5 m-4">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold">{lang === 'th' ? 'เกิดข้อผิดพลาด' : 'Preview Unavailable'}</div>
            <p>{errorMsg}</p>
          </div>
        </div>
      );
    }

    // External Links & Google Workspace Embeds
    if (
      kind === 'google-doc' ||
      kind === 'google-sheet' ||
      kind === 'google-slide' ||
      kind === 'google-form' ||
      kind === 'google-drive' ||
      kind === 'video' ||
      kind === 'link' ||
      (!activeAtt.fileStorageId && activeAtt.url)
    ) {
      const embedSrc = parsedExternal?.embedUrl || activeAtt.url;
      return (
        <div className="flex flex-col">
          <iframe
            src={embedSrc}
            title={activeAtt.name || 'Training Document'}
            allow="autoplay; fullscreen"
            allowFullScreen
            className={`w-full border-0 bg-white ${isExpanded ? 'h-[74vh]' : 'h-[460px]'}`}
          />
          {parsedExternal?.isGoogle && (
            <div className="px-4 py-2 bg-amber-50 border-t border-amber-200 text-[11px] text-amber-800 flex flex-wrap items-center justify-between gap-2">
              <span>
                {lang === 'th'
                  ? '💡 หากไฟล์ Google ไม่แสดงผล กรุณาตรวจสอบว่าเจ้าของไฟล์ตั้งสิทธิ์แชร์เป็น "ทุกคนที่มีลิงก์สามารถดูได้"'
                  : '💡 If blank, ensure the Google file sharing is set to "Anyone with the link can view".'}
              </span>
              <a
                href={parsedExternal.openUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-amber-900 underline inline-flex items-center gap-1"
              >
                <span>{lang === 'th' ? 'เปิดในแท็บใหม่' : 'Open in New Tab'}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}
        </div>
      );
    }

    // Local PDF
    if (kind === 'pdf' && blobUrl) {
      return (
        <iframe
          src={blobUrl}
          title={activeAtt.name}
          className={`w-full border-0 bg-gray-100 ${isExpanded ? 'h-[76vh]' : 'h-[480px]'}`}
        />
      );
    }

    // Local Image
    if (kind === 'image' && blobUrl) {
      return (
        <div className="p-4 bg-gray-900/5 flex items-center justify-center">
          <img
            src={blobUrl}
            alt={activeAtt.name}
            className={`max-w-full object-contain rounded-lg shadow-xs ${
              isExpanded ? 'max-h-[75vh]' : 'max-h-[460px]'
            }`}
          />
        </div>
      );
    }

    // Word (.docx)
    if (kind === 'word') {
      return (
        <div
          className={`overflow-y-auto bg-gray-100 p-4 sm:p-6 ${
            isExpanded ? 'max-h-[76vh]' : 'max-h-[480px]'
          }`}
        >
          <div
            className="bg-white max-w-3xl mx-auto p-6 sm:p-8 rounded-xl border border-gray-200 shadow-2xs text-sm text-gray-800 leading-relaxed [&_h1]:text-xl [&_h1]:font-bold [&_h1]:text-gray-900 [&_h1]:mt-4 [&_h1]:mb-2 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-gray-900 [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:mt-3 [&_h3]:mb-1.5 [&_p]:my-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:my-2 [&_table]:w-full [&_table]:border-collapse [&_table]:my-3 [&_th]:border [&_th]:border-gray-300 [&_th]:bg-gray-50 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_td]:border [&_td]:border-gray-300 [&_td]:px-3 [&_td]:py-2 [&_img]:max-w-full [&_img]:rounded-lg [&_img]:my-3"
            dangerouslySetInnerHTML={{
              __html:
                wordHtml ||
                `<p class="text-gray-400 italic">${
                  lang === 'th' ? 'ไม่พบข้อความในเอกสาร Word นี้' : 'No readable content found in this Word document.'
                }</p>`,
            }}
          />
        </div>
      );
    }

    // Excel / CSV
    if (kind === 'excel') {
      const currentSheet = excelSheets[activeSheetIdx] || { name: '', rows: [] };
      const maxCols = currentSheet.rows.reduce((max, row) => Math.max(max, row.length), 0);
      const colHeaders = Array.from({ length: maxCols }, (_, idx) => {
        let n = idx;
        let label = '';
        while (n >= 0) {
          label = String.fromCharCode((n % 26) + 65) + label;
          n = Math.floor(n / 26) - 1;
        }
        return label;
      });

      return (
        <div className="flex flex-col bg-white">
          {excelSheets.length > 0 && (
            <div className="px-3 py-2 bg-gray-50 border-b border-gray-200 flex items-center gap-1.5 overflow-x-auto">
              <span className="text-[11px] font-semibold text-gray-500 mr-1 shrink-0">
                {lang === 'th' ? 'ชีต:' : 'Sheets:'}
              </span>
              {excelSheets.map((sh, idx) => (
                <button
                  key={sh.name}
                  type="button"
                  onClick={() => setActiveSheetIdx(idx)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold shrink-0 cursor-pointer transition ${
                    idx === activeSheetIdx
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  {sh.name}
                </button>
              ))}
              <span className="ml-auto text-[11px] text-gray-400 shrink-0 pl-2">
                {currentSheet.rows.length} {lang === 'th' ? 'แถว' : 'rows'}
              </span>
            </div>
          )}

          <div
            className={`overflow-auto ${isExpanded ? 'max-h-[70vh]' : 'max-h-[420px]'}`}
          >
            {currentSheet.rows.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-400">
                {lang === 'th' ? 'ไม่มีข้อมูลในชีตนี้' : 'This sheet is empty.'}
              </div>
            ) : (
              <table className="w-full border-collapse text-xs text-left">
                <thead className="sticky top-0 z-10 bg-gray-100 text-gray-600 font-semibold">
                  <tr>
                    <th className="border border-gray-200 px-2.5 py-1.5 text-center w-10 bg-gray-100">
                      #
                    </th>
                    {colHeaders.map((col) => (
                      <th
                        key={col}
                        className="border border-gray-200 px-3 py-1.5 min-w-[100px] bg-gray-100"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {currentSheet.rows.slice(0, 500).map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className={rIdx === 0 ? 'bg-emerald-50/40 font-semibold' : 'hover:bg-blue-50/30'}
                    >
                      <td className="border border-gray-200 px-2 py-1.5 text-center text-[11px] text-gray-400 bg-gray-50/80 font-mono">
                        {rIdx + 1}
                      </td>
                      {colHeaders.map((_, cIdx) => (
                        <td
                          key={cIdx}
                          className="border border-gray-200 px-3 py-1.5 text-gray-800 whitespace-pre-wrap break-words max-w-xs"
                        >
                          {row[cIdx] !== undefined && row[cIdx] !== null ? String(row[cIdx]) : ''}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {currentSheet.rows.length > 500 && (
              <div className="px-4 py-2 text-[11px] text-amber-700 bg-amber-50 border-t border-amber-200">
                {lang === 'th'
                  ? `แสดงตัวอย่าง 500 แถวแรกจากทั้งหมด ${currentSheet.rows.length} แถว (กดดาวน์โหลดเพื่อดูทั้งหมด)`
                  : `Showing first 500 of ${currentSheet.rows.length} rows. Download file to view all rows.`}
              </div>
            )}
          </div>
        </div>
      );
    }

    // PowerPoint (.pptx)
    if (kind === 'powerpoint') {
      return (
        <div className="flex flex-col bg-gray-900">
          <div className="px-3 py-2 bg-gray-800 border-b border-gray-700 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-200">
            <span className="text-[11px] text-gray-300">
              {pptxSlideCount > 0
                ? `${lang === 'th' ? 'ทั้งหมด' : 'Total'} ${pptxSlideCount} ${
                    lang === 'th' ? 'สไลด์' : 'slides'
                  }`
                : lang === 'th'
                ? 'กำลังแสดงสไลด์ PowerPoint'
                : 'PowerPoint Presentation'}
            </span>
            <div className="inline-flex rounded-lg bg-gray-700 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setPptxMode('list')}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition ${
                  pptxMode === 'list' ? 'bg-orange-500 text-white font-semibold' : 'text-gray-300'
                }`}
              >
                {lang === 'th' ? 'เลื่อนดูทั้งหมด' : 'Scroll All'}
              </button>
              <button
                type="button"
                onClick={() => setPptxMode('slide')}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition ${
                  pptxMode === 'slide' ? 'bg-orange-500 text-white font-semibold' : 'text-gray-300'
                }`}
              >
                {lang === 'th' ? 'ทีละสไลด์' : 'Slide Mode'}
              </button>
            </div>
          </div>
          <div
            ref={pptxContainerRef}
            className="w-full overflow-auto bg-gray-950 p-2 flex justify-center"
          />
        </div>
      );
    }

    // Plain Text / Markdown
    if (kind === 'text') {
      return (
        <pre
          className={`p-5 bg-gray-50 text-xs text-gray-800 font-mono whitespace-pre-wrap overflow-auto ${
            isExpanded ? 'max-h-[75vh]' : 'max-h-[460px]'
          }`}
        >
          {textContent}
        </pre>
      );
    }

    // Legacy .doc / .ppt or unsupported local binary
    return (
      <div className="p-6 bg-amber-50/70 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold">
              {kind === 'word-legacy' || kind === 'powerpoint-legacy'
                ? lang === 'th'
                  ? 'ไฟล์รูปแบบเก่า (.doc / .ppt) ไม่รองรับการพรีวิวในเบราว์เซอร์โดยตรง'
                  : 'Legacy binary format (.doc / .ppt) cannot be previewed directly in browser'
                : lang === 'th'
                ? 'ไฟล์ประเภทนี้ไม่รองรับการแสดงตัวอย่างในเบราว์เซอร์'
                : 'Inline preview is not supported for this file type'}
            </div>
            <p className="text-amber-800/80">
              {lang === 'th'
                ? 'แนะนำให้บันทึกเป็น .docx, .xlsx, .pptx, .pdf หรือวางลิงก์ Google Docs/Sheets/Slides — หรือกดดาวน์โหลดไฟล์ไปเปิดในเครื่องได้ครับ'
                : 'Convert to .docx, .xlsx, .pptx, .pdf or use a Google Docs/Sheets/Slides link, or download the file below.'}
            </p>
          </div>
        </div>
        {(blobUrl || activeAtt.url) && (
          <button
            type="button"
            onClick={handleDownloadFile}
            className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{lang === 'th' ? 'ดาวน์โหลดไฟล์' : 'Download'}</span>
          </button>
        )}
      </div>
    );
  };

  const viewerContent = (
    <div
      className={
        isExpanded
          ? 'fixed inset-4 z-[60] bg-white rounded-2xl border border-gray-300 shadow-2xl flex flex-col overflow-hidden'
          : 'rounded-xl border border-gray-200 bg-white overflow-hidden shadow-2xs'
      }
    >
      {/* Attachment Tabs (if multiple attachments exist) */}
      {attachments.length > 1 && (
        <div className="px-3 py-2 bg-gray-100 border-b border-gray-200 flex items-center gap-1.5 overflow-x-auto">
          {attachments.map((att, idx) => {
            const attKind = detectDocumentKind({
              fileName: att.name,
              mimeType: att.mimeType,
              url: att.url,
            });
            const attMeta = getKindMeta(attKind, lang);
            const AttIcon = attMeta.Icon;
            const active = idx === activeIndex;
            return (
              <button
                key={att.id || idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer border transition ${
                  active
                    ? 'bg-white text-gray-900 border-gray-300 shadow-2xs'
                    : 'bg-transparent text-gray-600 border-transparent hover:bg-white/60'
                }`}
              >
                <AttIcon className="w-3.5 h-3.5 text-[#4B89F3]" />
                <span className="max-w-[180px] truncate">{att.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Document Viewer Header Bar */}
      <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border shrink-0 ${meta.badgeClass}`}
          >
            <KindIcon className="w-3 h-3" />
            <span>{meta.label}</span>
          </span>
          <span className="text-xs font-semibold text-gray-900 truncate">
            {activeAtt?.name}
          </span>
          {activeAtt?.size > 0 && (
            <span className="text-[11px] text-gray-400 shrink-0">
              ({formatFileSize(activeAtt.size)})
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {(blobUrl || parsedExternal?.openUrl) && (
            <button
              type="button"
              onClick={handleDownloadFile}
              className="px-2.5 py-1 rounded-lg bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              {parsedExternal?.openUrl && !blobUrl ? (
                <>
                  <ExternalLink className="w-3 h-3" />
                  <span>{lang === 'th' ? 'เปิดแท็บใหม่' : 'Open'}</span>
                </>
              ) : (
                <>
                  <Download className="w-3 h-3" />
                  <span>{lang === 'th' ? 'ดาวน์โหลด' : 'Download'}</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="px-2.5 py-1 rounded-lg bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            title={isExpanded ? 'Exit Full View' : 'Expand View'}
          >
            {isExpanded ? (
              <>
                <Minimize2 className="w-3 h-3" />
                <span>{lang === 'th' ? 'ย่อลง' : 'Minimize'}</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3 h-3" />
                <span>{lang === 'th' ? 'ขยายเต็มจอ' : 'Expand'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Document Body */}
      <div className={isExpanded ? 'flex-1 overflow-auto' : ''}>{renderViewerBody()}</div>
    </div>
  );

  if (isExpanded) {
    return (
      <>
        <div
          className="fixed inset-0 z-[55] bg-black/60 backdrop-blur-[1px]"
          onClick={() => setIsExpanded(false)}
        />
        {viewerContent}
      </>
    );
  }

  return viewerContent;
}
