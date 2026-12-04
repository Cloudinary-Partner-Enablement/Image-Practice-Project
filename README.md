# Meadowlane Image practice project

In this project you set up image delivery for a customer, the way you would in a real implementation. You will write Node.js code that builds delivery URLs, save a repeated look as a named transformation, optimize images for phones, offer several image sizes, add a logo and a sale badge, and repair a broken URL.

You write the code yourself, and you do all of your work inside the project folder, where each step has a starter file with TODO notes. When you finish, a Node.js check script requests the URLs you built and confirms they return the right images. You then submit the script's results file and your project files.

**Time:** about 46 minutes (40 minutes of steps plus about 6 to run the check and submit).

**You will need:** your partner demo account and its API credentials (the `CLOUDINARY_URL`), Node.js 18 or later, a code editor, and the project files in this repository.

**Skills practiced:** delivery URLs and cropping, named transformations, `f_auto` and `q_auto`, responsive images, overlays, and troubleshooting with the X-Cld-Error header.

## Scenario

Meadowlane is an ecommerce retailer that sells outdoor gear and home goods through its online store. Its product pages are slow on phones. The images are large, cropped inconsistently, and delivered in one size to every device. The Fall Sale also starts in three weeks, and the sale items need a promotional version of each image.

Meadowlane has asked your team to set up its image delivery so that:

1. Every product image shows in the same square card, whatever the original shape.
2. The card look is saved once, so the developers do not copy long URLs.
3. Images are as small as they can be without looking worse.
4. Phones, tablets, and desktops each get a fitting size.
5. Fall Sale images carry the Meadowlane logo and a Fall Sale badge.

## Project files and assets

The product photos and the logo are uploaded to your account by the setup command in step 1. They use the same folders and public IDs as the DAM and Video projects, so if you have already done one of those projects, setup finds the assets in your library and does not upload them again.

