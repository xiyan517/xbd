import { backgroundImageSet1x2x } from './imageSetCss'
import { publicHomeAssetUrl } from './publicHomeAssetUrl'

/** 顶栏告警铃铛（蓝湖 Group_389）；尺寸见 var.css --tool-header-warning-icon-size */
export const headerWarningIconStyle: Record<string, string> = {
  boxSizing: 'border-box',
  borderRadius: '0',
  border: 'none',
  outline: 'none',
  backgroundColor: 'transparent',
  backgroundImage: backgroundImageSet1x2x(
    publicHomeAssetUrl('Group_389.png'),
    publicHomeAssetUrl('Group_389@2x.png')
  ),
  backgroundRepeat: 'no-repeat',
  backgroundPosition: 'center',
  backgroundSize: 'contain'
}
