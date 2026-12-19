# Frigga Cloud submission checklist

Use this before making the repository public. The deadline is 72 hours after receipt of the original email.

- [ ] Explain the problem in one sentence and demonstrate a conflicting source.
- [ ] Inspect git diff and git status. Exclude local databases, credentials, private sources, logs and personal screenshots.
- [ ] Complete three to five real Code0 activities. Summarize each in README and retain the detailed record in CODE0.md. Disclose Codex assistance honestly.
- [ ] Use a separate fresh clone with Node 24 and Edge installed. Run `npm ci`, `npm run verify` and, while online, `npm run verify:research`. Start with `npm start`. Record any failures or limitations.
- [ ] Confirm docs/demo.png and docs/map.png show only the public example library. Mention the single-user limitation and explain how to start MongoDB.
- [ ] Commit reviewed changes. Create a public GitHub repository, push main and open the URL while signed out. Verify the image and all relative links.
- [ ] Send the repository link and any demo link through the employer's requested channel. No hosted service is necessary for the screenshot option.

## First push from PowerShell

Run these checks from the project root. The log includes the author and committer addresses that will be visible in the public history. Review them before publishing.

```powershell
git status --short --branch
git log --reverse --format="%h %s | %ae | %ce"
git remote -v
```

Confirm the branch is `main` and every intended change has been committed. If there is no remote, [create a public GitHub repository](https://github.com/new?name=veridex) named `veridex`. Leave README, license and .gitignore initialization off so the repository starts empty. Copy its HTTPS URL.

```powershell
$repo = Read-Host "Paste the empty GitHub repository HTTPS URL"
git remote add origin $repo
git remote get-url origin
```

If `origin` already exists, skip the add step. Confirm the printed URL points to your intended repository. One push publishes every commit on the branch.

```powershell
git push -u origin main
git rev-parse HEAD
git ls-remote origin refs/heads/main
```

The two commit IDs should match. Open the repository in a signed-out browser and follow the README from the top. If Git rejects the push because the remote already has commits, inspect that history before proceeding. Avoid force-pushing.

## Explain it without notes

Describe one request from click to database and back. Explain why evidence is embedded, how a duplicate is detected, how changing a source affects a review and which test demonstrates this. Explain one specific Code0 suggestion you checked independently. State what you would change before offering the app to multiple users.
