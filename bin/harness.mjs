#!/usr/bin/env node
// harness — CLI do insight-harness (Claude Code + Codex).
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const HARNESS_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const HELP = `
harness — instala e mantém o insight-harness num projeto (Claude Code + Codex)

  harness init   [projeto] [opções]  detecta a stack, sugere bundles e instala
  harness update [projeto] [opções]  atualiza guard/sync/agentes (Claude + Codex) e skills
                                     sem pisar em edição local; migra hooks PowerShell → Node
  harness doctor [projeto]           diagnostica o projeto (exit 1 se houver erro)
  harness list                       mostra bundles, skills, agentes e o que cada um detecta

Opções:
  --bundles a,b       bundles a instalar (sem isso: interativo, ou os detectados com --yes)
  --skills a,b        skills extras do harness, além dos bundles
  --agents a,b        agentes extras do harness
  --name X            nome do projeto (padrão: nome da pasta)
  --stack "..."       stack, para os templates
  --gcp-project X     projeto GCP, para os templates
  --source <repo|dir> origem das skills (padrão: harness_repo do bundles.yaml; use o caminho
                      local para testar skill ainda não publicada)
  --no-skills         não instala/atualiza skills
  --ci                (init) cria .github/workflows/harness-doctor.yml (doctor em todo PR)
  --yes, -y           sem perguntas (usa os bundles detectados)
  --force             substitui arquivos existentes/editados (revise o diff depois!)
  --dry-run           mostra o que faria, sem gravar
`;

function parse(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      bundles: { type: 'string' },
      skills: { type: 'string' },
      agents: { type: 'string' },
      name: { type: 'string' },
      stack: { type: 'string' },
      'gcp-project': { type: 'string' },
      source: { type: 'string' },
      'no-skills': { type: 'boolean' },
      ci: { type: 'boolean' },
      yes: { type: 'boolean', short: 'y' },
      force: { type: 'boolean' },
      'dry-run': { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  const [command, target] = positionals;
  return {
    command,
    projectDir: path.resolve(target ?? '.'),
    opts: {
      ...values,
      gcpProject: values['gcp-project'],
      noSkills: values['no-skills'] ?? false,
      dryRun: values['dry-run'] ?? false,
      force: values.force ?? false,
    },
  };
}

async function main() {
  if (!existsSync(path.join(HARNESS_ROOT, 'node_modules', 'yaml'))) {
    console.error(`Dependências ausentes. Rode uma vez:  npm install --prefix "${HARNESS_ROOT}"`);
    return 1;
  }
  const { cmdDoctor, cmdInit, cmdList, cmdUpdate } = await import('../lib/commands.mjs');
  const { command, projectDir, opts } = parse(process.argv.slice(2));

  if (opts.help || !command) { console.log(HELP); return 0; }
  const commands = {
    init: () => cmdInit(HARNESS_ROOT, projectDir, opts),
    update: () => cmdUpdate(HARNESS_ROOT, projectDir, opts),
    doctor: () => cmdDoctor(HARNESS_ROOT, projectDir),
    list: () => cmdList(HARNESS_ROOT),
  };
  if (!commands[command]) {
    console.error(`Comando desconhecido: ${command}\n${HELP}`);
    return 1;
  }
  if (projectDir === HARNESS_ROOT && command !== 'list') {
    console.error('Alvo é o próprio insight-harness. Rode dentro do projeto ou passe o caminho dele.');
    return 1;
  }
  return commands[command]();
}

main().then((code) => { process.exitCode = code; }).catch((err) => {
  console.error(`harness: ${err.message}`);
  process.exitCode = 1;
});
