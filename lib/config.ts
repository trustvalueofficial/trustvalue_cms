/**
 * CMS Configuration & Environment Endpoints
 *
 * Environments:
 * - Production:
 *     CMS: https://trustcms.cloud.run
 *     Site: https://trustvalue.ai
 * - Local Development:
 *     CMS: http://localhost:3001
 *     Site: http://localhost:3000
 */

const isProduction = process.env.NODE_ENV === "production";

export const FRONTEND_URL =
  process.env.FRONTEND_URL ||
  process.env.NEXT_PUBLIC_FRONTEND_URL ||
  (isProduction ? "https://trustvalue.ai" : "http://localhost:3000");

export const CMS_URL =
  process.env.CMS_URL ||
  process.env.NEXT_PUBLIC_CMS_URL ||
  (isProduction ? "https://trustcms.cloud.run" : "http://localhost:3001");

export const CMS_CONFIG = {
  isProduction,
  cmsUrl: CMS_URL,
  frontendUrl: FRONTEND_URL,
  endpoints: {
    revalidate: `${FRONTEND_URL}/api/revalidate`,
    liveBlog: (slug: string) => `${FRONTEND_URL}/blog/${encodeURIComponent(slug)}`,
    liveStorefront: FRONTEND_URL,
  },
} as const;

export default CMS_CONFIG;

