# Deploying Shadow of Redmont Forest (Static Production Build)

This project is a **100% static ES-Module WebGL build** with zero build step, zero local server dependencies, and zero hardcoded `localhost` URLs. All textures, 3D models, and Web Audio sound effects are generated procedurally in the browser, and Three.js loads over HTTPS via jsDelivr CDN.

---

## Option 1: Netlify Drop (Fastest — ~30 seconds, No Git Needed)

1. Open **https://app.netlify.com/drop** in your browser.
2. Drag and drop the entire `rangers-apprentice` folder onto the upload box.
3. Netlify automatically reads `netlify.toml` and publishes your game immediately.
4. Copy the generated public link (e.g. `https://something-forest.netlify.app`) and send it to your brother!
   *(Tip: Sign into a free Netlify account to keep the link permanent and customize the site name.)*

---

## Option 2: GitHub Pages (Free Permanent URL)

1. Go to **https://github.com/new** and create a new **public** repository (e.g. `rangers-apprentice`).
2. Upload all files and folders from `rangers-apprentice` (including `index.html`, `src/`, `.nojekyll`, and `.github/`) to the `main` branch (via GitHub's **"uploading an existing file"** link or `git push`).
3. In your repository, go to **Settings → Pages**.
4. Under **Build and deployment → Source**, select **GitHub Actions** (the included `.github/workflows/ci-pages.yml` workflow tests and deploys automatically).
5. After ~30 seconds, your live public URL will appear at:
   `https://<your-github-username>.github.io/<repo-name>/`

---

## Option 3: Vercel (Free & Instant)

1. Push the `rangers-apprentice` folder to a GitHub repository.
2. Go to **https://vercel.com/new**, import the repository, keep **Framework Preset: Other** and **Build Command: (empty)** (`vercel.json` is already configured), and click **Deploy**.
3. Share the resulting `https://<project-name>.vercel.app` link!
