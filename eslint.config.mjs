import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Components taken from the free React Bits registry (see README, Credits). They keep the
  // latest props in a ref during render so their animation loops read fresh values without
  // restarting; that is intended there, so these two hook rules are off for those files only.
  {
    files: [
      'src/components/react-bits/{animated-content,blur-text,click-spark,counter,dark-veil,glare-hover,gradual-blur,logo-loop,pill-nav,rotating-text,scroll-reveal,scroll-stack,shiny-text,spotlight-card,star-border,tilted-card}.tsx',
    ],
    rules: {
      'react-hooks/refs': 'off',
      'react-hooks/set-state-in-effect': 'off',
      '@next/next/no-img-element': 'off',
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
  ]),
])

export default eslintConfig
