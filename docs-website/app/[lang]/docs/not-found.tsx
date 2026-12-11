import { DocsPage } from 'fumadocs-ui/layouts/docs/page';
import { NotFound } from '@/components/not-found';

/**
 * 文档区里找不到页面时的 404：留在文档布局里，侧边栏还在。
 * 文档页调用 notFound() 落到这里，响应状态是 404，Next.js 会给页面加上 noindex。
 */
export default function DocsNotFound() {
  return (
    <DocsPage>
      <NotFound />
    </DocsPage>
  );
}
