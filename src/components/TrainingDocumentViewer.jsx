import React, { useEffect, useMemo, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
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
  Lock,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Video,
  Play,
  CheckCircle2,
  X,
} from 'lucide-react';
let pdfJsPromise = null;

function loadPdfJs() {
  if (!pdfJsPromise) {
    pdfJsPromise = import('pdfjs-dist').then((module) => {
      module.GlobalWorkerOptions.workerSrc = new URL(
        'pdfjs-dist/build/pdf.worker.min.mjs',
        import.meta.url
      ).toString();
      return module;
    });
  }
  return pdfJsPromise;
}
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
        Icon: Video,
      };
    default:
      return {
        label: th ? 'เอกสาร' : 'Document',
        badgeClass: 'bg-gray-100 text-gray-700 border-gray-200',
        Icon: FileText,
      };
  }
}

function PdfDocumentViewer({ src, name, lang, isExpanded, onToggleExpanded }) {
  const canvasRef = useRef(null);
  const viewportRef = useRef(null);
  const [pdf, setPdf] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [zoom, setZoom] = useState('fit');
  const [rotation, setRotation] = useState(0);
  const [rendering, setRendering] = useState(true);
  const [pdfError, setPdfError] = useState('');

  useEffect(() => {
    let cancelled = false;
    let loadingTask = null;
    setRendering(true);
    setPdfError('');
    setPageNumber(1);
    setPageCount(0);
    setPdf(null);

    const loadPdf = async () => {
      try {
        const pdfjsLib = await loadPdfJs();
        if (cancelled) return;
        loadingTask = pdfjsLib.getDocument({ url: src });
        const loadedPdf = await loadingTask.promise;
        if (cancelled) {
          loadingTask.destroy().catch(() => {});
          return;
        }
        setPdf(loadedPdf);
        setPageCount(loadedPdf.numPages);
      } catch (error) {
        if (!cancelled) {
          setPdfError(error?.message || 'Unable to load PDF');
          setRendering(false);
        }
      }
    };

    loadPdf();
    return () => {
      cancelled = true;
      loadingTask?.destroy().catch((error) => {
        console.error('Failed to clean up PDF document:', error);
      });
    };
  }, [src]);

  useEffect(() => {
    if (!pdf || !canvasRef.current || !viewportRef.current) return undefined;
    let cancelled = false;
    let renderTask = null;

    const renderPage = async () => {
      setRendering(true);
      try {
        const page = await pdf.getPage(pageNumber);
        const baseViewport = page.getViewport({ scale: 1, rotation });
        const availableWidth = Math.max(viewportRef.current.clientWidth - 32, 280);
        const scale = zoom === 'fit' ? availableWidth / baseViewport.width : zoom / 100;
        const viewport = page.getViewport({ scale, rotation });
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d', { alpha: false });
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(viewport.width * pixelRatio);
        canvas.height = Math.floor(viewport.height * pixelRatio);
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        renderTask = page.render({ canvasContext: context, viewport });
        await renderTask.promise;
      } catch (error) {
        if (!cancelled && error?.name !== 'RenderingCancelledException') {
          setPdfError(error?.message || 'Unable to render PDF page');
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    };

    renderPage();
    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdf, pageNumber, zoom, rotation, isExpanded]);

  const setPage = (nextPage) => setPageNumber(Math.min(Math.max(nextPage, 1), pageCount));
  const zoomIn = () => setZoom((current) => (current === 'fit' ? 125 : Math.min(current + 25, 300)));
  const zoomOut = () => setZoom((current) => (current === 'fit' ? 75 : Math.max(current - 25, 50)));

  useEffect(() => {
    if (!isExpanded) return undefined;
    const onKeyDown = (event) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName) || event.target?.isContentEditable) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        setPageNumber((current) => Math.max(1, Math.min(pageCount, current + (event.key === 'ArrowRight' ? 1 : -1))));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isExpanded, pageCount]);

  return (
    <div className="flex flex-col bg-[#f3f4f6]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 bg-white px-3 py-2 text-xs">
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setPage(pageNumber - 1)} disabled={pageNumber <= 1} className="rounded-md p-1.5 text-gray-600 hover:bg-gray-100 disabled:opacity-30" title={lang === 'th' ? 'หน้าก่อนหน้า' : 'Previous page'}>
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-16 text-center font-semibold text-gray-700">
            {pageCount ? `${pageNumber} / ${pageCount}` : '—'}
          </span>
          <button type="button" onClick={() => setPage(pageNumber + 1)} disabled={pageNumber >= pageCount} className="rounded-md p-1.5 text-gray-600 hover:bg-gray-100 disabled:opacity-30" title={lang === 'th' ? 'หน้าถัดไป' : 'Next page'}>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={zoomOut} className="rounded-md p-1.5 text-gray-600 hover:bg-gray-100" title={lang === 'th' ? 'ย่อ' : 'Zoom out'}><ZoomOut className="h-4 w-4" /></button>
          <span className="min-w-12 text-center font-semibold text-gray-600">{zoom === 'fit' ? (lang === 'th' ? 'พอดี' : 'Fit') : `${zoom}%`}</span>
          <button type="button" onClick={zoomIn} className="rounded-md p-1.5 text-gray-600 hover:bg-gray-100" title={lang === 'th' ? 'ขยาย' : 'Zoom in'}><ZoomIn className="h-4 w-4" /></button>
          <button type="button" onClick={() => setZoom('fit')} className="rounded-md border border-gray-200 px-2 py-1 font-semibold text-gray-600 hover:bg-gray-50">{lang === 'th' ? 'พอดีความกว้าง' : 'Fit width'}</button>
          <button
            type="button"
            onClick={onToggleExpanded}
            className="inline-flex items-center gap-1 rounded-md border border-gray-200 px-2 py-1 font-semibold text-gray-600 hover:bg-gray-50"
            title={isExpanded ? (lang === 'th' ? 'ย่อเอกสาร' : 'Exit full screen') : (lang === 'th' ? 'ดูเอกสารเต็มจอ' : 'View full screen')}
          >
            {isExpanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span>{isExpanded ? (lang === 'th' ? 'ย่อ' : 'Exit') : (lang === 'th' ? 'เต็มจอ' : 'Full screen')}</span>
          </button>
          <button type="button" onClick={() => setRotation((value) => (value + 90) % 360)} className="rounded-md p-1.5 text-gray-600 hover:bg-gray-100" title={lang === 'th' ? 'หมุน' : 'Rotate'}><RotateCw className="h-4 w-4" /></button>
        </div>
      </div>
      <div ref={viewportRef} className={`${isExpanded ? 'h-[calc(100vh-180px)]' : 'h-[70vh] min-h-[520px]'} relative overflow-auto p-4`}>
        {rendering && <div className="absolute inset-0 z-10 flex items-center justify-center bg-gray-100/70 text-xs text-gray-500"><Loader2 className="mr-2 h-5 w-5 animate-spin text-[#4B89F3]" />{lang === 'th' ? 'กำลังแสดงเอกสาร...' : 'Rendering document...'}</div>}
        {pdfError ? (
          <div className="space-y-3">
            <div className="mx-auto max-w-lg rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
              <p className="font-semibold">{lang === 'th' ? 'ตัวอ่านเอกสารแบบใหม่เปิดไฟล์นี้ไม่ได้' : 'The new document viewer could not open this file'}</p>
              <p className="mt-1 text-xs">{pdfError}</p>
              <p className="mt-2 text-xs text-rose-600">
                {lang === 'th' ? 'กำลังใช้ตัวอ่าน PDF สำรองของเบราว์เซอร์แทน' : 'Using the browser PDF reader as a fallback.'}
              </p>
            </div>
            <iframe
              src={src}
              title={name || 'PDF document'}
              className="h-[420px] w-full border-0 bg-white"
            />
          </div>
        ) : (
          <div className="flex min-h-full min-w-full items-start justify-center">
            <canvas ref={canvasRef} aria-label={name || 'PDF document'} className="bg-white shadow-lg" />
          </div>
        )}
      </div>
    </div>
  );
}

