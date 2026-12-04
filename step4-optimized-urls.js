'use strict';

// Step 4: add automatic format and quality to the named card URLs and save urls-optimized.json.
// Run it with:  node step4-optimized-urls.js   Then check your work with:  node check.js

const fs = require('fs');
const path = require('path');
const cloudinary = require('cloudinary').v2;
const config = require('./project-config');

cloudinary.config({ secure: true });

const urls = {};
for (const product of config.products) {
  const publicId = product.key;
  // TODO: use the named transformation, then add automatic format and automatic quality after it.
  // Documentation: https://cloudinary.com/documentation/image_optimization
  urls[product.key] = cloudinary.url(publicId, {});
}

fs.writeFileSync(path.join(__dirname, config.files.optimizedUrls), JSON.stringify(urls, null, 2));
console.log(`Saved ${config.files.optimizedUrls}`);
