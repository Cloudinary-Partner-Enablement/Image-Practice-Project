'use strict';

// Step 3: save the card look as a named transformation, then build urls-named.json.
// Run it with:  node step3-named-transformation.js   Then check your work with:  node check.js

const fs = require('fs');
const path = require('path');
const cloudinary = require('cloudinary').v2;
const config = require('./project-config');

cloudinary.config({ secure: true });

async function main() {
  // TODO: create the named transformation config.namedTransformation with the card settings.
  // Do not put automatic format or quality in it. If it already exists, the call reports an error: that is fine.
  // Documentation: https://cloudinary.com/documentation/admin_api_transformations
  // await cloudinary.api.create_transformation(config.namedTransformation, '...');

  const urls = {};
  for (const product of config.products) {
    const publicId = product.key;
    // TODO: build the URL so it uses the named transformation instead of repeating the settings.
    urls[product.key] = cloudinary.url(publicId, {});
  }
  fs.writeFileSync(path.join(__dirname, config.files.namedUrls), JSON.stringify(urls, null, 2));
  console.log(`Saved ${config.files.namedUrls}`);
}

main().catch((err) => console.error((err && err.error && err.error.message) || err));
