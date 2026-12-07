import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  BlockType,
  CustomFontItem,
  EditorBlock,
  EditorViewMode,
  ExportMode,
  FontTarget,
  ImageSlot,
  PostDocument,
  PostStatus,
  SidebarTab,
  TypographySettings,
} from '@editor/model/editor.model';
import {
  BUILTIN_CODE_FONTS,
  BUILTIN_PROSE_FONTS,
  editorDocumentService,
} from '@editor/service/editor-document.service';
import type {
  DocumentApiRecord,
  DocumentRevisionRecord,
} from '@editor/model/editor.model';
import { ApiError } from '@core/service/api-client.service';
import { AnalyticsService } from '@analytics/service/analytics.service';
import type { DocumentMetricsResponse } from '@analytics/model/analytics.model';
import { DeploymentsService } from '@deployments/service/deployments.service';
import type { SiteRecord } from '@sites/model/sites.model';
import { SitesService } from '@sites/service/sites.service';
import type { AestheticTemplate } from '@templates/model/templates.model';
import { templatesService } from '@templates/service/templates.service';
import { sharedUtilsService } from '@shared/service/shared-utils.service';

export function useEditorViewModel(
  onNotify: (text: string) => void,
  routeSiteId?: string,
  canEdit = true,
) {
  const [sites, setSites] = useState<SiteRecord[]>([]);
  const [templates, setTemplates] = useState<AestheticTemplate[]>([]);
  const [activeSiteId, setActiveSiteId] = useState<string>(routeSiteId || '');
  const activeSite = useMemo(
    () => sites.find((s) => s.id === activeSiteId),
    [sites, activeSiteId],
  );
  const activeSiteType: 'landing' | 'blog' =
    activeSite?.site_type === 'landing' ||
    (activeSite?.template_repo || '').toLowerCase().includes('landing')
      ? 'landing'
      : 'blog';
  const activeSiteTypeRef = useRef<'landing' | 'blog'>(activeSiteType);
  activeSiteTypeRef.current = activeSiteType;
  const [documents, setDocuments] = useState<DocumentApiRecord[]>([]);
  const [revisions, setRevisions] = useState<DocumentRevisionRecord[]>([]);
  const [docMetrics, setDocMetrics] = useState<DocumentMetricsResponse | null>(null);
  const [loadingDocs, setLoadingDocs] = useState<boolean>(true);
  const [previewSourceMode, setPreviewSourceMode] = useState<'live' | 'ssg'>(
    canEdit ? 'live' : 'ssg',
  );
  const [realPreviewHtml, setRealPreviewHtml] = useState<string>('');
  const [realPreviewLoading, setRealPreviewLoading] = useState<boolean>(false);
  const [realPreviewMeta, setRealPreviewMeta] = useState<{
    ssgPageId: string | null;
    artifactSha256: string | null;
  } | null>(null);

  const [doc, setDoc] = useState<PostDocument>(() => editorDocumentService.createEmptyPost(routeSiteId));
  const [viewMode, setViewMode] = useState<EditorViewMode>(canEdit ? 'split' : 'preview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(!canEdit);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('publish');
  const [saveLabel, setSaveLabel] = useState<string>(
    canEdit ? '● Listo (cms-core-api)' : '● Solo lectura',
  );

  const [vpPreset, setVpPreset] = useState<string>('760xauto');
  const [vpWidth, setVpWidth] = useState<string>('760px');
  const [vpHeight, setVpHeight] = useState<string>('auto');

  const [exportModalOpen, setExportModalOpen] = useState<boolean>(false);
  const [exportMode, setExportMode] = useState<ExportMode>('md');

  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null);
  const [dropHint, setDropHint] = useState<{
    blockId: string;
    position: 'above' | 'below';
  } | null>(null);

  const [focusedBlockId, setFocusedBlockId] = useState<string | null>(null);
  const [activePreviewEditKey, setActivePreviewEditKey] = useState<string | null>(null);

  const saveTimerRef = useRef<number | null>(null);
  const skipNextAutoSaveRef = useRef<boolean>(true);

  const loadDocumentDetails = useCallback(async (documentId: string) => {
    try {
      const [revRows, metrics] = await Promise.all([
        editorDocumentService.listRevisions(documentId),
        AnalyticsService.getDocumentMetrics(documentId).catch(() => null),
      ]);
      setRevisions(revRows);
      setDocMetrics(metrics);
    } catch {
      setRevisions([]);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      SitesService.listSites(),
      templatesService.fetchTemplatesRemote().catch(() => []),
    ])
      .then(([rows, tplRows]) => {
        if (!active) return;
        setSites(rows);
        setTemplates(tplRows);
        const resolvedSiteId = routeSiteId || rows[0]?.id || '';
        setActiveSiteId(resolvedSiteId);
      })
      .catch(() => {
        if (active) {
          setLoadingDocs(false);
          onNotify('No se pudieron cargar los sitios desde cms-core-api');
        }
      });
    return () => {
      active = false;
    };
  }, [routeSiteId, onNotify]);

  useEffect(() => {
    if (!activeSiteId) {
      setLoadingDocs(false);
      return;
    }
    let active = true;
    setLoadingDocs(true);
    editorDocumentService
      .listDocuments(activeSiteId)
      .then((docsList) => {
        if (!active) return;
        setDocuments(docsList);
        const pendingTypo = templatesService.consumePendingTypographyDraft();
        if (docsList.length > 0) {
          const mapped = editorDocumentService.mapApiDocumentToPost(docsList[0]);
          const nextDoc = pendingTypo
            ? {
                ...mapped,
                showToc: pendingTypo.showToc ?? mapped.showToc,
                typography: { ...mapped.typography, ...pendingTypo },
              }
            : mapped;
          skipNextAutoSaveRef.current = true;
          setDoc(nextDoc);
          void loadDocumentDetails(docsList[0].id);
        } else {
          const empty = editorDocumentService.createEmptyPost(
            activeSiteId,
            'Editor',
            activeSiteTypeRef.current,
          );
          const nextDoc = pendingTypo
            ? {
                ...empty,
                showToc: pendingTypo.showToc ?? empty.showToc,
                typography: { ...empty.typography, ...pendingTypo },
              }
            : empty;
          skipNextAutoSaveRef.current = true;
          setDoc(nextDoc);
          setRevisions([]);
          setDocMetrics(null);
        }
      })
      .catch(() => {
        if (active) onNotify('No se pudieron cargar los documentos del sitio');
      })
      .finally(() => {
        if (active) setLoadingDocs(false);
      });
    return () => {
      active = false;
    };
  }, [activeSiteId, loadDocumentDetails, onNotify]);

  const persistRemote = useCallback(
    async (nextDoc: PostDocument, changeSummary?: string): Promise<DocumentApiRecord | null> => {
      if (!canEdit || !activeSiteId) return null;
      setSaveLabel('○ Guardando en cms-core-api...');
      try {
        const saved = nextDoc.id
          ? await editorDocumentService.updateDocument(nextDoc.id, nextDoc, changeSummary)
          : await editorDocumentService.createDocument(activeSiteId, nextDoc, changeSummary);

        setDocuments((prev) => {
          const exists = prev.some((d) => d.id === saved.id);
          return exists ? prev.map((d) => (d.id === saved.id ? saved : d)) : [saved, ...prev];
        });
        if (!nextDoc.id) {
          skipNextAutoSaveRef.current = true;
          setDoc((prev) => ({
            ...prev,
            id: saved.id,
            siteId: saved.site_id,
            slug: saved.slug,
            updatedAt: saved.updated_at,
          }));
        }
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setSaveLabel(`● Guardado ${now}`);
        void loadDocumentDetails(saved.id);
        return saved;
      } catch (err) {
        setSaveLabel('● Error al guardar');
        onNotify(err instanceof ApiError ? err.detail : 'Error guardando documento en cms-core-api');
        return null;
      }
    },
    [canEdit, activeSiteId, loadDocumentDetails, onNotify],
  );

  const persistNow = useCallback(
    (nextDoc: PostDocument) => {
      void persistRemote(nextDoc);
    },
    [persistRemote],
  );

  useEffect(() => {
    editorDocumentService.applyTypographyToDom(doc.typography);
  }, [doc.typography]);

  useEffect(() => {
    if (skipNextAutoSaveRef.current) {
      skipNextAutoSaveRef.current = false;
      return;
    }
    if (!canEdit || !doc.id) {
      return;
    }
    setSaveLabel('○ Cambios pendientes...');
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      persistNow(doc);
    }, 900);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [doc, canEdit, persistNow]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        persistNow(doc);
        onNotify('Borrador guardado');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [doc, persistNow, onNotify]);

  const stats = useMemo(() => editorDocumentService.computeStats(doc), [doc]);

  const headings = useMemo(
    () => doc.blocks.filter((b) => (b.type === 'h2' || b.type === 'h3') && (b.text || '').trim()),
    [doc.blocks],
  );

  const allProseFonts = useMemo(() => {
    const custom = (doc.typography.customFonts || [])
      .filter((f) => f.target === 'prose')
      .map((f) => ({ label: `${f.name} (Importada)`, value: `'${f.name}', sans-serif` }));
    return [...BUILTIN_PROSE_FONTS, ...custom];
  }, [doc.typography.customFonts]);

  const allCodeFonts = useMemo(() => {
    const custom = (doc.typography.customFonts || [])
      .filter((f) => f.target === 'code')
      .map((f) => ({ label: `${f.name} (Importada)`, value: `'${f.name}', monospace` }));
    return [...BUILTIN_CODE_FONTS, ...custom];
  }, [doc.typography.customFonts]);

  const exportContent = useMemo(
    () =>
      exportMode === 'md'
        ? editorDocumentService.toMarkdown(doc)
        : JSON.stringify(doc, null, 2),
    [doc, exportMode],
  );

  const updateDoc = useCallback(
    (updater: (prev: PostDocument) => PostDocument) => {
      if (!canEdit) return;
      setDoc(updater);
    },
    [canEdit],
  );

  const selectDocument = useCallback(
    (documentId: string) => {
      const found = documents.find((d) => d.id === documentId);
      if (!found) return;
      skipNextAutoSaveRef.current = true;
      setDoc(editorDocumentService.mapApiDocumentToPost(found));
      setRealPreviewHtml('');
      setRealPreviewMeta(null);
      void loadDocumentDetails(found.id);
    },
    [documents, loadDocumentDetails],
  );

  const refreshRealPreview = useCallback(
    async (regenerate = true) => {
      if (!activeSiteId) return;
      const shouldRegenerate = canEdit && regenerate;
      setRealPreviewLoading(true);
      setPreviewSourceMode('ssg');
      try {
        let targetDocId = doc.id;
        if (canEdit && (!targetDocId || shouldRegenerate)) {
          const saved = await persistRemote(doc, 'Sync antes de preview');
          targetDocId = saved?.id ?? targetDocId;
        }
        if (!targetDocId) {
          onNotify(
            canEdit
              ? 'Guarda el documento primero para generar el preview real.'
              : 'No hay un documento publicado o guardado para previsualizar.',
          );
          return;
        }
        const preview = await editorDocumentService.fetchRealPreview(
          targetDocId,
          shouldRegenerate,
        );
        setRealPreviewHtml(preview.html);
        setRealPreviewMeta({
          ssgPageId: preview.ssgPageId,
          artifactSha256: preview.artifactSha256,
        });
      } catch (err) {
        onNotify(err instanceof ApiError ? err.detail : 'Error cargando preview real SSG');
      } finally {
        setRealPreviewLoading(false);
      }
    },
    [activeSiteId, canEdit, doc, persistRemote, onNotify],
  );

  useEffect(() => {
    if (!canEdit && activeSiteId && doc.id && !realPreviewHtml && !realPreviewLoading) {
      void refreshRealPreview(false);
    }
  }, [canEdit, activeSiteId, doc.id, realPreviewHtml, realPreviewLoading, refreshRealPreview]);

  useEffect(() => {
    if (!loadingDocs && documents.length === 0 && !doc.id && activeSiteType === 'landing') {
      const hasLandingBlock = doc.blocks.some((b) =>
        ['hero', 'features', 'stats', 'cta', 'faq', 'contact'].includes(b.type),
      );
      if (!hasLandingBlock) {
        skipNextAutoSaveRef.current = true;
        setDoc(editorDocumentService.createEmptyPost(activeSiteId, doc.author || 'Editor', 'landing'));
      }
    }
  }, [loadingDocs, documents.length, doc.id, doc.blocks, doc.author, activeSiteId, activeSiteType]);

  const cycleStatus = useCallback(() => {
    if (!canEdit) return;
    const order: PostStatus[] = ['draft', 'review', 'published'];
    setDoc((prev) => {
      const next = order[(order.indexOf(prev.status) + 1) % order.length];
      return { ...prev, status: next };
    });
  }, [canEdit]);

  const publishPost = useCallback(async () => {
    if (!canEdit) {
      onNotify('Rol viewer en modo solo lectura.');
      return;
    }
    const draftToPublish: PostDocument = {
      ...doc,
      status: 'published',
      slug: doc.slug || sharedUtilsService.slugify(doc.title || 'documento'),
    };
    const saved = await persistRemote(draftToPublish, 'Publicacion desde cms-view');
    const docId = saved?.id ?? doc.id;
    if (!docId) return;
    try {
      const dep = await DeploymentsService.publishDocument(docId, {
        change_summary: `Publicacion de "${draftToPublish.title}"`,
      });
      skipNextAutoSaveRef.current = true;
      setDoc((prev) => ({ ...prev, id: docId, status: 'published' }));
      onNotify(`Publicacion iniciada (${dep.status}) en ${dep.provider}`);
    } catch (err) {
      onNotify(err instanceof ApiError ? err.detail : 'Error disparando publicacion');
    }
  }, [canEdit, doc, persistRemote, onNotify]);

  const createNewBlankPost = useCallback(() => {
    if (!canEdit) return;
    const slugSuffix = Date.now().toString(36);
    const isLanding = activeSiteType === 'landing';
    const blank: PostDocument = {
      ...editorDocumentService.createEmptyPost(
        activeSiteId,
        doc.author || 'Editor',
        activeSiteType,
      ),
      title: isLanding ? 'Nueva página landing' : 'Nuevo artículo',
      slug: isLanding ? `landing-${slugSuffix}` : `articulo-${slugSuffix}`,
    };
    skipNextAutoSaveRef.current = true;
    setDoc(blank);
    setRevisions([]);
    setDocMetrics(null);
    setRealPreviewHtml('');
    void persistRemote(blank, isLanding ? 'Nueva página landing' : 'Nuevo borrador');
    onNotify(isLanding ? 'Nueva página landing creada' : 'Nuevo borrador creado');
  }, [canEdit, activeSiteId, activeSiteType, doc.author, persistRemote, onNotify]);

  const resetSamplePost = useCallback(() => {
    if (!canEdit) return;
    const isLanding = activeSiteType === 'landing';
    const starter: PostDocument = {
      ...editorDocumentService.createEmptyPost(
        activeSiteId,
        doc.author || 'Editor',
        activeSiteType,
      ),
      title: isLanding ? 'Landing principal' : 'Guia inicial del sitio',
      slug: isLanding ? `landing-${Date.now().toString(36)}` : `guia-${Date.now().toString(36)}`,
      blocks: isLanding
        ? [
            editorDocumentService.createBlock('hero'),
            editorDocumentService.createBlock('features'),
            editorDocumentService.createBlock('cta'),
          ]
        : [
            editorDocumentService.createBlock('h2'),
            editorDocumentService.createBlock('paragraph'),
          ],
    };
    skipNextAutoSaveRef.current = true;
    setDoc(starter);
    onNotify(isLanding ? 'Plantilla base de landing cargada' : 'Plantilla base cargada en el editor');
  }, [canEdit, activeSiteId, activeSiteType, doc.author, onNotify]);

  // Cover actions
  const setCoverImageUrl = useCallback(
    (url: string, notifyMsg?: string) => {
      setDoc((prev) => ({ ...prev, coverImage: url }));
      if (notifyMsg) onNotify(notifyMsg);
    },
    [onNotify],
  );

  const uploadCoverFile = useCallback(
    async (file: File) => {
      const dataUrl = await sharedUtilsService.readFileAsDataUrl(file);
      setDoc((prev) => ({ ...prev, coverImage: dataUrl }));
      onNotify('Imagen de portada cargada');
    },
    [onNotify],
  );

  const clearCoverImage = useCallback(() => {
    setDoc((prev) => ({ ...prev, coverImage: '' }));
    onNotify('Imagen de portada quitada');
  }, [onNotify]);

  const deleteCoverSection = useCallback(() => {
    setDoc((prev) => ({ ...prev, coverEnabled: false, coverImage: '' }));
    onNotify('Sección de portada eliminada');
  }, [onNotify]);

  const restoreCoverSection = useCallback(() => {
    setDoc((prev) => ({ ...prev, coverEnabled: true }));
  }, []);

  // Block actions
  const addBlock = useCallback((type: BlockType, index?: number) => {
    const nextBlock = editorDocumentService.createBlock(type);
    setDoc((prev) => {
      const blocks = [...prev.blocks];
      const targetIndex = typeof index === 'number' ? index : blocks.length;
      blocks.splice(targetIndex, 0, nextBlock);
      return { ...prev, blocks };
    });
    setFocusedBlockId(nextBlock.id);
    return nextBlock.id;
  }, []);

  const updateBlock = useCallback(
    (blockId: string, updater: (block: EditorBlock) => EditorBlock) => {
      setDoc((prev) => ({
        ...prev,
        blocks: prev.blocks.map((b) => (b.id === blockId ? updater(b) : b)),
      }));
    },
    [],
  );

  const moveBlock = useCallback((index: number, direction: -1 | 1) => {
    setDoc((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.blocks.length) return prev;
      const blocks = [...prev.blocks];
      [blocks[index], blocks[target]] = [blocks[target], blocks[index]];
      return { ...prev, blocks };
    });
  }, []);

  const duplicateBlock = useCallback((index: number) => {
    setDoc((prev) => {
      const copy = sharedUtilsService.clone(prev.blocks[index]);
      copy.id = sharedUtilsService.uid('b');
      const blocks = [...prev.blocks];
      blocks.splice(index + 1, 0, copy);
      return { ...prev, blocks };
    });
  }, []);

  const deleteBlock = useCallback(
    (index: number) => {
      setDoc((prev) => {
        if (prev.blocks.length <= 1) {
          onNotify('El artículo debe tener al menos un bloque');
          return prev;
        }
        const blocks = prev.blocks.filter((_, idx) => idx !== index);
        return { ...prev, blocks };
      });
    },
    [onNotify],
  );

  const reorderBlockByDrop = useCallback(
    (sourceId: string, targetId: string, position: 'above' | 'below') => {
      if (!sourceId || sourceId === targetId) return;
      setDoc((prev) => {
        const blocks = [...prev.blocks];
        const fromIdx = blocks.findIndex((b) => b.id === sourceId);
        if (fromIdx === -1) return prev;
        const [moved] = blocks.splice(fromIdx, 1);
        let toIdx = blocks.findIndex((b) => b.id === targetId);
        if (toIdx === -1) return prev;
        if (position === 'below') toIdx += 1;
        blocks.splice(toIdx, 0, moved);
        return { ...prev, blocks };
      });
      onNotify('Sección reordenada');
    },
    [onNotify],
  );

  // Image slot actions inside image blocks
  const addImageSlot = useCallback((blockId: string) => {
    const slot = editorDocumentService.createImageSlot();
    setDoc((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) =>
        b.id === blockId ? { ...b, images: [...(b.images || []), slot] } : b,
      ),
    }));
  }, []);

  const updateImageSlot = useCallback(
    (blockId: string, imageId: string, updater: (slot: ImageSlot) => ImageSlot) => {
      setDoc((prev) => ({
        ...prev,
        blocks: prev.blocks.map((b) =>
          b.id === blockId
            ? {
                ...b,
                images: (b.images || []).map((img) =>
                  img.id === imageId ? updater(img) : img,
                ),
              }
            : b,
        ),
      }));
    },
    [],
  );

  const removeImageSlot = useCallback((blockId: string, imageId: string) => {
    setDoc((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => {
        if (b.id !== blockId) return b;
        const remaining = (b.images || []).filter((img) => img.id !== imageId);
        return {
          ...b,
          images: remaining.length ? remaining : [editorDocumentService.createImageSlot()],
        };
      }),
    }));
  }, []);

  // Tags actions
  const addTag = useCallback((rawTag: string) => {
    const tag = rawTag.trim().toLowerCase().replace(/,/g, '');
    if (!tag) return;
    setDoc((prev) => {
      if (prev.tags.includes(tag)) return prev;
      return { ...prev, tags: [...prev.tags, tag] };
    });
  }, []);

  const removeTag = useCallback((tagIndex: number) => {
    setDoc((prev) => ({
      ...prev,
      tags: prev.tags.filter((_, idx) => idx !== tagIndex),
    }));
  }, []);

  // Typography & Fonts
  const updateTypography = useCallback(
    (patch: Partial<TypographySettings>) => {
      setDoc((prev) => ({
        ...prev,
        typography: { ...prev.typography, ...patch },
      }));
    },
    [],
  );

  const importGoogleFont = useCallback(
    (rawInput: string, target: FontTarget) => {
      const raw = rawInput.trim();
      if (!raw) return;
      let url = raw;
      let name = raw;
      if (raw.startsWith('http')) {
        const match = raw.match(/family=([^:&]+)/);
        name = match ? decodeURIComponent(match[1]).replace(/\+/g, ' ') : 'CustomFont';
      } else {
        const encoded = encodeURIComponent(raw).replace(/%20/g, '+');
        url = `https://fonts.googleapis.com/css2?family=${encoded}:wght@400;500;600;700&display=swap`;
      }

      const fontItem: CustomFontItem = {
        id: sharedUtilsService.uid('f'),
        name,
        target,
        sourceType: 'google',
        value: url,
      };

      setDoc((prev) => ({
        ...prev,
        typography: {
          ...prev.typography,
          customFonts: [...prev.typography.customFonts, fontItem],
          ...(target === 'code'
            ? { codeFont: `'${name}', monospace` }
            : {
                bodyFont: `'${name}', sans-serif`,
                headingFont: `'${name}', sans-serif`,
              }),
        },
      }));
      onNotify(`Fuente "${name}" importada`);
    },
    [onNotify],
  );

  const importLocalFontFile = useCallback(
    async (file: File, customName: string, target: FontTarget) => {
      const name = (customName.trim() || file.name.replace(/\.[^.]+$/, '')).replace(/['"]/g, '');
      const dataUrl = await sharedUtilsService.readFileAsDataUrl(file);
      const fontItem: CustomFontItem = {
        id: sharedUtilsService.uid('f'),
        name,
        target,
        sourceType: 'file',
        value: dataUrl,
      };

      setDoc((prev) => ({
        ...prev,
        typography: {
          ...prev.typography,
          customFonts: [...prev.typography.customFonts, fontItem],
          ...(target === 'code'
            ? { codeFont: `'${name}', monospace` }
            : {
                bodyFont: `'${name}', sans-serif`,
                headingFont: `'${name}', sans-serif`,
              }),
        },
      }));
      onNotify(`Fuente local "${name}" instalada`);
    },
    [onNotify],
  );

  const removeCustomFont = useCallback(
    (fontId: string) => {
      setDoc((prev) => ({
        ...prev,
        typography: {
          ...prev.typography,
          customFonts: prev.typography.customFonts.filter((f) => f.id !== fontId),
        },
      }));
      onNotify('Fuente eliminada');
    },
    [onNotify],
  );

  // Viewport controls
  const applyVpPreset = useCallback((preset: string) => {
    setVpPreset(preset);
    if (preset === 'custom') return;
    const [w, h] = preset.split('x');
    setVpWidth(w.includes('%') || w.includes('px') ? w : `${w}px`);
    setVpHeight(h === 'auto' ? 'auto' : `${h}px`);
  }, []);

  const resetVpPreset = useCallback(() => {
    setVpPreset('760xauto');
    setVpWidth('760px');
    setVpHeight('auto');
  }, []);

  // Export actions
  const copyExport = useCallback(async () => {
    const ok = await sharedUtilsService.copyText(exportContent);
    if (ok) onNotify('Contenido exportado copiado');
  }, [exportContent, onNotify]);

  const downloadExport = useCallback(() => {
    const ext = exportMode === 'md' ? 'md' : 'json';
    const slug = doc.slug || sharedUtilsService.slugify(doc.title);
    sharedUtilsService.downloadFile(exportContent, `${slug}.${ext}`);
  }, [doc.slug, doc.title, exportContent, exportMode]);

  const applyTemplateToSite = useCallback(
    async (templateId: string) => {
      if (!canEdit) {
        onNotify(
          'Modo solo lectura (rol viewer): necesitas rol editor o admin para cambiar o asignar la plantilla del sitio.',
        );
        return;
      }
      const tpl = templates.find((t) => t.id === templateId);
      if (!tpl) return;
      const layer = tpl.blogLayer;
      updateTypography({
        headingFont: layer.headingFont,
        bodyFont: layer.bodyFont,
        codeFont: layer.codeFont,
        fontSize: layer.baseFontSize,
        lineHeight: layer.lineHeight,
      });
      if (canEdit && activeSiteId) {
        const previousAssigned = templates.filter(
          (t) => t.id !== tpl.id && t.targetBlogId === activeSiteId,
        );
        const updatedTpl: AestheticTemplate = { ...tpl, targetBlogId: activeSiteId };
        setTemplates((prev) =>
          prev.map((t) => {
            if (t.id === tpl.id) return updatedTpl;
            if (t.targetBlogId === activeSiteId) return { ...t, targetBlogId: 'all' };
            return t;
          }),
        );
        try {
          await Promise.all([
            ...previousAssigned.map((oldTpl) =>
              templatesService.saveTemplateRemote({ ...oldTpl, targetBlogId: 'all' }),
            ),
            templatesService.saveTemplateRemote(updatedTpl),
          ]);
          onNotify(`Plantilla "${tpl.name}" asignada al sitio y aplicada al editor.`);
        } catch {
          onNotify(`Tipografía de "${tpl.name}" aplicada al editor.`);
        }
      } else {
        onNotify(`Tipografía de "${tpl.name}" aplicada al editor.`);
      }
    },
    [templates, canEdit, activeSiteId, updateTypography, onNotify],
  );

  return {
    sites,
    templates,
    activeSiteId,
    activeSiteType,
    setActiveSiteId,
    documents,
    revisions,
    docMetrics,
    loadingDocs,
    canEdit,
    selectDocument,
    saveNow: () => persistNow(doc),
    previewSourceMode,
    setPreviewSourceMode,
    realPreviewHtml,
    realPreviewLoading,
    realPreviewMeta,
    refreshRealPreview,
    doc,
    updateDoc,
    viewMode,
    setViewMode,
    sidebarCollapsed,
    setSidebarCollapsed,
    sidebarTab,
    setSidebarTab,
    saveLabel,
    stats,
    headings,
    allProseFonts,
    allCodeFonts,
    vpPreset,
    vpWidth,
    vpHeight,
    setVpPreset,
    setVpWidth,
    setVpHeight,
    applyVpPreset,
    resetVpPreset,
    exportModalOpen,
    setExportModalOpen,
    exportMode,
    setExportMode,
    exportContent,
    copyExport,
    downloadExport,
    draggedBlockId,
    setDraggedBlockId,
    dropHint,
    setDropHint,
    focusedBlockId,
    setFocusedBlockId,
    activePreviewEditKey,
    setActivePreviewEditKey,
    cycleStatus,
    publishPost,
    createNewBlankPost,
    resetSamplePost,
    setCoverImageUrl,
    uploadCoverFile,
    clearCoverImage,
    deleteCoverSection,
    restoreCoverSection,
    addBlock,
    updateBlock,
    moveBlock,
    duplicateBlock,
    deleteBlock,
    reorderBlockByDrop,
    addImageSlot,
    updateImageSlot,
    removeImageSlot,
    addTag,
    removeTag,
    updateTypography,
    importGoogleFont,
    importLocalFontFile,
    removeCustomFont,
    applyTemplateToSite,
  };
}
