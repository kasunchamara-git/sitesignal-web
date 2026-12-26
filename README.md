# SiteSignal · Browser edition

Use this folder for a personal, noncommercial Vercel site. No terminal commands, subscriptions, Ubuntu, Docker, Ollama or API keys are needed to publish it. Your laptop can be off after deployment. The local AI project is a separate application.

## 1. Save the project on GitHub

1. In Windows, right-click the downloaded archive and choose **Extract All**. Open the extracted folder until you can see **public**, **source**, **README.md** and **vercel.json** together.
2. Sign in at [GitHub](https://github.com/new). Use your personal account and a new repository called **sitesignal-web**. It can be private. Leave the options to create a README, license and .gitignore turned off. Click **Create repository**.
3. In the empty repository, choose **uploading an existing file**. In a repository with files, use **Add file → Upload files**.
4. Drag the four items from step 1 into the upload area together. Include both folders. Leave the ZIP, its surrounding folder and any previous editions out of the upload.
5. Click **Commit changes** and confirm. Check that the top of the repository contains the four items and that **public/index.html** exists. This keeps the complete code available even after you delete the local copy.

## 2. Publish on Vercel

1. Visit [New Project](https://vercel.com/new). If you are looking at your portfolio, choose **Create New → Project**. Keep your portfolio as its own project.
2. Under **Import Git Repository**, select your personal GitHub account. Import **sitesignal-web**. If missing, use the GitHub access settings on the import page to grant Vercel access to this repository.
3. Keep the root directory on the folder containing **vercel.json**. If you uploaded the four items at the top level, leave the default root unchanged.
4. Use **Other** for the framework preset. The included configuration sets the output directory to **public** and skips both install and build commands. No environment variables are required. Keep the free Vercel domain.
5. Click **Deploy**. Once the production deployment is **Ready**, open its assigned address. Use the production domain when you share it. A preview link can require a Vercel login.
6. Open that domain on a phone using mobile data with the laptop switched off. Choose **Sample report** and expect 18 passed, 4 to review. Try **Show guidance**, **JSON** and a public repository you have permission to check. If visitors see a Vercel login, check that you shared the production domain and review Deployment Protection settings before making anything public.

## 3. What you can delete

After checking GitHub and Vercel, you may delete the extracted folder and downloaded ZIP from your computer. Keep the GitHub repository for recovery and future updates. Keep the Vercel project and its production deployment. Avoid pushing a commit that deletes the source files. You can get a new copy from GitHub using **Code → Download ZIP**.

Reports stay in the browser on the device that ran the review. Export any reports you need before clearing browser data or switching devices. Neither your earlier local history nor an Ollama installation moves to the new domain.

## Using the checker

- **Website** reads one final HTTPS address from the visitor's browser with no credentials or redirects. Enter the address after any redirects have finished. Only use public pages you own or have permission to review. Do not enter credentials, query strings, tokens or private links.
- **Browser blocked the request?** Many websites do not allow other origins to read their HTML. This is common and does not indicate a defect. In a desktop browser, open your own page, press **Ctrl+S** (Mac **Command+S**) and choose HTML only. In SiteSignal, enter the page URL and select **Choose HTML file**. Select a UTF-8 .html or .htm file up to 768 KiB. The address will label the report. The browser reads the file on your device. A saved copy can differ from the original HTML. No live website request, delivery check or header check is made for that copy.
- **GitHub repo** reads a public project through the GitHub API. Enter the repository root URL or owner/project. This reviews metadata, the file list, conventions and, when possible, the root npm manifest and lockfile declarations. The site itself can be deployed from a private personal GitHub repository. Repositories submitted to the checker must be public.
- **Both** reviews the two sources together and compares the submitted hostname with the project's declared homepage. That comparison cannot prove which code is deployed. A failed website request leaves completed GitHub checks available.
- **Review guide** lets visitors select what a result means, how to verify it, or possible exceptions. All wording comes from the included guide. The live edition runs without a model. No AI is used. History, comparison and report downloads run in the browser. A new saved-file review requires reselecting a file. Live responses and saved files have separate comparison histories.

## Limits and privacy

This is a read-only project health review. It does not perform penetration testing, run submitted code, crawl websites, detect all vulnerabilities or certify security or accessibility. Website checks use initial HTML up to 768 KiB, plus headers visible to the browser. GitHub responses are capped at 8 MiB each, and the two optional npm files at 1 MiB each. A 45-second network budget covers the selected sources. Hidden response headers are skipped. Public GitHub API quotas apply. Private browsing, old browsers and browser extensions can affect availability.

Vercel serves static files. Each visitor's browser directly contacts the selected website and/or GitHub. Those services can see the request, browser origin and IP address. Selected HTML files are read on the device and never uploaded by this application. The checker stores up to 20 reports with addresses and evidence in that browser if history is on. On a shared computer turn off saving and clear history after exporting your own reports.

Use Vercel Hobby within its personal, noncommercial terms and usage limits. If an allowance runs out, service may be paused. This package adds no paid services and makes no promise of unlimited hosting. Do not expose the local AI edition or your laptop to public traffic.

## Problems after publishing

| Symptom | Action |
| --- | --- |
| Blank page or 404 | Check that the repository contains public/index.html, public/app.js, public/review.js and public/app.css. Keep the Vercel root at the level with vercel.json. |
| Vercel tries to run Next.js, npm or Docker | Verify that you imported this edition into a new project. Use Other, output public and an empty build command. |
| Only the website is unavailable | Use the final HTTPS address, then the saved HTML option. Never disable browser protections. |
| GitHub is unavailable | Confirm the repository is public, has at least one commit and the root URL is correct. Wait for any rate limit to reset. |
| The deployed version does not update | Check that you updated the public files and committed them on your production branch. |

## Optional developer steps

The public folder is already built. Developers who change source code should rebuild the public files with Node.js 24 and commit both the source changes and the updated public folder. From the project root run the following commands individually.

```sh
cd source
npm ci
npm run typecheck
npm test
npm run build
```

Keep source/node_modules out of GitHub. Third-party notices for the browser bundle are in public/THIRD-PARTY.txt. This edition was checked with local test fixtures. A real GitHub upload and Vercel deployment still require your accounts.

## Official help

- [Adding files to GitHub](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository)
- [Importing a Git project](https://vercel.com/docs/git) and [static build settings](https://vercel.com/docs/builds/configure-a-build)
- [Vercel Hobby](https://vercel.com/docs/plans/hobby), [fair use](https://vercel.com/docs/limits/fair-use-guidelines) and [Docker Compose](https://vercel.com/i/can-you-run-docker-compose-on-vercel)
- [Cross-origin access](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS) and [GitHub REST API limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)
