'use strict';

// Step 2: build a square card URL for each product and save them in urls.json.
// Run it with:  node step2-card-urls.js   Then check your work with:  node check.js

const fs = require('fs');
const path = require('path');
const cloudinary = require('cloudinary').v2;
const config = require('./project-config');

cloudinary.config({ secure: true }); // reads CLOUDINARY_URL

const urls = {};
for (const product of config.products) {
  const publicId = product.key;

  // TODO: add the options that make an 800 by 800 card with the product kept in view.
  // Documentation: https://cloudinary.com/documentation/image_transformations
  urls[product.key] = cloudinary.url(publicId, {
    // width: ...,
  });
}

fs.writeFileSync(path.join(__dirname, config.files.cardUrls), JSON.stringify(urls, null, 2));
console.log(`Saved ${config.files.cardUrls}`);
