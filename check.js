#!/usr/bin/env node
'use strict';

/**
 * Meadowlane Image practice project: check script.
 *
 * Reads your Cloudinary account and the files you created, requests the delivery URLs you
 * built, and reports whether each step was completed correctly. It never changes your work.
 *
 * Usage:
 *   export CLOUDINARY_URL="cloudinary://<api_key>:<api_secret>@<cloud_name>"
 *   npm install
 *   node check.js
 */

const fs = require('fs');
const path = require('path');
const { imageSize } = require('image-size');
const cloudinary = require('cloudinary').v2;
const config = require('./project-config');

if (!process.env.CLOUDINARY_URL) {
  console.error('CLOUDINARY_URL is not set. Copy it from the API Keys page of your demo account and try again.');
  process.exit(2);
}
cloudinary.config({ secure: true });
const cfg = cloudinary.config();

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const lower = (value) => String(value == null ? '' : value).trim().toLowerCase();
const publicIdOf = (key) => key;
const MODERN_ACCEPT = 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8';

function errorMessage(err) {
  if (!err) return 'Unknown error';
  if (err.error && err.error.message) return err.error.message;
  if (err.message) return err.message;
  return String(err);
}

const results = [];

/** Runs one step. `fn` receives a `check(name, ok, detail)` function. */
async function runStep(id, title, fn, { retries = 0, wait = 5000 } = {}) {
  let checks = [];
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    checks = [];
    const check = (name, ok, detail = '') => checks.push({ name, ok: Boolean(ok), detail });
    try {
      await fn(check);
    } catch (err) {
      checks.push({ name: 'Step ran without errors', ok: false, detail: errorMessage(err) });
    }
    if (checks.every((c) => c.ok)) break;
    if (attempt < retries) await sleep(wait);
  }
  const passed = checks.length > 0 && checks.every((c) => c.ok);
  results.push({ id, title, passed, checks });

  console.log(`\nStep ${id}: ${title}  [${passed ? 'PASS' : 'FAIL'}]`);
  for (const c of checks) {
    console.log(`  ${c.ok ? '✓' : '✗'} ${c.name}${!c.ok && c.detail ? `\n      ${c.detail}` : ''}`);
  }
  return passed;
}

/** Reads a JSON file the partner created. Returns { data } or { problem }. */
function readJson(fileName, hint = '') {
  const file = path.resolve(__dirname, fileName);
  if (!fs.existsSync(file)) return { problem: `${fileName} was not found in the project folder.${hint ? ` ${hint}` : ''}` };
  try {
    return { data: JSON.parse(fs.readFileSync(file, 'utf8')) };
  } catch (err) {
    return { problem: `${fileName} is not valid JSON.${hint ? ` ${hint}` : ''}` };
  }
}

/** Like readText, but ignores lines that start with # (the starter notes) and returns null when nothing else is left. */
function readNoted(fileName) {
  const text = readText(fileName);
  if (text === null) return null;
  const kept = text.split(/\r?\n/).filter((line) => !line.trim().startsWith('#')).join('\n').trim();
  return kept || null;
}

function readText(fileName) {
  const file = path.resolve(__dirname, fileName);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim() : null;
}

/** Requests a delivery URL and reads its status, format, size and error header. */
async function fetchImage(url, { modern = false } = {}) {
  const response = await fetch(url, {
    headers: modern ? { Accept: MODERN_ACCEPT } : {},
    redirect: 'follow',
    signal: AbortSignal.timeout(20000),
  });
  const bytes = Buffer.from(await response.arrayBuffer());
  const contentType = response.headers.get('content-type') || '';
  const out = {
    status: response.status,
    contentType,
    bytes: bytes.length,
    error: response.headers.get('x-cld-error') || '',
    width: null,
    height: null,
  };
  if (response.ok && contentType.startsWith('image/')) {
    try {
      const dimensions = imageSize(bytes);
      out.width = dimensions.width;
      out.height = dimensions.height;
    } catch (err) { /* size not readable */ }
  }
  return out;
}

/**
 * Splits a Cloudinary delivery URL into its transformation components and public ID.
 * "…/image/upload/c_fill,w_800/f_auto/v123/meadowlane/OUT-1001.jpg" gives
 * components ["c_fill,w_800", "f_auto"] and tokens ["c_fill", "w_800", "f_auto"].
 */
