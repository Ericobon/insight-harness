// Utilitários de arquivo do CLI harness. Sem dependências externas.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const IGNORED_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.turbo', 'out', '.venv', 'venv', '__pycache__']);

export const exists = (p) => fs.existsSync(p);

export function readText(p) {
  return fs.readFileSync(p, 'utf8').replace(/^﻿/, '');
}

/** Grava UTF-8 sem BOM, criando a pasta. */
export function writeText(p, content) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content, 'utf8');
}

export function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

/** Hash do conteúdo, ignorando diferença de quebra de linha (CRLF x LF) e BOM. */
export function fileHash(p) {
  return sha256(readText(p).replace(/\r\n/g, '\n'));
}

/** Hash de uma pasta inteira (caminho relativo + conteúdo), estável entre SOs. */
export function dirHash(dir) {
  const parts = listFiles(dir)
    .sort()
    .map((rel) => `${rel}=${fileHash(path.join(dir, rel))}`);
  return sha256(parts.join('|'));
}

/** Arquivos (relativos, com "/") de uma pasta, recursivo. */
export function listFiles(dir, base = dir) {
  if (!exists(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return listFiles(full, base);
    return [path.relative(base, full).split(path.sep).join('/')];
  });
}

/** Subpastas imediatas (nomes). */
export function listDirs(dir) {
  if (!exists(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() || e.isSymbolicLink())
    .map((e) => e.name);
}

/** true se for symlink/junction (no Windows, junction aparece como symlink no lstat). */
export function isLink(p) {
  try { return fs.lstatSync(p).isSymbolicLink(); } catch { return false; }
}

/** Converte padrão simples com * em RegExp (case-insensitive). */
export function wildcardToRegex(pattern) {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${escaped}$`, 'i');
}

/**
 * Caminhos relativos (arquivos e pastas) até `maxDepth` níveis, pulando
 * node_modules/.git/build. Profundidade 0 = só a raiz.
 */
export function walk(root, maxDepth = 3) {
  const out = [];
  const visit = (dir, depth) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (IGNORED_DIRS.has(e.name)) continue;
      const full = path.join(dir, e.name);
      out.push(path.relative(root, full).split(path.sep).join('/'));
      if (e.isDirectory() && depth < maxDepth) visit(full, depth + 1);
    }
  };
  if (exists(root)) visit(root, 0);
  return out;
}

/** Lê o frontmatter YAML simples (chave: valor de 1º nível) de um SKILL.md. */
export function readFrontmatter(p) {
  const m = readText(p).match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const fm = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([a-zA-Z_-]+):\s*(.*)$/);
    if (kv) fm[kv[1]] = kv[2].trim();
  }
  return fm;
}
