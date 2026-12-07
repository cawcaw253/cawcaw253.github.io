#!/usr/bin/env node
/**
 * draw.io 다이어그램 렌더러.
 *
 * figures.mjs 의 정의에서 .drawio XML 을 찍고, `${key}` 자리표시자를
 * labels.json 의 로케일별 라벨로 치환한 뒤, draw.io 데스크톱의 헤드리스
 * CLI 로 SVG 를 뽑는다.
 *
 * 산출:
 *   public/diagrams-drawio/<slug>/<figure>[.<locale>].svg
 *   src/generated/diagrams-drawio.json
 *
 * drawio CLI 는 기동이 느리므로(한 번에 수 초) 치환된 파일을 한 디렉터리에
 * 모아 **한 번만** 호출한다. 장마다 띄우면 14회 x 수 초가 된다.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOCS, POST_FIGURES, SITE_FIGURES } from './figures.mjs';
import { setIconTheme } from './build.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..'); // site/
/**
 * draw.io 데스크톱 실행 파일.
 *
 * macOS 에서 `brew install --cask drawio` 로 깔린 경로가 기본값이고,
 * 리눅스(CI)에서는 `DRAWIO_BIN=/usr/bin/drawio` 처럼 환경변수로 준다.
 * draw.io 는 Electron 앱이라 헤드리스 환경에서는 가상 디스플레이가 필요하다
 * (CI 는 `xvfb-run` 으로 감싼다).
 */
const DRAWIO = process.env.DRAWIO_BIN || '/Applications/draw.io.app/Contents/MacOS/draw.io';
const OUT = join(ROOT, 'public', 'diagrams');
const MANIFEST = join(ROOT, 'src', 'generated', 'diagrams.json');
const WORK = join(HERE, '.work');

const LOCALES = ['ko', 'en', 'ja'];
const DEFAULT_LOCALE = 'ko';
const labels = JSON.parse(readFileSync(join(HERE, 'labels.json'), 'utf8'));

/** `${key}` 치환. 빠진 키는 기본 로케일로 폴백하고, 그래도 없으면 알린다. */
function fill(xml, locale) {
  const base = labels[DEFAULT_LOCALE];
  const table = { ...base, ...(labels[locale] ?? {}) };
  const missing = new Set();

  const out = xml.replace(/\$\{(\w+)\}/g, (_, k) => {
    if (table[k] === undefined) {
      missing.add(k);
      return k;
    }
    // XML 속성 안에 들어가므로 이스케이프한다.
    return String(table[k]).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  });

  if (missing.size) console.warn(`  [drawio] 경고: labels.json 에 없는 키 — ${[...missing].join(', ')}`);
  return out;
}

/** SVG 루트에서 치수를 읽는다. drawio 는 px 단위로 쓴다. */
function dimensions(file) {
  const head = readFileSync(file, 'utf8').slice(0, 1200);
  const w = /<svg[^>]*\swidth="([\d.]+)px"/.exec(head);
  const h = /<svg[^>]*\sheight="([\d.]+)px"/.exec(head);
  if (w && h) return { width: Math.round(+w[1]), height: Math.round(+h[1]) };
  const vb = /viewBox="[\d.\-]+ [\d.\-]+ ([\d.]+) ([\d.]+)"/.exec(head);
  if (vb) return { width: Math.round(+vb[1]), height: Math.round(+vb[2]) };
  return { width: 900, height: 500 };
}

