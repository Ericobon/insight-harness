// Catálogo (bundles.yaml): leitura, detecção de stack e resolução do que instalar.
import path from 'node:path';
import { parse } from 'yaml';
import { exists, readText, walk, wildcardToRegex } from './fsutil.mjs';

export function loadCatalog(harnessRoot) {
  const file = path.join(harnessRoot, 'bundles.yaml');
  const data = parse(readText(file));
  if (!data?.bundles) throw new Error(`bundles.yaml sem a chave "bundles": ${file}`);
  return { harnessRepo: data.harness_repo, bundles: data.bundles, renamed: data.renamed ?? {} };
}

const DEP_FILES = /(^|\/)(package\.json|requirements[^/]*\.txt|pyproject\.toml)$/i;

/** Nomes de dependências declaradas no projeto (package.json, requirements, pyproject). */
export function collectDeps(projectDir, paths) {
  const deps = new Set();
  for (const rel of paths.filter((p) => DEP_FILES.test(p))) {
    const text = readText(path.join(projectDir, rel));
    if (rel.endsWith('package.json')) {
      try {
        const pkg = JSON.parse(text);
        for (const k of ['dependencies', 'devDependencies', 'peerDependencies']) {
          Object.keys(pkg[k] ?? {}).forEach((d) => deps.add(d.toLowerCase()));
        }
      } catch { /* package.json inválido: ignora */ }
    } else {
      // requirements.txt / pyproject.toml: nome do pacote no início do item
      for (const m of text.matchAll(/^\s*["']?([A-Za-z0-9_.-]+)(?=[\s<>=~!;\[",']|$)/gm)) {
        deps.add(m[1].toLowerCase());
      }
    }
  }
  return deps;
}

/**
 * Bundles sugeridos para o projeto, com o motivo.
 * @returns {{bundle: string, reasons: string[]}[]}
 */
export function detectBundles(projectDir, catalog) {
  const paths = walk(projectDir, 3);
  const basenames = paths.map((p) => [p, p.split('/').pop()]);
  const deps = collectDeps(projectDir, paths);

  return Object.entries(catalog.bundles).flatMap(([name, b]) => {
    if (b.always) return [{ bundle: name, reasons: ['sempre incluído'] }];
    const reasons = [];
    for (const pattern of b.detect?.files ?? []) {
      const re = wildcardToRegex(pattern);
      const hit = basenames.find(([, base]) => re.test(base));
      if (hit) reasons.push(`arquivo ${hit[0]}`);
    }
    for (const dep of b.detect?.deps ?? []) {
      if (deps.has(dep.toLowerCase())) reasons.push(`dependência ${dep}`);
    }
    return reasons.length ? [{ bundle: name, reasons }] : [];
  });
}

/** Junta skills locais, externas e agentes dos bundles escolhidos. */
export function resolveBundles(catalog, bundleNames) {
  const unknown = bundleNames.filter((n) => !catalog.bundles[n]);
  if (unknown.length) throw new Error(`bundle inexistente: ${unknown.join(', ')}`);

  const skills = new Set();
  const agents = new Set();
  const external = [];
  for (const name of bundleNames) {
    const b = catalog.bundles[name];
    (b.skills ?? []).forEach((s) => skills.add(s));
    (b.agents ?? []).forEach((a) => agents.add(a));
    (b.external ?? []).forEach((e) => external.push(e));
  }
  return { skills: [...skills], agents: [...agents], external };
}

export function alwaysBundles(catalog) {
  return Object.entries(catalog.bundles).filter(([, b]) => b.always).map(([n]) => n);
}

export const harnessHasSkill = (harnessRoot, name) =>
  exists(path.join(harnessRoot, 'skills', name, 'SKILL.md'));
