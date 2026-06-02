/** 蓝湖常见导出：同名 1x + @2x，用于 background-image；前置 url() 作不支持 image-set 时的回退 */
export function backgroundImageSet1x2x(url1x: string, url2x: string): string {
  return `url(${url1x}), -webkit-image-set(url(${url1x}) 1x, url(${url2x}) 2x), image-set(url(${url1x}) 1x, url(${url2x}) 2x)`
}