function AttachmentPreview({ attachment, kind, locked }) {
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    let cancelled = false;
    let objectUrl = '';
    let previewVideo = null;
    let previewLoadingTask = null;

    const loadPreview = async () => {
      if (attachment?.previewUrl) {
        setPreviewUrl(attachment.previewUrl);
        return;
      }
      if (!['image', 'video', 'pdf'].includes(kind)) return;
      try {
        const record = attachment?.fileStorageId
          ? await getTrainingFile(attachment.fileStorageId)
          : null;
        if (cancelled) return;
        if (!record?.data && attachment?.url && kind === 'image') {
          setPreviewUrl(attachment.url);
          return;
        }
        if (!record?.data && attachment?.url && kind === 'video') {
          return;
        }
        if (!record?.data && !(attachment?.url && kind === 'pdf')) return;
        if (kind === 'pdf') {
          const pdfjsLib = await loadPdfJs();
          if (cancelled) return;
          previewLoadingTask = pdfjsLib.getDocument(
            record?.data ? { data: record.data } : { url: attachment.url }
          );
          let previewPdf = null;
          try {
            previewPdf = await previewLoadingTask.promise;
            if (cancelled) return;
            const page = await previewPdf.getPage(1);
            const baseViewport = page.getViewport({ scale: 1 });
            const viewport = page.getViewport({ scale: Math.min(320 / baseViewport.width, 0.55) });
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            await page.render({ canvasContext: context, viewport }).promise;
            if (!cancelled) setPreviewUrl(canvas.toDataURL('image/jpeg', 0.82));
          } finally {
            await (previewPdf?.destroy() || previewLoadingTask?.destroy())?.catch(() => {});
            previewLoadingTask = null;
          }
          return;
        }
        objectUrl = URL.createObjectURL(
          new Blob([record.data], { type: record.type || attachment.mimeType })
        );
        if (kind === 'video') {
          const video = document.createElement('video');
          previewVideo = video;
          video.muted = true;
          video.preload = 'metadata';
          video.src = objectUrl;
          const poster = await new Promise((resolve) => {
            const finish = (value) => {
              video.removeAttribute('src');
              video.load();
              if (previewVideo === video) previewVideo = null;
              resolve(value);
            };
            video.addEventListener('error', () => finish(''), { once: true });
            video.addEventListener('loadeddata', () => {
              try {
                const canvas = document.createElement('canvas');
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                canvas.getContext('2d').drawImage(video, 0, 0);
                finish(canvas.toDataURL('image/jpeg', 0.82));
              } catch {
                finish('');
              }
            }, { once: true });
            video.load();
          });
          if (!cancelled && poster) {
            setPreviewUrl(poster);
            URL.revokeObjectURL(objectUrl);
            objectUrl = '';
          } else {
            URL.revokeObjectURL(objectUrl);
            objectUrl = '';
          }
          return;
        }
        if (!cancelled) setPreviewUrl(objectUrl);
      } catch {
        // Keep the type icon when a thumbnail cannot be generated.
      }
    };

    setPreviewUrl('');
    loadPreview();
    return () => {
      cancelled = true;
      previewLoadingTask?.destroy().catch(() => {});
      if (previewVideo) {
        previewVideo.removeAttribute('src');
        previewVideo.load();
        previewVideo = null;
      }
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [attachment, kind]);

  return (
    <span className="relative flex h-24 w-1/3 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-200 text-2xl font-bold text-gray-500 sm:h-28">
      {locked ? (
        <Lock className="relative z-10 h-6 w-6" />
      ) : previewUrl && kind === 'image' ? (
        <img src={previewUrl} alt="" className="h-full w-full object-cover" />
      ) : previewUrl && kind === 'video' ? (
        previewUrl.startsWith('data:image/') ? (
          <img src={previewUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <video src={previewUrl} muted preload="metadata" className="h-full w-full object-cover" />
        )
      ) : previewUrl && kind === 'pdf' ? (
        <img src={previewUrl} alt="" className="h-full w-full object-cover object-top" />
      ) : kind === 'video' ? (
        <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-100 to-indigo-200 text-blue-700"><Play className="h-10 w-10 rounded-full bg-white/80 p-2 shadow-sm" fill="currentColor" /></span>
      ) : (
        <FileText className="h-8 w-8" />
      )}
    </span>
  );
}

export default function TrainingDocumentViewer({
  chapter,
  lang,
  lockedVideoIds = [],
  watchedVideoIds = [],
  onVideoWatched,
  studyLayout = false,
  canDownload = false,
  onMarkLessonComplete,
}) {
  const attachments = useMemo(() => normalizeChapterAttachments(chapter), [chapter]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    setActiveIndex(0);
  }, [chapter?.id]);
  useEffect(() => {
    if (!isExpanded) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setIsExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isExpanded]);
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

  const visibleIndex = Math.min(activeIndex, Math.max(0, attachments.length - 1));
  const activeAtt = attachments[visibleIndex] || null;
  const activeStorageId = activeAtt?.fileStorageId;
  const activeUrl = activeAtt?.url;
  const activeMimeType = activeAtt?.mimeType;
  const activeVideoLocked = activeAtt && lockedVideoIds.includes(activeAtt.id);
  const activeVideoWatched = activeAtt && watchedVideoIds.includes(activeAtt.id);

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

      // Placeholder (e.g., seeded sample chapter without actual uploaded file)
      if (!activeStorageId && !activeUrl) {
        return;
      }

      // External URL / Google Workspace / Embed link
      if (!activeStorageId && activeUrl) {
        return;
      }

      setLoading(true);
      try {
        const record = await getTrainingFile(activeStorageId);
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
          activeMimeType ||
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
  }, [activeStorageId, activeUrl, activeMimeType, kind, lang]);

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

  const meta = getKindMeta(kind, lang);
  const KindIcon = meta.Icon;

  const handleDownloadFile = () => {
    if (!canDownload) return;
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

  const toggleExpanded = () => setIsExpanded((current) => !current);

  const renderViewerBody = () => {
    if (!activeAtt) return null;

    if (activeVideoLocked) {
      return (
        <div className="flex min-h-64 flex-col items-center justify-center gap-2 bg-gray-50 p-6 text-center">
          <Lock className="h-7 w-7 text-gray-400" />
          <p className="text-sm font-semibold text-gray-700">
            {lang === 'th' ? 'วิดีโอนี้ยังดูไม่ได้' : 'This video is locked'}
          </p>
          <p className="max-w-md text-xs text-gray-500">
            {lang === 'th'
              ? 'กรุณาดูวิดีโอก่อนหน้าให้จบก่อน จึงจะเปิดวิดีโอนี้ได้'
              : 'Finish the previous video to unlock this one.'}
          </p>
        </div>
      );
    }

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

    if (kind === 'video' && (blobUrl || activeAtt.url)) {
      const isYouTube = parsedExternal?.kind === 'video';
      const videoClassName = studyLayout && !isExpanded
        ? 'w-full aspect-video max-h-[48vh] border-0 bg-black'
        : `w-full border-0 bg-black ${isExpanded ? 'h-[calc(100vh-150px)] max-h-none' : 'h-[460px]'}`;
      return (
        <div className="flex flex-col">
          {isYouTube ? (
            <iframe
              src={parsedExternal.embedUrl}
              title={activeAtt.name || 'Training Video'}
              allow="autoplay; fullscreen"
              allowFullScreen
              className={videoClassName}
            />
          ) : (
            <video
              src={blobUrl || activeAtt.url}
              controls
              controlsList={canDownload ? undefined : 'nodownload'}
              playsInline
              onEnded={() => onVideoWatched?.(activeAtt.id)}
              className={
                studyLayout
                  ? `${videoClassName} object-contain`
                  : `w-full bg-black ${isExpanded ? 'max-h-[74vh]' : 'max-h-[460px]'}`
              }
            >
              {lang === 'th'
                ? 'เบราว์เซอร์นี้ไม่รองรับการเล่นวิดีโอ'
                : 'Your browser does not support video playback.'}
            </video>
          )}
          {isYouTube && !activeVideoWatched && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 bg-gray-50 px-4 py-3">
              <span className="text-[11px] text-gray-500">
                {lang === 'th'
                  ? 'หลังดูวิดีโอจบแล้ว ให้กดยืนยันเพื่อปลดล็อกวิดีโอถัดไป'
                  : 'After watching, confirm to unlock the next video.'}
              </span>
              <button
                type="button"
                onClick={() => onVideoWatched?.(activeAtt.id)}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                {lang === 'th' ? 'ดูจบแล้ว' : 'Mark as watched'}
              </button>
            </div>
          )}
          {isYouTube && activeVideoWatched && (
            <p className="border-t border-gray-200 bg-emerald-50 px-4 py-2 text-[11px] font-medium text-emerald-700">
              {lang === 'th' ? 'ดูวิดีโอนี้จบแล้ว' : 'Video marked as watched.'}
            </p>
          )}
          {!isYouTube && activeVideoWatched && (
            <p className="border-t border-gray-200 bg-emerald-50 px-4 py-2 text-[11px] font-medium text-emerald-700">
              {lang === 'th' ? 'ดูวิดีโอนี้จบแล้ว' : 'Video watched.'}
            </p>
          )}
        </div>
      );
    }

    // External PDF files use the same in-app viewer as uploaded PDFs.
    if (kind === 'pdf' && (blobUrl || parsedExternal?.embedUrl)) {
      return (
        <PdfDocumentViewer
          src={blobUrl || parsedExternal.embedUrl}
          name={activeAtt.name}
          lang={lang}
          isExpanded={isExpanded}
          onToggleExpanded={toggleExpanded}
        />
      );
    }

    // External Links & Google Workspace Embeds
    if (
      kind === 'google-doc' ||
      kind === 'google-sheet' ||
      kind === 'google-slide' ||
      kind === 'google-form' ||
      kind === 'google-drive' ||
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
            className={
              studyLayout && !isExpanded
                ? 'h-[70vh] min-h-[520px] w-full border-0 bg-white'
                : `w-full border-0 bg-white ${isExpanded ? 'h-[calc(100vh-150px)]' : 'h-[460px]'}`
            }
          />
          {parsedExternal?.isGoogle && (
            <div className="px-4 py-2 bg-amber-50 border-t border-amber-200 text-[11px] text-amber-800 flex flex-wrap items-center justify-between gap-2">
              <span>
                {lang === 'th'
                  ? '💡 หากไฟล์ Google ไม่แสดงผล กรุณาตรวจสอบว่าเจ้าของไฟล์ตั้งสิทธิ์แชร์เป็น "ทุกคนที่มีลิงก์สามารถดูได้"'
                  : '💡 If blank, ensure the Google file sharing is set to "Anyone with the link can view".'}
              </span>
              {canDownload && <a
                href={parsedExternal.openUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-amber-900 underline inline-flex items-center gap-1"
              >
                <span>{lang === 'th' ? 'เปิดในแท็บใหม่' : 'Open in New Tab'}</span>
                <ExternalLink className="w-3 h-3" />
              </a>}
            </div>
          )}
        </div>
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
              __html: wordHtml
                ? DOMPurify.sanitize(wordHtml)
                : `<p class="text-gray-400 italic">${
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
                  ? `แสดงตัวอย่าง 500 แถวแรกจากทั้งหมด ${currentSheet.rows.length} แถว${canDownload ? ' (ดาวน์โหลดเพื่อดูทั้งหมด)' : ''}`
                  : `Showing first 500 of ${currentSheet.rows.length} rows.${canDownload ? ' Download the file to view all rows.' : ''}`}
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
                ? (canDownload ? 'ดาวน์โหลดไฟล์เพื่อเปิดในเครื่อง หรือติดต่อผู้จัดทำเพื่อเปลี่ยนรูปแบบไฟล์' : 'กรุณาติดต่อผู้จัดทำเพื่อเปลี่ยนรูปแบบไฟล์')
                : (canDownload ? 'Download the file to open it, or ask the editor to change its format.' : 'Ask the editor to change the file format.')}
            </p>
          </div>
        </div>
        {canDownload && (blobUrl || activeAtt.url) && (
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
          ? 'fixed inset-0 z-[75] h-screen w-screen bg-white shadow-2xl flex flex-col overflow-hidden'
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
            const active = idx === visibleIndex;
            const locked = lockedVideoIds.includes(att.id);
            return (
              <button
                key={att.id || idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                disabled={locked}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0 border transition ${
                  active
                    ? 'bg-white text-gray-900 border-gray-300 shadow-2xs'
                    : locked
                    ? 'cursor-not-allowed text-gray-400 border-transparent'
                    : 'cursor-pointer bg-transparent text-gray-600 border-transparent hover:bg-white/60'
                }`}
              >
                {locked ? (
                  <Lock className="h-3.5 w-3.5 text-gray-400" />
                ) : (
                  <AttIcon className="w-3.5 h-3.5 text-[#4B89F3]" />
                )}
                <span className="max-w-[180px] truncate">{att.displayTitle || att.name}</span>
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
            {activeAtt?.displayTitle || activeAtt?.name}
          </span>
          {activeAtt?.size > 0 && (
            <span className="text-[11px] text-gray-400 shrink-0">
              ({formatFileSize(activeAtt.size)})
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {canDownload && (blobUrl || parsedExternal?.openUrl) && (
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
          {kind !== 'pdf' && (
            <button
              type="button"
              onClick={toggleExpanded}
              className="px-2.5 py-1 rounded-lg bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              title={isExpanded ? (lang === 'th' ? 'ออกจากเต็มจอ' : 'Exit full screen') : (lang === 'th' ? 'ดูเต็มจอ' : 'View full screen')}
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
          )}
          {isExpanded && (
            <button
              type="button"
              onClick={toggleExpanded}
              aria-label={lang === 'th' ? 'ปิดเต็มจอและกลับไปบทเรียน' : 'Exit full screen and return to lesson'}
              title={lang === 'th' ? 'กลับไปบทเรียน' : 'Return to lesson'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-rose-50 hover:text-rose-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {activeAtt?.description && <p className="whitespace-pre-line border-b border-gray-100 bg-white px-4 py-3 text-xs text-gray-600">{activeAtt.description}</p>}

      {/* Document Body */}
      <div className={isExpanded ? 'flex-1 overflow-auto' : ''}>{renderViewerBody()}</div>
      {isExpanded && (
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-gray-200 bg-white px-4 py-3">
          {visibleIndex + 1 < attachments.length && (
            <button type="button" disabled={lockedVideoIds.includes(attachments[visibleIndex + 1]?.id)} onClick={() => setActiveIndex(visibleIndex + 1)} className="min-h-11 rounded-lg border border-gray-200 px-4 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40">
              {lang === 'th' ? 'สื่อถัดไป' : 'Next media'} →
            </button>
          )}
          {onMarkLessonComplete && (
            <button type="button" onClick={onMarkLessonComplete} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              {(chapter.quizQuestions || []).length > 0
                ? (lang === 'th' ? 'ไปทำแบบทดสอบ' : 'Take quiz')
                : (lang === 'th' ? 'ทำเครื่องหมายว่าเรียนจบแล้ว' : 'Mark Lesson as Completed')}
            </button>
          )}
        </div>
      )}
    </div>
  );

  if (isExpanded) {
    return (
      <>
        <div
          className="fixed inset-0 z-[74] bg-black/60 backdrop-blur-[1px]"
          onClick={() => setIsExpanded(false)}
        />
        {viewerContent}
      </>
    );
  }

  if (studyLayout) {
    return (
      <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-4 sm:p-6 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)] lg:overflow-hidden">
        <section className="min-h-0 overflow-y-auto rounded-xl bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-2 flex items-start justify-between gap-3">
            <h2 className="min-w-0 text-xl font-bold text-gray-900">
              {activeAtt?.displayTitle || activeAtt?.name || chapter.title}
            </h2>
            {activeAtt && kind !== 'pdf' && (
              <button
                type="button"
                onClick={toggleExpanded}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-gray-700 shadow-sm hover:bg-gray-50"
                title={lang === 'th' ? 'ดูวิดีโอ/เอกสารเต็มจอ' : 'View video/document full screen'}
                aria-label={lang === 'th' ? 'ดูวิดีโอหรือเอกสารเต็มจอ' : 'View video or document full screen'}
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>{lang === 'th' ? 'เต็มจอ' : 'Full screen'}</span>
              </button>
            )}
          </div>
          {activeAtt?.description && <p className="mb-3 whitespace-pre-line text-sm text-gray-600">{activeAtt.description}</p>}
          {activeAtt ? (
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
              {renderViewerBody()}
            </div>
          ) : (
            <div className="flex min-h-64 items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center text-sm text-gray-500">
              {lang === 'th'
                ? 'บทเรียนนี้ยังไม่มีวิดีโอหรือเอกสารแนบ'
                : 'No videos or documents are attached to this lesson yet.'}
            </div>
          )}
        </section>

        <aside className="min-h-0 space-y-3 overflow-y-auto">
          {attachments.length > 0 ? (
            attachments.map((attachment, idx) => {
              const attachmentKind = detectDocumentKind({
                fileName: attachment.name,
                mimeType: attachment.mimeType,
                url: attachment.url,
              });
              const locked = lockedVideoIds.includes(attachment.id);
              const selected = idx === visibleIndex;
              const attachmentMeta = getKindMeta(attachmentKind, lang);
              const isVideo = attachmentKind === 'video';
              const watched = watchedVideoIds.includes(attachment.id);
              return (
                <button
                  key={attachment.id || idx}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  disabled={locked}
                  className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                    selected
                      ? 'border-blue-300 bg-blue-50/60'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  } ${locked ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
                >
                  <AttachmentPreview
                    attachment={attachment}
                    kind={attachmentKind}
                    locked={locked}
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-base font-bold text-gray-900">
                      {attachment.displayTitle || attachment.name}
                    </span>
                    <span className="mt-1 block text-xs text-gray-500">
                      {attachmentMeta.label}{attachment.size ? ` · ${formatFileSize(attachment.size)}` : ''}
                    </span>
                    <span className="mt-1 block text-xs text-gray-500">
                      {locked ? (lang === 'th' ? 'ยังไม่ปลดล็อก' : 'Locked') : isVideo ? (watched ? (lang === 'th' ? 'ดูจบแล้ว' : 'Watched') : (lang === 'th' ? 'ยังดูไม่จบ' : 'Not watched')) : selected ? (lang === 'th' ? 'กำลังดู' : 'Viewing') : (lang === 'th' ? 'พร้อมเปิดดู' : 'Ready to view')}
                    </span>
                  </span>
                </button>
              );
            })
          ) : (
            <div className="rounded-xl border border-gray-200 bg-white p-5 text-sm text-gray-500">
              {lang === 'th' ? 'ไม่มีเอกสารประกอบ' : 'No lesson materials'}
            </div>
          )}
        </aside>
      </div>
    );
  }

  return viewerContent;
}
