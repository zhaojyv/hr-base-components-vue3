import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import dts from 'vite-plugin-dts'
import path from 'node:path'

export default defineConfig({
	plugins: [
		vue(),
		dts({
			tsconfigPath: './tsconfig.json',
			rollupTypes: false,
			// tsconfig 同时包含 playground 供类型检查，声明产物需限定在 src 下输出，
			// 否则 entryRoot 会推断为仓库根，产出 dist/src/... 与 package.json 的 types 路径不一致
			entryRoot: 'src',
			include: ['src/**/*.ts', 'src/**/*.vue']
		})
	],
	resolve: {
		alias: {
			'@': path.resolve(import.meta.dirname, 'src')
		}
	},
	css: {
		preprocessorOptions: {
			scss: {
				api: 'modern-compiler',
				additionalData: '@use "@/assets/scss/var" as *;'
			}
		}
	},
	server: {
		port: 9014,
		// playground 位于子目录，fs.allow 需为仓库根绝对路径，否则 root=playground 时会解析到 playground 自身
		fs: { allow: [path.resolve(import.meta.dirname)] }
	},
	build: {
		lib: {
			entry: path.resolve(import.meta.dirname, 'src/index.ts'),
			name: 'BaseComponentsVue3',
			fileName: (format) => (format === 'es' ? 'base-components-vue3.js' : 'base-components-vue3.umd.cjs'),
			// Vite 8 在 fileName 为函数时，CSS 产物默认回退为包名（base-components-vue3.css），
			// 这里显式指定以维持 package.json style/exports 引用的 style.css 契约
			cssFileName: 'style'
		},
		rollupOptions: {
			external: ['vue', 'element-plus', '@element-plus/icons-vue', 'dayjs'],
			output: {
				exports: 'named',
				globals: {
					vue: 'Vue',
					'element-plus': 'ElementPlus',
					'@element-plus/icons-vue': 'ElementPlusIconsVue',
					dayjs: 'dayjs'
				}
			}
		},
		// 组件引用的 png 全部内联为 base64，避免产物携带散落资源文件
		assetsInlineLimit: 100000
	}
})
