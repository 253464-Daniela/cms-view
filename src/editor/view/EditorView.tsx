import '@editor/view/editor.css';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@auth/viewmodel/useAuth';
import { useEditorViewModel } from '@editor/viewmodel/useEditorViewModel';
import { EditorPane } from '@editor/view/EditorPane';
import { PreviewPane } from '@editor/view/PreviewPane';
import { InspectorSidebar } from '@editor/view/InspectorSidebar';
import { ExportModal } from '@editor/view/ExportModal';
import { sharedUtilsService } from '@shared/service/shared-utils.service';
import { IconFileEdit, IconThemeContrast } from '@shared/view/SvgIcons';

interface EditorViewProps {
  onToggleTheme: () => void;
  onNotify: (text: string) => void;
}

const STATUS_LABELS = {
  draft: 'Borrador',
  review: 'En revisión',
  published: 'Publicado',
} as const;

export function EditorView({
  onToggleTheme,
  onNotify,
}: EditorViewProps) {
  const { id: routeSiteId } = useParams();
  const navigate = useNavigate();
  const { canEdit } = useAuth();
  const vm = useEditorViewModel(onNotify, routeSiteId, canEdit);

  const handleUploadImageSlotFile = async (blockId: string, imageId: string, file: File) => {
    const dataUrl = await sharedUtilsService.readFileAsDataUrl(file);
    vm.updateImageSlot(blockId, imageId, (slot) => ({ ...slot, url: dataUrl }));
  };

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <div className="brand">
            <div className="brand-icon">
              <IconFileEdit size={15} />
            </div>
            <span>InkStack CMS</span>
          </div>

          <button
            type="button"
            className="status-pill"
            data-status={vm.doc.status}
            data-tooltip="Cambia rápidamente el estado entre Borrador, En revisión y Publicado"
            onClick={vm.cycleStatus}
          >
            <span className="status-dot" />
            <span>{STATUS_LABELS[vm.doc.status]}</span>
          </button>

          <span className="save-indicator">{vm.saveLabel}</span>

          {vm.sites.length > 0 && (
            <select
              aria-label="Sitio activo"
              className="vp-select"
              value={vm.activeSiteId}
              onChange={(e) => {
                vm.setActiveSiteId(e.target.value);
                navigate(`/sites/${e.target.value}/editor`);
              }}
            >
              {vm.sites.map((site) => (
                <option key={site.id} value={site.id}>
                  Sitio: {site.name}
                </option>
              ))}
            </select>
          )}

          {vm.documents.length > 0 && (
            <select
              aria-label="Documento activo"
              className="vp-select"
              value={vm.doc.id || ''}
              onChange={(e) => vm.selectDocument(e.target.value)}
            >
              {vm.documents.map((d) => (
                <option key={d.id} value={d.id}>
                  Doc: {d.title || d.slug}
                </option>
              ))}
            </select>
          )}
        </div>

        {vm.canEdit && (
          <div>
            <div className="segmented">
              <button
                type="button"
                className={vm.viewMode === 'split' ? 'active' : ''}
                data-tooltip="Muestra la vista de diseño a la izquierda y la vista previa en vivo a la derecha"
                onClick={() => vm.setViewMode('split')}
              >
                Dividida
              </button>
              <button
                type="button"
                className={vm.viewMode === 'preview' ? 'active' : ''}
                data-tooltip="Muestra únicamente la vista previa con selector de ancho y alto de pantalla"
                onClick={() => vm.setViewMode('preview')}
              >
                Vista Previa
              </button>
            </div>
          </div>
        )}

        <div className="topbar-right">
          <span className="stats-chip">
            {vm.stats.words} palabras · {vm.stats.readTime} min
          </span>
          <button
            type="button"
            className="btn btn-icon"
            data-tooltip="Alterna entre tema claro y tema oscuro"
            onClick={onToggleTheme}
          >
            <IconThemeContrast size={15} />
          </button>
          <button
            type="button"
            className="btn"
            data-tooltip="Abre el exportador para copiar o descargar en Markdown o JSON"
            onClick={() => vm.setExportModalOpen(true)}
          >
            Exportar
          </button>
          {vm.canEdit && (
            <>
              <button
                type="button"
                className="btn"
                data-tooltip="Muestra u oculta el panel lateral derecho de configuración"
                onClick={() => vm.setSidebarCollapsed((prev) => !prev)}
              >
                {vm.sidebarCollapsed ? 'Mostrar panel' : 'Ocultar panel'}
              </button>
              <button
                type="button"
                className="btn"
                onClick={vm.createNewBlankPost}
              >
                {vm.activeSiteType === 'landing' ? '+ Nueva Página' : '+ Nuevo Artículo'}
              </button>
              <button
                type="button"
                className="btn"
                onClick={vm.saveNow}
              >
                Guardar
              </button>
            </>
          )}
          <button
            type="button"
            className="btn"
            onClick={() => void vm.refreshRealPreview(vm.canEdit)}
          >
            {vm.canEdit ? 'Preview SSG' : 'Recargar Preview'}
          </button>
          {vm.canEdit && (
            <button
              type="button"
              className="btn btn-primary"
              data-tooltip="Guarda y dispara publicacion en cms-core-api"
              onClick={() => void vm.publishPost()}
            >
              Publicar
            </button>
          )}
        </div>
      </header>

      <div
        style={{
          display: 'flex',
          gap: '16px',
          alignItems: 'center',
          flexWrap: 'wrap',
          padding: '8px 16px',
          background: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border-subtle)',
          fontSize: '0.82rem',
          color: 'var(--text-secondary)',
        }}
      >
        <span>
          <strong>Metricas Documento (Fuente: Beacon First-Party):</strong>{' '}
          {vm.docMetrics
            ? `${vm.docMetrics.views_total} vistas · ${vm.docMetrics.unique_visitors} visitantes · ${vm.docMetrics.sessions_total} sesiones · ${vm.docMetrics.avg_dwell_time_sec}s permanencia`
            : 'Sin lecturas registradas aun'}
        </span>
        <span>
          <strong>Revisiones:</strong> {vm.revisions.length}
          {vm.revisions[0] ? ` (v${vm.revisions[0].version})` : ''}
        </span>
        {vm.activeSiteId && (
          <Link to={`/sites/${vm.activeSiteId}/deployments`}>Ver despliegues</Link>
        )}
      </div>

      <main
        className={`workspace ${!vm.canEdit || vm.sidebarCollapsed ? 'sidebar-collapsed' : ''}`}
        data-view={vm.canEdit ? vm.viewMode : 'preview'}
      >
        <div className="panes">
          {vm.canEdit && (
            <EditorPane
              doc={vm.doc}
              siteType={vm.activeSiteType}
              focusedBlockId={vm.focusedBlockId}
              draggedBlockId={vm.draggedBlockId}
              dropHint={vm.dropHint}
              onFocusHandled={() => vm.setFocusedBlockId(null)}
              onUpdateDoc={vm.updateDoc}
              onSetCoverUrl={vm.setCoverImageUrl}
              onUploadCoverFile={vm.uploadCoverFile}
              onClearCoverImage={vm.clearCoverImage}
              onDeleteCoverSection={vm.deleteCoverSection}
              onRestoreCoverSection={vm.restoreCoverSection}
              onAddBlock={vm.addBlock}
              onUpdateBlock={vm.updateBlock}
              onMoveBlock={vm.moveBlock}
              onDuplicateBlock={vm.duplicateBlock}
              onDeleteBlock={vm.deleteBlock}
              onSetDraggedBlockId={vm.setDraggedBlockId}
              onSetDropHint={vm.setDropHint}
              onReorderByDrop={vm.reorderBlockByDrop}
              onAddImageSlot={vm.addImageSlot}
              onUpdateImageSlot={vm.updateImageSlot}
              onRemoveImageSlot={vm.removeImageSlot}
              onUploadImageFile={handleUploadImageSlotFile}
              onNotify={onNotify}
            />
          )}

          <PreviewPane
            doc={vm.doc}
            canEdit={vm.canEdit}
            siteType={vm.activeSiteType}
            stats={vm.stats}
            headings={vm.headings}
            viewMode={vm.canEdit ? vm.viewMode : 'preview'}
            vpPreset={vm.vpPreset}
            vpWidth={vm.vpWidth}
            vpHeight={vm.vpHeight}
            onVpPresetChange={vm.applyVpPreset}
            onVpWidthChange={vm.setVpWidth}
            onVpHeightChange={vm.setVpHeight}
            onVpReset={vm.resetVpPreset}
            onUpdateDoc={vm.updateDoc}
            onUpdateBlock={vm.updateBlock}
            onUpdateImageSlot={vm.updateImageSlot}
            onNotify={onNotify}
            previewSourceMode={vm.canEdit ? vm.previewSourceMode : 'ssg'}
            onPreviewSourceModeChange={(mode) => {
              if (!vm.canEdit && mode === 'live') return;
              vm.setPreviewSourceMode(mode);
            }}
            realPreviewHtml={vm.realPreviewHtml}
            realPreviewLoading={vm.realPreviewLoading}
            realPreviewMeta={vm.realPreviewMeta}
            onRefreshRealPreview={() => void vm.refreshRealPreview(vm.canEdit)}
            activeTemplate={
              vm.templates.find((t) => !t.archived && t.targetBlogId === vm.activeSiteId) || null
            }
          />
        </div>

        {vm.canEdit && (
          <InspectorSidebar
            doc={vm.doc}
            siteType={vm.activeSiteType}
            canEdit={vm.canEdit}
            stats={vm.stats}
            headings={vm.headings}
            sidebarTab={vm.sidebarTab}
            allProseFonts={vm.allProseFonts}
            allCodeFonts={vm.allCodeFonts}
            templates={vm.templates}
            activeSiteId={vm.activeSiteId}
            onApplyTemplate={(templateId) => void vm.applyTemplateToSite(templateId)}
            onTabChange={vm.setSidebarTab}
            onCloseSidebar={() => vm.setSidebarCollapsed(true)}
            onUpdateDoc={vm.updateDoc}
            onAddTag={vm.addTag}
            onRemoveTag={vm.removeTag}
            onNewBlankPost={vm.createNewBlankPost}
            onResetSamplePost={vm.resetSamplePost}
            onUpdateTypography={vm.updateTypography}
            onImportGoogleFont={vm.importGoogleFont}
            onImportLocalFontFile={vm.importLocalFontFile}
            onRemoveCustomFont={vm.removeCustomFont}
            onJumpToBlock={(blockId) => vm.setFocusedBlockId(blockId)}
          />
        )}
      </main>

      <ExportModal
        isOpen={vm.exportModalOpen}
        exportMode={vm.exportMode}
        exportContent={vm.exportContent}
        onModeChange={vm.setExportMode}
        onCopy={vm.copyExport}
        onDownload={vm.downloadExport}
        onClose={() => vm.setExportModalOpen(false)}
      />
    </>
  );
}
