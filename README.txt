TEXT2LISTEN — NETLIFY PROJECT
============================

IMPORTANT
---------
This version is built for Netlify. It uses Netlify Functions and Netlify Blobs.
It cannot be published as a static-only folder using the old manual drag-and-drop
workflow unless Netlify actually runs the build and bundles the Functions.
The recommended setup is to connect this project to GitHub and let Netlify build it.

WHAT THIS VERSION DOES
----------------------
1. paste.html sends the title and text to a Netlify Function.
2. The Function stores the text temporarily in Netlify Blobs.
3. Netlify redirects the browser to a unique URL: /read/<id>.
4. Every normal GET request to that URL returns the complete article HTML in the
   initial server response. Refreshing or reopening the URL retrieves the same text.
5. The article link expires after 24 hours. An hourly scheduled Function removes
   expired records; expired links are rejected immediately when opened.
6. No SQL database, R2 bucket, or manual storage binding is required.

PROJECT CONTENTS
----------------
netlify.toml
package.json
public/index.html
public/paste.html
netlify/functions/articles.mjs
netlify/functions/article-core.mjs
netlify/functions/article-render.mjs
netlify/functions/cleanup.mjs
scripts/build-check.mjs

STEP 1 — DOWNLOAD AND EXTRACT
----------------------------
1. Download the ZIP file supplied with this project.
2. Right-click the ZIP and choose Extract All.
3. Open the extracted text2listen_netlify folder.
4. You should see netlify.toml, package.json, and the public, netlify, and scripts
   folders. These items must all be at the project root.

STEP 2 — CREATE A GITHUB REPOSITORY
-----------------------------------
1. Sign in at https://github.com/.
2. Open https://github.com/new.
3. Repository name: text2listen-netlify.
4. Choose Public or Private according to your preference.
5. Do not add a README, .gitignore, or license during repository creation.
6. Click Create repository.

STEP 3 — UPLOAD THE PROJECT FILES TO GITHUB
-------------------------------------------
1. On the empty GitHub repository, click Add file > Upload files.
2. In Windows File Explorer, open the extracted text2listen_netlify folder.
3. Select EVERYTHING INSIDE that folder (Ctrl+A), including the netlify and public
   folders, then drag the selection into GitHub's upload area.
4. Check the preview. netlify.toml and package.json must appear directly at the
   repository's top level. Do NOT upload the outer text2listen_netlify folder as
   one nested folder, and do NOT upload only the public folder.
5. Enter the commit message: Add Text2Listen Netlify project.
6. Click Commit changes.

STEP 4 — CONNECT YOUR EXISTING NETLIFY SITE TO GITHUB
----------------------------------------------------
Use this route to keep your existing Netlify site name and URL:
1. Sign in at https://app.netlify.com/.
2. Open your existing Text2Listen site.
3. Open Project configuration.
4. Go to Developer settings > Continuous deployment > Repository.
5. Click Link repository (or Manage repository > Link to a different repository).
6. Choose GitHub and authorize Netlify when asked.
7. Select the text2listen-netlify repository and its main branch.
8. Save/confirm the connection.

If the existing site does not show a Link repository option, use the alternative:
Netlify Dashboard > Add new project > Import an existing project > GitHub, then
select the text2listen-netlify repository. This may create a new Netlify site with
a different *.netlify.app address.

STEP 5 — CHECK BUILD SETTINGS
-----------------------------
The included netlify.toml already specifies these values:

   Base directory:       (leave blank / repository root)
   Build command:        npm run build
   Publish directory:    public
   Functions directory:  netlify/functions (already in netlify.toml)
   Node.js:              22 (already in netlify.toml)

If Netlify asks for build settings, enter the values above. Do not set the
publish directory to the repository root. Do not change the base directory to
public. The functions and package.json are outside public and must stay in the
repository root.

STEP 6 — DEPLOY
---------------
1. Save the settings and start the deploy if it does not start automatically.
2. Open the Deploys page and wait for the build to finish.
3. Open the deploy log. It should show npm installing dependencies and running
   "npm run build" successfully.
4. In the Netlify site's Functions area, check that the articles and cleanup
   functions have been deployed. The cleanup function is scheduled hourly.

STEP 7 — TEST THE BACKEND AND ARTICLE URL
-----------------------------------------
Replace YOUR-SITE with your actual Netlify site name.

A. Open:
   https://YOUR-SITE.netlify.app/api/health
   Expected JSON: {"ok":true,"service":"Text2Listen","storage":"available"}

B. Open:
   https://YOUR-SITE.netlify.app/
   It should take you to /paste.html.

C. Paste a test paragraph and click Continue.
   The address should become /read/<a-long-unique-id>.

D. Refresh the /read/<id> page. The same article should remain visible.

E. Copy that exact /read/<id> address into an Incognito tab. The same article
   should appear there too. This checks that the article is available through a
   fresh GET request, not only in the original browser tab.

STEP 8 — CHECK CHROME ON ANDROID
--------------------------------
Open the unique /read/<id> URL in Android Chrome and check the three-dot menu for
"Listen to this page" and "Show Reading mode". The server-rendered article fixes
the URL-retrieval problem, but Chrome still decides whether either feature is
available for a particular page. It cannot be forced by website code.

PRIVACY AND STORAGE
-------------------
- Text is sent to Netlify and stored in Netlify Blobs for up to 24 hours.
- Anyone who obtains the unique reading URL can read the text until it expires.
- Expired links are rejected on access. The scheduled cleanup removes old records
  hourly, so physical deletion can happen after the expiration time.
- Text is not saved in GitHub. GitHub contains the website source code only.
- Netlify plan limits and billing rules apply; check your current usage in Netlify.

TROUBLESHOOTING
---------------
- /api/health returns 404: the Function was not deployed. Confirm the Git
  repository contains the full project root and Netlify built from that repository.
- /api/health returns 500: open Netlify > Functions > articles > Logs and inspect
  the storage or runtime error.
- Continue shows an error: check the articles Function logs and confirm the
  browser URL is your Netlify domain.
- Refresh works but Incognito does not: verify that the exact generated /read/<id>
  URL was copied and that it has not expired.

Chrome note: a successful health check, page refresh, and Incognito test verify
server-side retrieval. They do not guarantee that Chrome will offer Listen or
Reading Mode; those features use Chrome's own article/readability detection.