function parseDelivery(url) {
  let decoded;
  try { decoded = decodeURIComponent(String(url)); } catch (err) { decoded = String(url); }
  const match = decoded.match(/\/image\/upload\/(.+)$/);
  if (!match) return null;
  const segments = match[1].split('?')[0].split('/');
  const components = [];
  let i = 0;
  // Transformation components come first; the public ID begins at a version (v123) or the first
  // segment that does not look like a transformation.
  const looksLikeTransformation = (s) => /^[a-z]{1,3}_[^/]*/.test(s) || /^t_/.test(s);
  while (i < segments.length - 1 && looksLikeTransformation(segments[i]) && !/^v\d+$/.test(segments[i])) {
    components.push(segments[i]);
    i += 1;
  }
  if (/^v\d+$/.test(segments[i])) i += 1;
  const publicId = segments.slice(i).join('/').replace(/\.[a-z0-9]+$/i, '');
  const tokens = components.flatMap((c) => c.split(','));
  return { components, tokens, publicId, decoded };
}

const isImage = (r) => r.status === 200 && r.contentType.startsWith('image/');

// ---------------------------------------------------------------------------
// The steps
// ---------------------------------------------------------------------------

async function main() {
  console.log(`${config.customer} Image practice project: checking cloud "${cfg.cloud_name}"`);

  const connected = await runStep('0', 'Connection to your demo account', async (check) => {
    await cloudinary.api.root_folders();
    check('Your credentials work', true);
  });
  if (!connected) {
    console.log('\nThe script cannot reach your account, so it stopped. Check CLOUDINARY_URL and try again.');
    finish();
    return;
  }

  const size = config.cardSize;
  const named = config.namedTransformation;

  // Step 1: setup -------------------------------------------------------------
  await runStep('1', 'Project setup', async (check) => {
    for (const product of config.products) {
      try {
        const resource = await cloudinary.api.resource(publicIdOf(product.key));
        check(`${product.name} (${product.key}) is in your account`, true);
        if (resource.asset_folder !== undefined) {
          check(`${product.key} is in the ${product.folder} folder`, resource.asset_folder === product.folder,
            `It is in "${resource.asset_folder || 'the root'}". Move it to ${product.folder}.`);
        }
        check(`${product.name} carries the tag "${config.productTag}"`, (resource.tags || []).map(lower).includes(config.productTag),
          'Run node setup.js again.');
      } catch (err) {
        check(`${product.name} (${product.key}) is in your account`, false, 'Run node setup.js.');
      }
    }
    try {
      const logo = await cloudinary.api.resource(publicIdOf(config.logo.key));
      check('The Meadowlane logo is in your account', true);
      if (logo.asset_folder !== undefined) {
        check(`The logo is in the ${config.logo.folder} folder`, logo.asset_folder === config.logo.folder, `It is in "${logo.asset_folder || 'the root'}".`);
      }
    } catch (err) {
      check('The Meadowlane logo is in your account', false, 'Run node setup.js.');
    }
  });

  // Step 2: card URLs ---------------------------------------------------------
  await runStep('2', 'Square card URLs', async (check) => {
    const file = readJson(config.files.cardUrls, 'Run node step2-card-urls.js to create it.');
    check(`${config.files.cardUrls} exists and holds valid JSON`, file.data, file.problem);
    if (!file.data) return;
    for (const product of config.products) {
      const url = file.data[product.key];
      check(`${config.files.cardUrls} has a URL for ${product.key}`, typeof url === 'string' && url, `Add an entry named "${product.key}".`);
      if (typeof url !== 'string' || !url) continue;
      const parsed = parseDelivery(url);
      check(`${product.key}: the URL points at ${publicIdOf(product.key)}`, parsed && parsed.publicId === publicIdOf(product.key));
      check(`${product.key}: the URL uses a fill crop with automatic gravity`,
        parsed && parsed.tokens.some((t) => t === 'c_fill' || t === 'c_lfill') && parsed.tokens.some((t) => t.startsWith('g_auto')),
        'Use c_fill with g_auto so the product stays in view.');
      const image = await fetchImage(url).catch((err) => ({ status: 0, contentType: '', error: errorMessage(err) }));
      check(`${product.key}: the URL returns an ${size} by ${size} image`, isImage(image) && image.width === size && image.height === size,
        image.status !== 200 ? `The URL returned status ${image.status}. ${image.error}` : `It returned ${image.width} by ${image.height}.`);
    }
  });

  // Step 3: named transformation ----------------------------------------------
  await runStep('3', 'Named transformation', async (check) => {
    let details = null;
    try {
      details = await cloudinary.api.transformation(named);
    } catch (err) {
      check(`A named transformation "${named}" exists`, false, 'Create it with cloudinary.api.create_transformation.');
    }
    if (details) {
      check(`A named transformation "${named}" exists`, true);
      const info = JSON.stringify(details.info || details.transformation || []);
      check(`"${named}" fills ${size} by ${size}`, info.includes(String(size)) && /fill/.test(info), `Its definition is ${info}.`);
      check(`"${named}" does not include automatic format`, !/fetch_format|f_auto/.test(info),
        'Add f_auto and q_auto to the URL, not to the named transformation.');
    }

    const file = readJson(config.files.namedUrls, 'Run node step3-named-transformation.js to create it.');
    check(`${config.files.namedUrls} exists and holds valid JSON`, file.data, file.problem);
    if (!file.data) return;
    for (const product of config.products) {
      const url = file.data[product.key];
      if (typeof url !== 'string' || !url) {
        check(`${config.files.namedUrls} has a URL for ${product.key}`, false, `Add an entry named "${product.key}".`);
        continue;
      }
      const parsed = parseDelivery(url);
      check(`${product.key}: the URL uses the name ${named}`, parsed && parsed.tokens.includes(`t_${named}`) && parsed.publicId === publicIdOf(product.key),
        'Use t_ followed by the name, then the public ID.');
      check(`${product.key}: the URL does not repeat the crop settings`, parsed && !parsed.tokens.some((t) => /^(c|w|h)_/.test(t)),
        'The name should replace the long list of settings.');
      const image = await fetchImage(url).catch((err) => ({ status: 0, contentType: '', error: errorMessage(err) }));
      check(`${product.key}: the URL returns an ${size} by ${size} image`, isImage(image) && image.width === size && image.height === size,
        image.status !== 200 ? `The URL returned status ${image.status}. ${image.error}` : `It returned ${image.width} by ${image.height}.`);
    }
  });

  // Step 4: optimization --------------------------------------------------------
  await runStep('4', 'Automatic format and quality', async (check) => {
    const optimized = readJson(config.files.optimizedUrls, 'Run node step4-optimized-urls.js to create it.');
    check(`${config.files.optimizedUrls} exists and holds valid JSON`, optimized.data, optimized.problem);
    if (!optimized.data) return;
    const baseline = readJson(config.files.namedUrls, 'Run node step3-named-transformation.js to create it.').data || {};
    for (const product of config.products) {
      const url = optimized.data[product.key];
      if (typeof url !== 'string' || !url) {
        check(`${config.files.optimizedUrls} has a URL for ${product.key}`, false, `Add an entry named "${product.key}".`);
        continue;
      }
      const parsed = parseDelivery(url);
      check(`${product.key}: the URL adds f_auto and q_auto after the name`,
        parsed && parsed.tokens.includes(`t_${named}`) && parsed.tokens.includes('f_auto') && parsed.tokens.some((t) => t.startsWith('q_auto'))
          && parsed.tokens.indexOf('f_auto') > parsed.tokens.indexOf(`t_${named}`),
        `Put f_auto and q_auto after t_${named}.`);
      const modern = await fetchImage(url, { modern: true }).catch((err) => ({ status: 0, contentType: '', bytes: 0, error: errorMessage(err) }));
      check(`${product.key}: a modern browser receives a modern format`, isImage(modern) && /avif|webp/.test(modern.contentType),
        modern.status !== 200 ? `The URL returned status ${modern.status}. ${modern.error}` : `It returned ${modern.contentType}.`);
      if (baseline[product.key]) {
        const plain = await fetchImage(baseline[product.key]).catch(() => null);
        check(`${product.key}: the optimized image is smaller than the step 3 image`, plain && isImage(modern) && modern.bytes < plain.bytes,
          plain ? `${modern.bytes} bytes compared with ${plain.bytes} bytes.` : 'The step 3 URL could not be requested.');
      }
      check(`${product.key}: the optimized image is still ${size} by ${size}`, isImage(modern) && modern.width === size && modern.height === size);
    }
  });

  // Step 5: responsive srcset -----------------------------------------------------
  await runStep('5', 'Responsive srcset function', async (check) => {
    const file = path.resolve(__dirname, config.files.srcset);
    check(`${config.files.srcset} exists`, fs.existsSync(file), `Finish the function in ${config.files.srcset}.`);
    if (!fs.existsSync(file)) return;
    delete require.cache[require.resolve(file)];
    const fn = require(file);
    check(`${config.files.srcset} exports a function`, typeof fn === 'function', 'Use module.exports = function srcset(publicId) { ... }.');
    if (typeof fn !== 'function') return;

    const publicId = publicIdOf(config.srcsetProductKey);
    const value = await fn(publicId);
    check('The function returns text', typeof value === 'string' && value.trim(), 'Return a srcset string such as "url 400w, url 800w, url 1200w".');
    if (typeof value !== 'string') return;

    // URLs contain commas, so read each "url 400w" pair instead of splitting on commas.
    const entries = [...value.matchAll(/(\S+)\s+(\d+)w/g)].map((m) => [m[1].replace(/^,|,$/g, ''), `${m[2]}w`]);
    const widths = entries.map(([, w]) => parseInt(w, 10)).sort((a, b) => a - b);
    check(`The srcset lists ${config.responsiveWidths.join(', ')} pixel widths`,
      JSON.stringify(widths) === JSON.stringify(config.responsiveWidths), `It lists: ${widths.join(', ') || 'nothing'}.`);
    // A photo narrower than a requested width cannot be enlarged by c_limit, so accept its own width then.
    let originalWidth = 0;
    try { originalWidth = (await cloudinary.api.resource(publicId)).width || 0; } catch (err) { /* keep strict */ }
    for (const [url, descriptor] of entries) {
      const wanted = parseInt(descriptor, 10);
      const parsed = parseDelivery(url);
      const image = await fetchImage(url).catch((err) => ({ status: 0, contentType: '', error: errorMessage(err) }));
      check(`${descriptor}: the URL returns an image ${wanted} pixels wide`,
        parsed && parsed.publicId === publicId && isImage(image) && (image.width === wanted || (originalWidth && originalWidth < wanted && image.width === originalWidth)),
        image.status !== 200 ? `The URL returned status ${image.status}. ${image.error}` : `It returned an image ${image.width} pixels wide.`);
    }
  });

  // Step 6: overlays ----------------------------------------------------------------
  await runStep('6', 'Logo and Fall Sale badge', async (check) => {
    const file = readJson(config.files.saleUrls, 'Run node step6-sale-urls.js to create it.');
    check(`${config.files.saleUrls} exists and holds valid JSON`, file.data, file.problem);
    if (!file.data) return;
    const saleKeys = config.products.filter((p) => p.fallSale).map((p) => p.key);
    const keys = Object.keys(file.data);
    check(`${config.files.saleUrls} has exactly the ${saleKeys.length} Fall Sale items`,
      keys.length === saleKeys.length && saleKeys.every((k) => keys.includes(k)), `Expected ${saleKeys.join(', ')}.`);

    for (const key of saleKeys) {
      const url = file.data[key];
      if (typeof url !== 'string' || !url) continue;
      const parsed = parseDelivery(url);
      if (!parsed) {
        check(`${key}: the URL is a Cloudinary delivery URL`, false);
        continue;
      }
      // Pair each layer with the gravity of the component that applies it.
      const applied = [];
      let pending = null;
      for (const component of parsed.components) {
        const parts = component.split(',');
        const layer = parts.find((p) => p.startsWith('l_'));
        if (layer) pending = layer;
        if (parts.includes('fl_layer_apply')) {
          const gravity = parts.find((p) => p.startsWith('g_')) || '';
          if (pending) applied.push({ layer: pending, gravity });
          pending = null;
        }
      }
      const logoLayer = `l_${config.logo.key}`;
      const logo = applied.find((a) => a.layer === logoLayer);
      const badge = applied.find((a) => a.layer.startsWith('l_text:') && lower(a.layer).includes(lower(config.badgeText)));
      check(`${key}: the URL starts from the card transformation`, parsed.tokens.includes(`t_${named}`) && parsed.publicId === publicIdOf(key));
      check(`${key}: the logo is placed in the bottom-right corner`, logo && logo.gravity === 'g_south_east',
        logo ? `The logo is placed with ${logo.gravity || 'no gravity'}.` : `Add the ${config.logo.key} image layer and apply it.`);
      check(`${key}: a "${config.badgeText}" text badge is in the top-left corner`, badge && badge.gravity === 'g_north_west',
        badge ? `The badge is placed with ${badge.gravity || 'no gravity'}.` : 'Add a text layer and apply it.');
      const image = await fetchImage(url).catch((err) => ({ status: 0, contentType: '', error: errorMessage(err) }));
      check(`${key}: the URL returns an ${size} by ${size} image`, isImage(image) && image.width === size && image.height === size,
        image.status !== 200 ? `The URL returned status ${image.status}. ${image.error}` : `It returned ${image.width} by ${image.height}.`);
    }
  });

  // Step 7: troubleshooting -------------------------------------------------------------
  await runStep('7', 'Repair the broken URL', async (check) => {
    const broken = readText(config.files.brokenUrl);
    check(`${config.files.brokenUrl} exists`, broken, 'Run node setup.js to create it.');
    if (!broken) return;
    const before = await fetchImage(broken).catch((err) => ({ status: 0, error: errorMessage(err) }));
    const header = (before.error || '').trim();

    const cause = readNoted(config.files.cause);
    check(`${config.files.cause} exists and has the error message`, cause, `Open ${config.files.cause}, replace its note lines with the X-Cld-Error message, and save it.`);
    if (cause && header) {
      check('The error message in cause.txt matches the X-Cld-Error header', lower(cause).includes(lower(header).slice(0, 25)) || lower(header).includes(lower(cause)),
        'Request the broken URL and copy the X-Cld-Error response header exactly.');
    } else if (cause && !header) {
      check('The broken URL still returns an X-Cld-Error header', false, 'The URL in broken-url.txt no longer shows an error. Run npm run setup to write a fresh broken-url.txt, then read its error.');
    }

    const fixed = readNoted(config.files.fixedUrl);
    check(`${config.files.fixedUrl} exists`, fixed, `Open ${config.files.fixedUrl}, replace its note lines with the repaired URL, and save it.`);
    if (!fixed) return;
    const parsed = parseDelivery(fixed);
    check('The repaired URL still uses the card transformation and the same image',
      parsed && parsed.tokens.includes(`t_${named}`) && parsed.publicId === publicIdOf(config.brokenKey),
      `It should use t_${named} on ${publicIdOf(config.brokenKey)}.`);
    const image = await fetchImage(fixed).catch((err) => ({ status: 0, contentType: '', error: errorMessage(err) }));
    check('The repaired URL returns an image', isImage(image), `The URL returned status ${image.status}. ${image.error}`);
  });

  finish();
}

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------

function finish() {
  const graded = results.filter((r) => r.passed !== null);
  const passed = graded.filter((r) => r.passed).length;
  console.log('\n----------------------------------------');
  console.log(`Steps passed: ${passed} of ${graded.length} checked by this script`);
  const failed = graded.filter((r) => !r.passed).map((r) => r.id);
  if (failed.length) console.log(`Steps to revisit: ${failed.join(', ')}`);

  const output = {
    project: `${config.customer} Image practice project`,
    cloud: cfg.cloud_name,
    checkedAt: new Date().toISOString(),
    stepsPassed: passed,
    stepsChecked: graded.length,
    steps: results,
  };
  fs.writeFileSync(path.join(__dirname, 'results.json'), JSON.stringify(output, null, 2));
  console.log('Your results were saved to results.json. Submit that file with your project files.');
  process.exitCode = failed.length ? 1 : 0;
}

main().catch((err) => {
  console.error(`The check script stopped unexpectedly: ${errorMessage(err)}`);
  process.exit(2);
});
