import { backgroundImageSet1x2x } from './imageSetCss'
import { publicHomeAssetUrl } from './publicHomeAssetUrl'

/** 顶栏整图（classic 下由布局层铺满视口宽度，见 useRenderLayout） */
export const headerStripBackgroundStyle: Record<string, string> = {
  backgroundColor: 'transparent',
  backgroundImage: backgroundImageSet1x2x(
    publicHomeAssetUrl('Rectangle2.png'),
    publicHomeAssetUrl('Rectangle2@2x.png')
  ),
  backgroundSize: '100% 100%',
  backgroundRepeat: 'no-repeat',
  backgroundPosition: 'center top'
}
