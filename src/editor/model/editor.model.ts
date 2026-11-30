export type PostStatus = 'draft' | 'review' | 'published';

export type EditorViewMode = 'split' | 'preview';

export type SidebarTab = 'publish' | 'typography' | 'seo' | 'toc';

export type ExportMode = 'md' | 'json';

export type BlockType =
  | 'paragraph'
  | 'h2'
  | 'h3'
  | 'code'
  | 'callout'
  | 'list'
  | 'quote'
  | 'image'
  | 'divider'
  | 'hero'
  | 'features'
  | 'stats'
  | 'cta'
  | 'faq'
  | 'contact';

export interface LandingBlockItem {
  title: string;
  description: string;
  badge?: string;
}

export type CalloutVariant = 'info' | 'tip' | 'warning' | 'danger';

export type ImageAnchor =
  | 'center'
  | 'inline-left'
  | 'inline-right'
  | 'float-left'
  | 'float-right'
  | 'full';

export type FontTarget = 'prose' | 'code';

export type FontSourceType = 'google' | 'file';

export interface FontOption {
  label: string;
  value: string;
}

export interface CustomFontItem {
  id: string;
  name: string;
  target: FontTarget;
  sourceType: FontSourceType;
  value: string;
}

export interface TypographySettings {
  headingFont: string;
  bodyFont: string;
  codeFont: string;
  fontSize: number;
  lineHeight: number;
  customFonts: CustomFontItem[];
}

export interface ImageSlot {
  id: string;
  url: string;
  alt: string;
  caption: string;
  width: number;
  anchor: ImageAnchor;
}

export interface EditorBlock {
  id: string;
  type: BlockType;
  text?: string;
  ordered?: boolean;
  language?: string;
  filename?: string;
  highlightLines?: string;
  showLineNumbers?: boolean;
  caption?: string;
  code?: string;
  variant?: CalloutVariant;
  title?: string;
  cite?: string;
  images?: ImageSlot[];
  ctaLabel?: string;
  ctaUrl?: string;
  secondaryLabel?: string;
  secondaryUrl?: string;
  landingItems?: LandingBlockItem[];
}

export interface PostDocument {
  id?: string;
  siteId?: string;
  title: string;
  excerpt: string;
  coverEnabled: boolean;
  coverImage: string;
  status: PostStatus;
  slug: string;
  category: string;
  tags: string[];
  author: string;
  date: string;
  seoTitle: string;
  seoDesc: string;
  showToc: boolean;
  typography: TypographySettings;
  blocks: EditorBlock[];
  ssgPageId?: string | null;
  lastArtifactSha256?: string | null;
  publishedAt?: string | null;
  updatedAt?: string | null;
}

export interface DocumentApiRecord {
  id: string;
  site_id: string;
  slug: string;
  title: string | null;
  excerpt: string | null;
  cover_image: string | null;
  status: PostStatus | string;
  category: string | null;
  tags: string[] | null;
  author_name: string | null;
  seo_title: string | null;
  seo_desc: string | null;
  show_toc: boolean;
  typography: Partial<TypographySettings> | null;
  blocks_json: EditorBlock[] | { blocks?: EditorBlock[] } | null;
  ssg_page_id: string | null;
  last_artifact_sha256: string | null;
  published_at: string | null;
  updated_at: string;
}

export interface DocumentRevisionRecord {
  id: string;
  document_id: string;
  version: number;
  slug: string;
  title: string | null;
  excerpt: string | null;
  status: string;
  seo_title: string | null;
  seo_desc: string | null;
  change_summary: string | null;
  created_at: string;
}

export interface DocumentStats {
  words: number;
  readTime: number;
  codeBlocks: number;
  totalBlocks: number;
}
