#!/usr/bin/env node
'use strict';

// Step 1 helper: makes sure the shared Meadowlane library is in your demo account, tags the
// product photos for this project, and writes the broken URL you will repair in step 7.
// Safe to run more than once. Anything already in your account (for example from the DAM
// project) is left alone, never uploaded twice.

const fs = require('fs');
const path = require('path');
const cloudinary = require('cloudinary').v2;
const config = require('./project-config');

if (!process.env.CLOUDINARY_URL) {
  console.error('CLOUDINARY_URL is not set. Copy it from the API Keys page of your demo account and try again.');
  process.exit(2);
}
cloudinary.config({ secure: true });

async function findAsset(key) {
  try {
    return await cloudinary.api.resource(key);
  } catch (err) {
    return null;
  }
}

/** Uses assets/<file> when it exists, otherwise downloads the file from its source link. */
async function getFile(item) {
  const file = path.join(__dirname, 'assets', item.file);
  if (fs.existsSync(file)) return file;
  if (!item.source) throw new Error(`Missing file assets/${item.file}.`);
  try {
    const response = await fetch(item.source, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(`status ${response.status}`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(await response.arrayBuffer()));
    console.log(`Downloaded ${item.file}`);
    return file;
  } catch (err) {
    // Last resort: let Cloudinary fetch the link itself.
    console.log(`Could not download ${item.file} here (${err.message}). Asking Cloudinary to fetch it instead.`);
    return item.source;
  }
}

async function main() {
  const cloud = cloudinary.config().cloud_name;
  const items = [
    ...config.products.map((p) => ({ ...p, tags: [config.productTag] })),
    { ...config.logo, tags: [] },
  ];

  for (const item of items) {
    const existing = await findAsset(item.key);
    if (existing) {
      if (item.tags.length && !(existing.tags || []).includes(item.tags[0])) {
        await cloudinary.uploader.add_tag(item.tags[0], [item.key]);
        console.log(`Found ${item.key} already in your library: added the tag ${item.tags[0]}`);
      } else {
        console.log(`Found ${item.key} already in your library`);
      }
      continue;
    }
    const file = await getFile(item);
    const result = await cloudinary.uploader.upload(file, {
      public_id: item.key,
      asset_folder: item.folder,
      tags: item.tags,
      overwrite: false,
    });
    console.log(`Uploaded ${result.public_id} to ${item.folder}`);
  }

  const broken = `https://res.cloudinary.com/${cloud}/image/upload/t_${config.brokenTransformation}/${config.brokenKey}`;
  fs.writeFileSync(path.join(__dirname, config.files.brokenUrl), `${broken}\n`);
  console.log(`\nSaved the broken URL for step 7 in ${config.files.brokenUrl}`);
  console.log('Setup is done.');
}

main().catch((err) => {
  console.error(`Setup stopped: ${(err && err.error && err.error.message) || (err && err.message) || err}`);
  process.exit(1);
});
