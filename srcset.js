'use strict';

// Step 5: return a srcset string for any product image at 400, 800, and 1200 pixels wide,
// like "url 400w, url 800w, url 1200w". The check script calls this function.
// Documentation: https://cloudinary.com/documentation/responsive_images

const cloudinary = require('cloudinary').v2;
const config = require('./project-config');

cloudinary.config({ secure: true });

module.exports = function srcset(publicId) {
  // The product public ID is its SKU, for example OUT-1002.
  // TODO: build one URL for each width in config.responsiveWidths and join them into one string.
  return '';
};
