import js from '@eslint/js'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import reactHooks from 'eslint-plugin-react-hooks'
import prettier from 'eslint-config-prettier'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'coverage'] },
  {
    files: ['src/engine/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'react', message: 'src/engine must remain framework-free.' },
            { name: 'react-dom', message: 'src/engine must remain framework-free.' },
          ],
          patterns: [
            {
              group: ['src/store/**', 'src/components/**'],
              message: 'src/engine must not import stores or components.',
            },
          ],
        },
      ],
    },
  },
  jsxA11y.flatConfigs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXOpeningElement[name.name='input']",
          message: 'Inputs are prohibited (EC-I08).',
        },
        {
          selector: "JSXOpeningElement[name.name='textarea']",
          message: 'Textareas are prohibited (EC-I08).',
        },
        {
          selector: "JSXOpeningElement[name.name='select']",
          message: 'Select elements are prohibited (EC-I08).',
        },
        {
          selector: "JSXAttribute[name.name='contentEditable']",
          message: 'Editable content is prohibited (EC-I08).',
        },
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'console',
          property: 'log',
          message: 'Use console.warn or console.error instead of console.log.',
        },
      ],
    },
  },
  prettier,
)
