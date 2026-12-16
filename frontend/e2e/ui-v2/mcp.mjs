import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js');
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)),
  folder = path.join(process.env.SASPEL_UI_EVIDENCE, process.env.VISUAL_RUN);
const pages = {
  sa: 'superadmin',
  admin: 'admin',
  psi: 'psicologo',
  trab: 'trabajador',
  nuevo: 'nuevo-trabajador',
};
const checks = [];
for (const [alias, rolePath] of Object.entries(pages)) {
  const client = new Client({ name: 'saspel-visual', version: '2.0' });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [
      path.join(path.dirname(require.resolve('@playwright/mcp/package.json')), 'cli.js'),
      '--headless',
      '--browser',
      'msedge',
      '--isolated',
      '--init-page',
      path.join(here, 'proxy-mcp.ts'),
      '--output-dir',
      folder,
    ],
    env: { ...process.env },
    stderr: 'pipe',
  });
  await client.connect(transport);
  try {
    const names = (await client.listTools()).tools.map((t) => t.name);
    const call = async (name, args) => {
      const r = await client.callTool({ name, arguments: args });
      if (r.isError)
        throw Error(
          name +
            ' no completado para ' +
            alias +
            ' ' +
            r.content[0]?.text?.split('###')[0]?.slice(0, 150),
        );
      return r;
    };
    const base = process.env.SASPEL_FRONTEND_URL,
      pwd = process.env.VISUAL_PWD + (alias === 'nuevo' ? 'B7!' : '');
    await call('browser_navigate', { url: base + '/login' });
    const run = names.find((n) => n.startsWith('browser_run_code'));
    await call(run, {
      code:
        'async page=>{await page.locator("#email").fill(' +
        JSON.stringify('demo.' + alias + '@saspel.com') +
        ');await page.locator("#password").fill(' +
        JSON.stringify(pwd) +
        ');await page.locator("button[type=submit]").click();await page.waitForURL(' +
        JSON.stringify(base + '/dashboard/' + rolePath) +
        ');await page.waitForLoadState("networkidle");}',
    });
    const snap = await call('browser_snapshot', {});
    const present = snap.content.some((c) => c.type === 'text' && c.text.includes('heading'));
    if (!present) throw Error('Panel sin título ' + alias);
    await call('browser_take_screenshot', {
      type: 'png',
      filename: path.join(folder, 'mcp-' + alias + '.png'),
    });
    checks.push({ rol: rolePath, titulo: present });
  } finally {
    await client.close();
  }
}
fs.writeFileSync(path.join(folder, 'mcp.json'), JSON.stringify(checks, null, 2));
