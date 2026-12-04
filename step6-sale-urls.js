'use strict';

// Step 6: build the Fall Sale versions and save them in urls-sale.json.
// Run it with:  node step6-sale-urls.js   Then check your work with:  node check.js

const fs = require('fs');
const path = require('path');
const cloudinary = require('cloudinary').v2;
const config = require('./project-config');

cloudinary.config({ secure: true });

const urls = {};
for (const product of config.products.filter((p) => p.fallSale)) {
  const publicId = product.key;
  // TODO: start from the named card transformation, then place the logo (config.logo.key)
  // in the bottom-right corner and a text badge reading config.badgeText in the top-left corner.
  // Each layer needs to be applied. Documentation: https://cloudinary.com/documentation/layers
  urls[product.key] = cloudinary.url(publicId, {});
}

fs.writeFileSync(path.join(__dirname, config.files.saleUrls), JSON.stringify(urls, null, 2));
console.log(`Saved ${config.files.saleUrls}`);
