import { backgroundImageSet1x2x } from './imageSetCss'
import { publicHomeAssetUrl } from './publicHomeAssetUrl'

/** 顶栏「全屏 / 放大」图标（蓝湖 Icon 16×15 反白）；尺寸见 var.css --tool-header-screenfull-icon-* */
export const headerScreenfullIconStyle: Record<string, string> = {
  boxSizing: 'border-box',
  borderRadius: '0',
  border: 'none',
  outline: 'none',
  backgroundColor: 'transparent',
  backgroundImage: backgroundImageSet1x2x(
    publicHomeAssetUrl('Icon.png'),
    publicHomeAssetUrl('Icon@2x.png')
  ),
  backgroundRepeat: 'no-repeat',
  backgroundPosition: 'center',
  backgroundSize: 'contain'
}
