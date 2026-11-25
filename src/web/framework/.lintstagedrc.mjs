// Function-form config, not a plain glob map - needed because storybook/ is a separate pnpm
// workspace project (see pnpm-workspace.yaml) with its own eslint.config.js, and ESLint's flat
// config is not hierarchical: only one config file loads per invocation (the nearest one found
// walking up from cwd), so `storybook/eslint.config.js` never applies during a root-level
// `eslint .` run without an explicit `--config`. A plain glob key here can select storybook files
// but can't route them to a different linter - only a function task can. See
// docs/decisions/storybook-in-repo-isolated-subpackage.md for why storybook/ is a separate
// project in the first place.
const isStorybookFile = (file) => file.split(/[/\\]/).includes('storybook')

export default {
  '*.{ts,tsx}': (files) => {
    const rootFiles = files.filter((file) => !isStorybookFile(file))
    const storybookFiles = files.filter(isStorybookFile)
    const commands = []
    if (rootFiles.length > 0) {
      commands.push(`eslint --fix ${rootFiles.join(' ')}`)
    }
    if (storybookFiles.length > 0) {
      commands.push(`eslint --fix --config storybook/eslint.config.js ${storybookFiles.join(' ')}`)
    }
    return commands
  },
  '*.{ts,tsx,js,json,css,md}': ['prettier --write'],
}
