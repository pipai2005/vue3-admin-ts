import js from '@eslint/js'
import globals from 'globals'
import vue from 'eslint-plugin-vue'
import vueParser from 'vue-eslint-parser'
import tseslint from 'typescript-eslint'
import prettier from 'eslint-config-prettier'

export default tseslint.config(
  // 1. 全局忽略：生成物、依赖、工具自动生成的文件
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'public/mockServiceWorker.js',
      'src/types/auto-imports.d.ts',
      'src/types/components.d.ts',
    ],
  },

  // 2. JS 官方推荐规则
  js.configs.recommended,

  // 3. TypeScript 推荐规则
  ...tseslint.configs.recommended,

  // 4. Vue 推荐规则（flat config 版本）
  ...vue.configs['flat/recommended'],

  // 5. .vue 文件专用解析器：
  //    主解析器用 vue-eslint-parser 解析 <template>，
  //    再通过 parserOptions.parser 把 <script lang="ts"> 交给 TS 解析器。
  //    顺序必须在 vue 规则之后，才会覆盖它的默认解析配置。
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: {
        parser: tseslint.parser,
        sourceType: 'module',
        ecmaVersion: 'latest',
      },
    },
  },

  // 6. 全局环境与自定义规则
  {
    files: ['**/*.{js,mjs,cjs,ts,vue}'],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      // tsconfig.app.json 已开启 noUnusedLocals / noUnusedParameters，
      // 关掉 ESLint 的同名规则，避免同一问题报两次。
      '@typescript-eslint/no-unused-vars': 'off',

      // 允许单单词组件名（Chart.vue / Login.vue 这类），
      // 官方推荐规则默认禁止，但中后台项目里很常见。
      'vue/multi-word-component-names': 'off',
    },
  },

  // 7. 必须放最后：关闭所有与 Prettier 冲突的格式规则。
  //    放前面会被上面的规则覆盖，导致 ESLint 和 Prettier 打架。
  prettier,
)