| Item | File | Public ID | Asset folder | Link | In the Fall Sale |
|---|---|---|---|---|---|
| Trail tent | OUT-1001.jpg | OUT-1001 | Products/Outdoor | [tent-4108274_1280.jpg](https://cdn.pixabay.com/photo/2019/04/06/20/31/tent-4108274_1280.jpg) | Yes |
| Daypack | OUT-1002.jpg | OUT-1002 | Products/Outdoor | [backpack-3369137_1280.jpg](https://cdn.pixabay.com/photo/2018/05/02/17/21/backpack-3369137_1280.jpg) | Yes |
| Camp lantern | OUT-1003.jpg | OUT-1003 | Products/Outdoor | [lantern-6655151_1280.jpg](https://cdn.pixabay.com/photo/2021/09/25/14/52/lantern-6655151_1280.jpg) | No |
| Insulated bottle | OUT-1004.jpg | OUT-1004 | Products/Outdoor | [jug-3638398_1280.jpg](https://cdn.pixabay.com/photo/2018/08/28/20/21/jug-3638398_1280.jpg) | No |
| Wool throw | HOM-2001.jpg | HOM-2001 | Products/Home | [06-13-17-18_1280.jpg](https://cdn.pixabay.com/photo/2026/04/21/06/13/06-13-17-18_1280.jpg) | Yes |
| Stoneware mug | HOM-2002.jpg | HOM-2002 | Products/Home | [mug-363147_1280.jpg](https://cdn.pixabay.com/photo/2014/06/06/03/25/mug-363147_1280.jpg) | Yes |
| Wall clock | HOM-2003.jpg | HOM-2003 | Products/Home | [clock-1767616_1280.jpg](https://cdn.pixabay.com/photo/2016/10/24/23/40/clock-1767616_1280.jpg) | No |
| Linen cushion | HOM-2004.jpg | HOM-2004 | Products/Home | [pillow-791957_1280.jpg](https://cdn.pixabay.com/photo/2015/05/31/14/35/pillow-791957_1280.jpg) | No |
| Meadowlane logo | logo.png | logo | Brand | Included in the project files (`assets/logo.png`) | Overlay only |

## Step-by-step instructions

Keep the exact file names and names below. The check script looks for them. In every file of URLs, use the SKU code (for example `OUT-1001`) as the key, like this:

```
{ "OUT-1001": "https://res.cloudinary.com/...", "OUT-1002": "https://res.cloudinary.com/..." }
```

Each step has a starter file in the project folder: `step2-card-urls.js`, `step3-named-transformation.js`, `step4-optimized-urls.js`, `srcset.js`, and `step6-sale-urls.js`. Open the file, finish its TODO notes, and run it with `node <file name>` where it is a script. Then run `node check.js` for guidance. You can run the check after every step.

| # | Step | What to do | Where to look | Time |
|---|---|---|---|---|
| 1 | Get set up | Download and unzip the project files. In a terminal in that folder, run `npm install`, set your credentials (`export CLOUDINARY_URL=cloudinary://API_KEY:API_SECRET@CLOUD_NAME`, or use `set` on Windows), then run `npm run setup`. It uploads the photos and logo and creates `broken-url.txt`. | [Node.js SDK](https://cloudinary.com/documentation/node_integration): "Configure" section, setting the required configuration parameters | 4 min |
| 2 | Build the square card URLs | Every product image must show in the same square card. Write a script that builds a delivery URL for each of the eight product photos, filled to 800 by 800 pixels with the product kept in view (use a fill crop with automatic gravity). Save the URLs in `urls.json`. | [Automatic gravity](https://cloudinary.com/documentation/image_automatic_gravity): "Automatic gravity with the fill mode" | 6 min |
| 3 | Save the card as a named transformation | Developers should not copy long URLs. Using code, save the card look as a named transformation called `meadowlane_product_card`, then rebuild the eight URLs to use that name and save them in `urls-named.json`. Do not put automatic format or quality inside the named transformation. | [Named transformations](https://cloudinary.com/documentation/named_transformations): "Create a named transformation programmatically" and "Named transformation examples" | 6 min |
| 4 | Optimize for phones | Phones are slow. Add automatic format and automatic quality to the eight named card URLs, after the name, and save them in `urls-optimized.json`. | [Image optimization](https://cloudinary.com/documentation/image_optimization): "Automatic format selection (f_auto)" and "Automatic quality selection (q_auto)" | 6 min |
| 5 | Offer several sizes | Phones, tablets, and desktops each need a fitting size. In `srcset.js`, export a function that takes a public ID and returns a srcset string with the image at 400, 800, and 1200 pixels wide, like `"url 400w, url 800w, url 1200w"`. | [Responsive images](https://cloudinary.com/documentation/responsive_html): "Responsive images using srcset, sizes and dynamic transformations" | 6 min |
| 6 | Build the Fall Sale versions | The Fall Sale needs a promotional version. For the four sale items (Trail tent, Daypack, Wool throw, Stoneware mug), build URLs that start from the card, then place the Meadowlane logo in the bottom-right corner and a text badge reading Fall Sale in the top-left corner. Save them in `urls-sale.json`. | [Layers](https://cloudinary.com/documentation/layers): "Image overlays" and "Text overlays" | 8 min |
| 7 | Repair the broken URL | The developers report that one card URL shows a broken image. Request the URL in `broken-url.txt`, read the X-Cld-Error response header, and save its message in `cause.txt`. Then save a repaired URL in `fixed-url.txt`. Both files are already in the project folder: replace their note lines. | [X-Cld-Error header](https://cloudinary.com/documentation/ts_what_are_the_common_error_codes_returned_in_the_x_cld_error_header_when_delivering_assets): "How to diagnose delivery errors" | 4 min |
| 8 | Run the check and submit | Run `node check.js`. Fix anything marked with a cross and run it again. When you are satisfied, submit `results.json` and your project files as directed by your Cloudinary contact. | n/a | 6 min |

## Running the check script

Run `node check.js` from the project folder. It uses the `CLOUDINARY_URL` in your environment, requests the URLs you saved, and prints each step as pass or fail with a short explanation of anything missing. Run it after each step, not only at the end. When something is wrong, the message under the cross tells you what to fix, and a missing file tells you which starter script creates it. The script only reads from your account and never changes it. It never prints your API secret.

If the script can't connect, check that `CLOUDINARY_URL` is set in the same terminal.

Requires Node 18 or later. Results are written to `results.json`.
