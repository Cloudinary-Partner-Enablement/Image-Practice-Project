'use strict';

const library = require('./meadowlane-library');

/**
 * Project settings for the Meadowlane Image practice project.
 * The Cloudinary team edits this file. Partners should not need to change it.
 * The assets and their folders come from meadowlane-library.js, shared with the other projects.
 */
module.exports = {
  customer: library.customer,
  library,

  // Public ID of a product photo is its SKU, for example OUT-1001.
  productTag: library.tags.imageProduct,
  products: library.products,
  logo: library.logo,

  cardSize: 800,
  namedTransformation: 'meadowlane_product_card',
  responsiveWidths: [400, 800, 1200],
  srcsetProductKey: 'OUT-1002',
  badgeText: 'Fall Sale',

  // The misspelled name used in the broken URL partners repair in step 7.
  brokenTransformation: 'meadowlane_product_cards',
  brokenKey: 'OUT-1003',

  // Files partners create in the project folder.
  files: {
    cardUrls: 'urls.json',
    namedUrls: 'urls-named.json',
    optimizedUrls: 'urls-optimized.json',
    srcset: 'srcset.js',
    saleUrls: 'urls-sale.json',
    brokenUrl: 'broken-url.txt', // written by setup.js
    fixedUrl: 'fixed-url.txt',
    cause: 'cause.txt',
  },
};
