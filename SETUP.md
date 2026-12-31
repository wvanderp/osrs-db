# Setup Instructions for NPM Publishing

Publishing runs automatically and needs no npm token. The one-time setup on npmjs.com is described under "Prerequisites" in [PUBLISHING.md](PUBLISHING.md#prerequisites).

After setting it up:

1. Go to the **Actions** tab on GitHub, select "Publish to npm" and click "Run workflow" on `main`
2. Check that the new version is on https://www.npmjs.com/package/osrs-db
3. Delete the old `NPM_TOKEN` secret under **Settings** → **Secrets and variables** → **Actions**