function main() {
  if (!existsSync(DRAWIO)) {
    console.error(
      `  [drawio] draw.io 데스크톱이 없습니다: ${DRAWIO}\n` +
        `            macOS: brew install --cask drawio\n` +
        `            그 외: DRAWIO_BIN 으로 실행 파일 경로를 지정하세요`
    );
    process.exit(1);
  }

  rmSync(WORK, { recursive: true, force: true });
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(WORK, { recursive: true });
  mkdirSync(OUT, { recursive: true });
  mkdirSync(dirname(MANIFEST), { recursive: true });

  // 1) 테마별로 치환된 .drawio 를 모은다.
  //
  // 라이트/다크 두 벌을 만든다. 사이트 다크모드는 data-theme 수동 토글인데,
  // drawio 의 기본 `--theme auto` 는 SVG 를 **OS 의 prefers-color-scheme** 에
  // 맞춘다. 둘이 분리돼 있어 자동 모드로는 토글을 따라갈 수 없다.
  // 그래서 각 테마로 미리 굽고 CSS 로 바꿔 끼운다.
  //
  // XML 자체가 테마별로 달라진다 — 검은 선화 아이콘은 다크용 변형을 쓴다.
  const THEMES = ['light', 'dark'];
  const jobs = [];

  for (const theme of THEMES) {
    setIconTheme(theme);
    const dir = join(WORK, theme);
    mkdirSync(dir, { recursive: true });

    for (const [slug, doc] of Object.entries(DOCS)) {
      for (const [figure, builder] of doc.figures) {
        const xml = builder();
        const locs = doc.localized ? LOCALES : [DEFAULT_LOCALE];
        for (const loc of locs) {
          const stem = `${slug}__${figure}__${loc}`;
          writeFileSync(join(dir, `${stem}.drawio`), fill(xml, loc));
          jobs.push({ slug, figure, loc, stem, theme, localized: doc.localized });
        }
      }
    }

    // 글 본문 / 소개 페이지용. 갤러리와 같은 변환을 타지만 매니페스트에는
    // 넣지 않는다. 쓰는 쪽에서 이미지 경로로 직접 참조하기 때문이다.
    for (const [name, builder] of POST_FIGURES) {
      const xml = builder();
      for (const loc of LOCALES) {
        const stem = `posts__${name}__${loc}`;
        writeFileSync(join(dir, `${stem}.drawio`), fill(xml, loc));
        jobs.push({ slug: 'posts', figure: name, loc, stem, theme, localized: true, post: true });
      }
    }

    for (const [name, builder] of SITE_FIGURES) {
      const xml = builder();
      for (const loc of LOCALES) {
        const stem = `site__${name}__${loc}`;
        writeFileSync(join(dir, `${stem}.drawio`), fill(xml, loc));
        jobs.push({ slug: 'site', figure: name, loc, stem, theme, localized: true, post: true });
      }
    }
  }

  // 2) 테마마다 CLI 를 한 번씩 돌린다. --theme 은 호출 단위 옵션이라
  //    두 번이 최소다. 장마다 돌리면 기동 비용이 20배가 된다.
  console.log(`  [drawio] ${jobs.length}개 파일 변환 중 (light/dark)...`);
  for (const theme of THEMES) {
    execFileSync(
      DRAWIO,
      [
        '--no-sandbox',
        '--export',
        '--recursive',
        '--format',
        'svg',
        '--embed-svg-images', // 아이콘을 data URI 로 박아 자체 완결 SVG 로 만든다
        '--theme',
        theme,
        '--output',
        join(WORK, theme),
        join(WORK, theme),
      ],
      { stdio: ['ignore', 'ignore', 'ignore'] }
    );
  }

  // 3) 결과를 slug 디렉터리로 옮기고 매니페스트를 만든다.
  const manifest = {};
  let ok = 0;

  for (const job of jobs) {
    const src = join(WORK, job.theme, `${job.stem}.svg`);
    if (!existsSync(src)) {
      console.warn(`  [drawio] 변환 실패: ${job.slug}/${job.figure} (${job.loc}, ${job.theme})`);
      continue;
    }

    const dir = join(OUT, job.slug);
    mkdirSync(dir, { recursive: true });
    const suffix = job.theme === 'dark' ? '.dark' : '';
    const name = job.localized ? `${job.figure}.${job.loc}${suffix}.svg` : `${job.figure}${suffix}.svg`;
    const dst = join(dir, name);
    renameSync(src, dst);

    const dims = dimensions(dst);
    ok++;
    if (job.post) continue; // 글 본문용은 매니페스트에 넣지 않는다

    manifest[job.slug] ??= { figures: {} };
    manifest[job.slug].figures[job.figure] ??= {};

    const key = job.theme === 'dark' ? 'darkSrc' : 'src';
    const locsToFill = job.localized ? [job.loc] : LOCALES;
    for (const l of locsToFill) {
      const entry = (manifest[job.slug].figures[job.figure][l] ??= { shared: !job.localized });
      entry[key] = `/diagrams/${job.slug}/${name}`;
      Object.assign(entry, dims);
    }
  }

  rmSync(WORK, { recursive: true, force: true });
  writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);

  for (const [slug, d] of Object.entries(manifest)) {
    for (const [fig, locs] of Object.entries(d.figures)) {
      const k = locs[DEFAULT_LOCALE];
      console.log(`  [drawio] ${slug}/${fig}: ${k.width}x${k.height}${k.shared ? ' (언어 중립)' : ' (로케일별)'}`);
    }
  }
  console.log(`  [drawio] 완료: ${ok}/${jobs.length} -> ${MANIFEST.replace(`${ROOT}/`, '')}`);
}

main();
