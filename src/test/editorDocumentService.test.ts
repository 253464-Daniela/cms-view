import { describe, it, expect, vi, beforeEach } from 'vitest';
import { setStoredTokens, clearStoredTokens } from '@core/service/api-client.service';
import { DeploymentsService } from '@deployments/service/deployments.service';
import { editorDocumentService } from '@editor/service/editor-document.service';

describe('Editor Document Service & Publishing Contracts', () => {
  beforeEach(() => {
    clearStoredTokens();
    setStoredTokens({ accessToken: 'editor-jwt', refreshToken: 'r' });
    vi.restoreAllMocks();
  });

  it('saves via PUT /api/v1/documents/{id}, fetches real SSG preview HTML, and publishes', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.endsWith('/api/v1/documents/doc-1') && init?.method === 'PUT') {
        const body = JSON.parse(String(init.body));
        expect(body.blocks_json).toHaveLength(1);
        return new Response(
          JSON.stringify({
            id: 'doc-1',
            site_id: 'site-1',
            slug: body.slug,
            title: body.title,
            excerpt: null,
            cover_image: null,
            status: 'draft',
            category: 'General',
            tags: [],
            author_name: 'Editor',
            seo_title: body.seo_title,
            seo_desc: body.seo_desc,
            show_toc: true,
            typography: null,
            blocks_json: body.blocks_json,
            ssg_page_id: 'page-9',
            last_artifact_sha256: 'abc123',
            published_at: null,
            updated_at: '2026-11-28T12:00:00Z',
          }),
          { status: 200 },
        );
      }
      if (url.endsWith('/api/v1/documents/doc-1/preview') && init?.method === 'POST') {
        return new Response('<html><head><title>Preview</title></head><body><h1>Hola</h1></body></html>', {
          status: 200,
          headers: {
            'X-SSG-Page-Id': 'page-9',
            'X-Artifact-SHA256': 'sha256-xyz',
          },
        });
      }
      if (url.endsWith('/api/v1/documents/doc-1/publish') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            id: 'dep-1',
            site_id: 'site-1',
            document_id: 'doc-1',
            triggered_by: 'u1',
            provider: 'github_pages',
            ssg_build_id: null,
            github_run_id: null,
            commit_sha: null,
            artifact_sha256: 'sha256-xyz',
            status: 'building',
            deploy_url: null,
            log_summary: null,
            created_at: '2026-11-28T12:00:00Z',
            finished_at: null,
          }),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 404 });
    });

    const draft = {
      ...editorDocumentService.createEmptyPost('site-1', 'Ana'),
      id: 'doc-1',
      title: 'Documento real',
      slug: 'documento-real',
      seoTitle: 'SEO "Title"',
      seoDesc: 'Linea 1\nLinea 2',
    };

    const updated = await editorDocumentService.updateDocument('doc-1', draft);
    expect(updated.id).toBe('doc-1');

    const preview = await editorDocumentService.fetchRealPreview('doc-1', true);
    expect(preview.html).toContain('<h1>Hola</h1>');
    expect(preview.ssgPageId).toBe('page-9');
    expect(preview.artifactSha256).toBe('sha256-xyz');

    const dep = await DeploymentsService.publishDocument('doc-1', { change_summary: 'Deploy' });
    expect(dep.status).toBe('building');
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('escapes seoTitle and seoDesc cleanly in toMarkdown frontmatter and supports all 9 blocks', () => {
    const doc = {
      ...editorDocumentService.createEmptyPost('site-1', 'Editor'),
      title: 'Titulo "Especial"',
      slug: 'titulo-especial',
      seoTitle: 'SEO "Quoted"\nTitle',
      seoDesc: 'Desc line 1\r\nDesc "line 2"',
      blocks: [
        editorDocumentService.createBlock('paragraph'),
        editorDocumentService.createBlock('h2'),
        editorDocumentService.createBlock('h3'),
        editorDocumentService.createBlock('code'),
        editorDocumentService.createBlock('callout'),
        editorDocumentService.createBlock('list'),
        editorDocumentService.createBlock('quote'),
        editorDocumentService.createBlock('image'),
        editorDocumentService.createBlock('divider'),
      ],
    };

    const md = editorDocumentService.toMarkdown(doc);
    expect(md).toContain('seoTitle: "SEO \\"Quoted\\" Title"');
    expect(md).toContain('seoDesc: "Desc line 1 Desc \\"line 2\\""');
    expect(md).toContain('---');
  });
});
