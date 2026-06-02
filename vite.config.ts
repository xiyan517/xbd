import { resolve } from 'path'
import { loadEnv } from 'vite'
import type { UserConfig, ConfigEnv } from 'vite'
import Vue from '@vitejs/plugin-vue'
import VueJsx from '@vitejs/plugin-vue-jsx'
import progress from 'vite-plugin-progress'
import EslintPlugin from 'vite-plugin-eslint'
import { ViteEjsPlugin } from "vite-plugin-ejs"
import PurgeIcons from 'vite-plugin-purge-icons'
import VueI18nPlugin from "@intlify/unplugin-vue-i18n/vite"
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons'
import { createStyleImportPlugin, ElementPlusResolve } from 'vite-plugin-style-import'
import UnoCSS from 'unocss/vite'
import { visualizer } from 'rollup-plugin-visualizer'
import AutoImport from "unplugin-auto-import/vite"
import { univerPlugin } from '@univerjs/vite-plugin'
// https://vitejs.dev/config/
const root = process.cwd()

function pathResolve(dir: string) {
  return resolve(root, '.', dir)
}

export default ({ command, mode }: ConfigEnv): UserConfig => {
  let env = {} as any
  const isBuild = command === 'build'
  if (!isBuild) {
    env = loadEnv((process.argv[3] === '--mode' ? process.argv[4] : process.argv[3]), root)
  } else {
    env = loadEnv(mode, root)
  }
  return {
    base: env.VITE_BASE_PATH,
    plugins: [
      Vue({
        script: {
          // 开启defineModel
          defineModel: true
        }
      }),
      AutoImport({
        imports: ["vue", "vue-router", "pinia"], //自动引入vue的ref、toRefs、onmounted等，无需在页面中再次引入
      }),
      univerPlugin(),// univer
      VueJsx(),
      progress(),
      env.VITE_USE_ALL_ELEMENT_PLUS_STYLE === 'false'
        ? createStyleImportPlugin({
          resolves: [ElementPlusResolve()],
          libs: [
            {
              libraryName: 'element-plus',
              esModule: true,
              resolveStyle: (name) => {
                if (name === 'click-outside') {
                  return ''
                }
                return `element-plus/es/components/${name.replace(/^el-/, '')}/style/css`
              }
            }
          ]
        })
        : undefined,
      EslintPlugin({
        cache: false,
        include: ['src/**/*.vue', 'src/**/*.ts', 'src/**/*.tsx'] // 检查的文件
      }),
      VueI18nPlugin({
        runtimeOnly: true,
        compositionOnly: true,
        include: [resolve(__dirname, 'src/locales/**')]
      }),
      createSvgIconsPlugin({
        iconDirs: [pathResolve('src/assets/svgs')],
        symbolId: 'icon-[dir]-[name]',
        svgoOptions: true
      }),
      PurgeIcons(),
      ViteEjsPlugin({
        title: env.VITE_APP_TITLE
      }),
      UnoCSS(),
      // sveltekit(),
    ],

    css: {
      preprocessorOptions: {
        less: {
          additionalData: '@import "./src/styles/variables.module.less";',
          javascriptEnabled: true
        }
      }
    },
    resolve: {
      extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json', '.less', '.css'],
      alias: [
        {
          find: 'vue-i18n',
          replacement: 'vue-i18n/dist/vue-i18n.cjs.js'
        },
        {
          find: /\@\//,
          replacement: `${pathResolve('src')}/`
        },
        // @vue-office 系列包 main 指向不存在的 lib/index.js，实际入口在 lib/v3/
        // CSS 文件路径别名，将 lib/index.css 映射到 lib/v3/index.css
        { find: '@vue-office/docx/lib/index.css', replacement: pathResolve('node_modules/@vue-office/docx/lib/v3/index.css') },
        { find: '@vue-office/excel/lib/index.css', replacement: pathResolve('node_modules/@vue-office/excel/lib/v3/index.css') },
        { find: '@vue-office/pdf/lib/index.css', replacement: pathResolve('node_modules/@vue-office/pdf/lib/v3/index.css') },
        { find: '@vue-office/pptx/lib/index.css', replacement: pathResolve('node_modules/@vue-office/pptx/lib/v3/index.css') },
        // JS 模块别名
        { find: '@vue-office/docx', replacement: pathResolve('node_modules/@vue-office/docx/lib/v3/index.js') },
        { find: '@vue-office/excel', replacement: pathResolve('node_modules/@vue-office/excel/lib/v3/index.js') },
        { find: '@vue-office/pdf', replacement: pathResolve('node_modules/@vue-office/pdf/lib/v3/index.js') },
        { find: '@vue-office/pptx', replacement: pathResolve('node_modules/@vue-office/pptx/lib/v3/index.js') }
      ]
    },
    esbuild: {
      pure: env.VITE_DROP_CONSOLE === 'true' ? ['console.log'] : undefined,
      drop: env.VITE_DROP_DEBUGGER === 'true' ? ['debugger'] : undefined
    },
    build: {
      target: 'es2015',
      outDir: env.VITE_OUT_DIR || 'dist',
      sourcemap: env.VITE_SOURCEMAP === 'true',
      // brotliSize: false,
      rollupOptions: {
        input: resolve(root, 'index.html'), // 使用绝对路径，避免路径解析问题
        plugins: env.VITE_USE_BUNDLE_ANALYZER === 'true' ? [visualizer()] : undefined,
        // 拆包
        output: {
          // element-plus 依赖 vue，且部分 vue 生态代码会反向引用 element-plus；
          // 拆成独立 chunk 会在生产环境形成循环依赖，导致 "Cannot access 're' before initialization"
          manualChunks: {
            'vue-chunks': ['vue', 'vue-router', 'pinia', 'vue-i18n', 'element-plus'],
            'wang-editor': ['@wangeditor/editor', '@wangeditor/editor-for-vue']
          }
        }
      },
      cssCodeSplit: !(env.VITE_USE_CSS_SPLIT === 'false')
    },
    server: {
      port: 3005,
      proxy: {
        // 选项写法
        '/api': {
          target: 'http://127.0.0.1:7290',
          changeOrigin: true,
          rewrite: path => path.replace(/^\/api/, '')
        }
      },
      hmr: {
        overlay: false
      },
      host: '0.0.0.0'
    },
    optimizeDeps: {
      entries: ['index.html'], // 仅从 index.html 扫描依赖，避免包含 stats.html、dist-pro 等
      include: [
        'vue',
        'vue-router',
        'vue-types',
        'element-plus/es/locale/lang/zh-cn',
        'element-plus/es/locale/lang/en',
        '@iconify/iconify',
        '@vueuse/core',
        'axios',
        'qs',
        '@zxcvbn-ts/core',
        'dayjs',
        'xgplayer'
      ]
    }
  }
}