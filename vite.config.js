import { execFileSync } from 'node:child_process';
import { cpSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

function git(...args) {
  try { return execFileSync('git', args, { encoding: 'utf8', windowsHide: true }).trim(); }
  catch { return 'unknown'; }
}

// The dedicated playtest ships the simulator and its licensed runtime models.
// Keep authored terrain comparison data and gallery entry points out of it.
function playtestAssets() {
  let root, output;
  return {
    name: 'firefront-playtest-assets',
    configResolved(config) {
      root = config.root;
      output = resolve(root, config.build.outDir);
    },
    writeBundle() {
      for (const directory of ['camp', 'characters', 'origins', 'rocks', 'woodland', 'comparison/kenney']) {
        cpSync(resolve(root, 'public', directory), resolve(output, directory), { recursive: true });
      }
    },
  };
}

export default defineConfig(({ command, mode }) => ({
  base: mode === 'playtest' ? '/FireFront/assignment-6/' : '/FireFront/',
  publicDir: mode === 'playtest' && command === 'build' ? false : 'public',
  plugins: mode === 'playtest' && command === 'build' ? [playtestAssets()] : [],
  build: { rolldownOptions: { input: ['index.html'] } },
  define: { __BUILD_INFO__: JSON.stringify({ commit: git('rev-parse', 'HEAD'),
    branch: git('branch', '--show-current'),
    uncommitted: mode === 'playtest' ? 'Local v30 playtest snapshot' : git('status', '--short'),
    builtAt: new Date().toISOString(), productionBuild: command === 'build' }) },
}));
