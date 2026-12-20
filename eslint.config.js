import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist', 'node_modules', '_to_delete', '.worktrees', 'vault', 'src/versions/v0.3', 'src/versions/v0.4', 'src/versions/v2'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx,js}'],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // Game code uses loose types on purpose (tsconfig strict: false).
      '@typescript-eslint/no-explicit-any': 'warn',
      // React Compiler-style rules: existing v0.5 patterns; fix in a follow-up, then set back to error.
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/refs': 'warn',
      'react-hooks/purity': 'warn',
    },
  },
  {
    files: ['**/*.test.ts'],
    rules: { '@typescript-eslint/ban-ts-comment': 'off' },
  },
)
