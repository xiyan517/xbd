/**
 * 首页顶栏等静态图放在 public/home/，构建后路径为 {BASE_URL}home/xxx.png（不经 Vite hash）。
 */
export function publicHomeAssetUrl(fileName: string): string {
  const base = import.meta.env.BASE_URL || '/'
  const normalized = base.endsWith('/') ? base : `${base}/`
  return `${normalized}home/${fileName}`
}
