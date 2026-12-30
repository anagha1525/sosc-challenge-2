/* ================= script.js =================
   Read top to bottom. Six parts:
   1 DATA      - problems, answers, checklist, cheats
   2 HELPERS   - storage, toast, copy, command boxes
   3 FIXES     - cards, search, side panel, "still stuck"
   4 CHECK     - read pasted Git output, score the checklist
   5 CHECKLIST - ticks, progress, submit report
   6 START     - cheat sheet, menu, keys, first render
================================================ */

/* ---------- 1. DATA ---------- */

const CATS = [
  { id:"all", name:"All", icon:"🧰", color:"#FF8A3D" },
  { id:"conflicts", name:"Merge conflicts", icon:"🔀", color:"#FF5C2B" },
  { id:"pr", name:"Pull requests", icon:"📬", color:"#4C9AFF" },
  { id:"push", name:"Push problems", icon:"📤", color:"#FFB020" },
  { id:"fork", name:"Forks & remotes", icon:"🍴", color:"#FF3D9A" },
  { id:"branch", name:"Branches", icon:"🌿", color:"#3DDC84" },
  { id:"commit", name:"Commits", icon:"✏️", color:"#A78BFA" },
  { id:"ci", name:"Checks & CI", icon:"🧪", color:"#22D3EE" }
];

/* Each step: title, text (optional), cmd (optional), warn (optional).
   {branch} {repo} {upstream} {file} are replaced with the user's names. */
const PROBLEMS = [
  { id:"pr-conflict", cat:"conflicts", time:"10 min", title:"GitHub says my pull request has conflicts",
    err:"This branch has conflicts that must be resolved.",
    chips:["I don't have upstream","I'm stuck in an editor","The markers are still there"],
    why:"While your PR waited, someone changed the same lines of the same file. Git merges most things automatically but refuses to guess when two people edited one spot. Resolving means telling Git which version survives.",
    steps:[
      { title:"Switch to your PR branch", text:"Its name is at the top of the PR page.", cmd:"git switch {branch}" },
      { title:"Download the newest changes", text:"Forked project → upstream. Direct clone → origin.", cmd:"git fetch upstream" },
      { title:"Merge main into your branch", cmd:"git merge upstream/main", warn:"Git prints CONFLICT and stops. That is expected — nothing is broken." },
      { title:"Clean up each conflicted file", text:"Keep the code that should survive, then delete the marker lines themselves.", example:"<<<<<<< HEAD\nyour version\n=======\ntheir version\n>>>>>>> upstream/main" },
      { title:"Tell Git the file is fixed", cmd:"git add {file}" },
      { title:"Finish the merge", cmd:'git commit -m "Merge main and resolve conflicts"' },
      { title:"Push — the PR updates itself", cmd:"git push origin {branch}" }
    ],
    done:"The red banner disappears and GitHub says the branch has no conflicts.",
    tip:"Sync with main every few days while the PR is open. Small PRs conflict far less." },

  { id:"pull-conflict", cat:"conflicts", time:"8 min", title:"git pull stopped with CONFLICT",
    err:"CONFLICT (content): Merge conflict in app.js\nAutomatic merge failed; fix conflicts and then commit.",
    chips:["local changes would be overwritten","I'm stuck in an editor","I want to undo everything"],
    why:"git pull downloads, then merges. The download worked; the merge hit lines changed in both places. Your files are safe — Git paused so you can decide.",
    steps:[
      { title:"See which files need attention", cmd:"git status" },
      { title:"Open a conflicted file", text:"VS Code offers Accept Current / Incoming / Both above each block." },
      { title:"Edit until it reads like normal code", text:"Remove every marker line, keep the correct logic, save." },
      { title:"Mark it resolved", cmd:"git add {file}" },
      { title:"Commit the finished merge", cmd:'git commit -m "Resolve merge conflict"' }
    ],
    done:"git status says working tree clean and no markers remain.",
    tip:"Pull before you start each day. Conflicts shrink when changes are small." },

  { id:"abort-merge", cat:"conflicts", time:"2 min", title:"I'm lost in a merge — take me back",
    err:"error: you need to resolve your current index first",
    chips:["Nothing happened","I lost my commits","not a git repository"],
    why:"Git keeps a before-snapshot whenever a merge or rebase starts. One command rewinds to it. Aborting is the undo button, not failure.",
    steps:[
      { title:"Check what is paused", text:"'Unmerged paths' = merge. 'rebase in progress' = rebase.", cmd:"git status" },
      { title:"Abort a merge", cmd:"git merge --abort" },
      { title:"Or abort a rebase", cmd:"git rebase --abort" },
      { title:"Confirm you are back to normal", cmd:"git status" }
    ],
    done:"No merging or rebasing in git status; your work is where it was.",
    tip:"Before anything risky: git branch backup. A free save point." },

  { id:"rebase-conflict", cat:"conflicts", time:"10 min", title:"A rebase stopped on a conflict",
    err:"error: could not apply a1b2c3d...\nResolve conflicts, then run git rebase --continue.",
    chips:["I want to undo everything","The markers are still there","It still says rejected"],
    why:"Rebase replays your commits one at a time onto new main. It stopped because one commit no longer applies cleanly. You may repeat this once per commit.",
    steps:[
      { title:"See which commit is stuck", cmd:"git status" },
      { title:"Fix the markers in the listed files", text:"Keep the right code, delete the marker lines." },
      { title:"Mark them resolved", cmd:"git add {file}" },
      { title:"Continue", cmd:"git rebase --continue", warn:"If the next commit also conflicts, repeat steps 2–4. That is normal." },
      { title:"Or skip a commit you no longer need", cmd:"git rebase --skip" },
      { title:"Push the rewritten branch", cmd:"git push --force-with-lease origin {branch}", warn:"Only on a branch you own alone. Never main." }
    ],
    done:"No rebase in progress, and the PR shows a clean linear history.",
    tip:"Merge is friendlier than rebase for beginners. Rebase when the project asks." },

  { id:"update-pr", cat:"pr", time:"4 min", title:"A reviewer asked for changes",
    err:'✗ Changes requested — "Could you also handle empty input?"',
    chips:["My PR is not updated","It still says rejected","pre-commit hook failed"],
    why:"A PR is a live view of your branch, not a snapshot. Every commit you push to that branch appears automatically. Never close it and open a new one for feedback.",
    steps:[
      { title:"Switch to the same branch", cmd:"git switch {branch}" },
      { title:"Make the edits", text:"Same files, same branch." },
      { title:"Commit the fixes", cmd:'git add {file}\ngit commit -m "Handle empty input (review feedback)"' },
      { title:"Push to the same branch", cmd:"git push origin {branch}" },
      { title:"Reply on GitHub", text:"Answer each comment, then click Re-request review." }
    ],
    done:"Your new commit appears in the Commits tab and the diff updates.",
    tip:"Push unfinished work as a Draft PR if you want early feedback." },

  { id:"wrong-files", cat:"pr", time:"8 min", title:"My PR contains files I never meant to change",
    err:"Files changed: 27 — node_modules/, .DS_Store, debug.log…",
    chips:["nothing to commit","pathspec did not match","I deleted the wrong file"],
    why:"git add . stages everything, including junk and dependencies. Stop tracking them while keeping them on disk, then teach Git to ignore them.",
    steps:[
      { title:"Switch to your branch", cmd:"git switch {branch}" },
      { title:"Stop tracking the junk", text:"--cached keeps the file on your computer. Use -r for a folder.", cmd:"git rm --cached debug.log\ngit rm -r --cached node_modules", warn:"Only untrack files that should never be in the repo." },
      { title:"Ignore them permanently", text:"Open .gitignore and add one pattern per line: node_modules/ , debug.log , .DS_Store" },
      { title:"Commit the cleanup", cmd:'git add .gitignore\ngit commit -m "Remove accidental files and update .gitignore"' },
      { title:"Push and re-check Files changed", cmd:"git push origin {branch}" }
    ],
    done:"The Files changed tab lists only the files you meant to edit.",
    tip:"Run git status before every commit. Add .gitignore at project start." },

  { id:"out-of-date", cat:"pr", time:"5 min", title:"My branch is out of date with the base branch",
    err:"This branch is out-of-date with the base branch. [Update branch]",
    chips:["already up to date","I don't have upstream","need to specify how to reconcile"],
    why:"Main moved forward after you branched. Updating brings main's new commits into your branch so the PR is tested against current code.",
    steps:[
      { title:"Switch to your branch", cmd:"git switch {branch}" },
      { title:"Fetch the newest main", cmd:"git fetch upstream" },
      { title:"Merge it in", cmd:"git merge upstream/main", warn:"If a conflict appears, follow the conflicts fix, then return here." },
      { title:"Push", cmd:"git push origin {branch}" }
    ],
    done:"The banner disappears and CI re-runs against the newest main.",
    tip:"With no conflicts, GitHub's Update branch button does this for you." },

  { id:"squash", cat:"pr", time:"8 min", title:"The maintainer asked me to squash my commits",
    err:'"Please squash these 9 commits into one before we merge."',
    chips:["I'm stuck in an editor","I lost my commits","force push"],
    why:"Projects like one logical change per commit. Squashing folds commits together while keeping every line of code. A soft reset does it without an interactive editor.",
    steps:[
      { title:"Back up first", cmd:"git branch backup-{branch}" },
      { title:"Get the current base", cmd:"git fetch upstream" },
      { title:"Fold your commits back into staging", text:"--soft moves the label only. Every edit stays staged.", cmd:"git reset --soft upstream/main" },
      { title:"Make one clean commit", cmd:'git commit -m "fix: validate empty input (#123)"' },
      { title:"Update your PR branch", cmd:"git push --force-with-lease origin {branch}", warn:"Safe on your own PR branch. It refuses if someone else pushed meanwhile." }
    ],
    done:"The Commits tab shows one commit; Files changed is unchanged.",
    tip:"If it looks wrong: git reset --hard backup-{branch} restores the original." },

  { id:"push-rejected", cat:"push", time:"5 min", title:"Push rejected — remote contains work I don't have",
    err:"! [rejected] main -> main (fetch first)\nerror: failed to push some refs",
    chips:["It still says rejected","need to specify how to reconcile","local changes would be overwritten"],
    why:"Someone (or you elsewhere, or a GitHub web edit) added commits after your last sync. Git refuses to overwrite them. Combine first, then push.",
    steps:[
      { title:"Pull the remote's commits", cmd:"git pull origin {branch}" },
      { title:"If an editor opens, save and close", text:"The default merge message is fine.", warn:"Stuck in Vim? Press Esc, type :wq, press Enter." },
      { title:"Resolve conflicts if any appear", text:"Then commit and continue." },
      { title:"Push again", cmd:"git push origin {branch}" }
    ],
    done:"The push prints your branch name with no 'rejected'.",
    tip:"Pull before you start and before you push." },

  { id:"auth-failed", cat:"push", time:"10 min", title:"GitHub says password authentication was removed",
    err:"remote: Support for password authentication was removed.\nfatal: Authentication failed",
    chips:["authentication failed","Permission denied (publickey)","denied to my username"],
    why:"GitHub no longer accepts your account password over HTTPS. Use a personal access token, or the GitHub CLI which stores the login for you.",
    steps:[
      { title:"Easy road: GitHub CLI", text:"Install from cli.github.com, then choose GitHub.com → HTTPS → browser login.", cmd:"gh auth login" },
      { title:"Or create a token", text:"Settings → Developer settings → Personal access tokens (classic). Tick repo, copy it once." },
      { title:"Use the token as your password", text:"Username = your GitHub username. Nothing shows while you paste — that is normal." },
      { title:"Let Git remember it — run only your system's line", cmd:"git config --global credential.helper manager" },
      { title:"macOS instead?", cmd:"git config --global credential.helper osxkeychain" },
      { title:"Linux instead?", cmd:'git config --global credential.helper "cache --timeout=86400"' },
      { title:"Push again", cmd:"git push" }
    ],
    done:"Push works without a password prompt.",
    tip:"Tokens are passwords. Never commit one." },

  { id:"large-file", cat:"push", time:"10 min", title:"Push rejected — file is bigger than 100 MB",
    err:"remote: error: File data/big.csv is 156 MB; exceeds GitHub's limit of 100 MB",
    chips:["It still says rejected","I lost my commits","nothing to commit"],
    why:"GitHub blocks files over 100 MB. Deleting it in a new commit is not enough — it still lives inside the older commit you are pushing.",
    steps:[
      { title:"Back up your branch", cmd:"git branch backup-{branch}" },
      { title:"Check the file is only in recent commits", cmd:"git log --oneline -5", warn:"If it was added long ago, ask a maintainer about git filter-repo." },
      { title:"Fold the commits back, keeping all files", cmd:"git reset --soft origin/main" },
      { title:"Unstage the big file", cmd:"git restore --staged data/big.csv" },
      { title:"Ignore it", text:"Add data/big.csv to .gitignore, then stage that file.", cmd:"git add .gitignore" },
      { title:"Recommit and push", cmd:'git commit -m "Add analysis script"\ngit push origin {branch}' }
    ],
    done:"The push completes; the big file stays on disk but not in Git.",
    tip:"Need to share big data? Ask about Git LFS or release attachments." },

  { id:"secret-leak", cat:"push", time:"12 min", title:"I committed an API key or .env file",
    err:"remote: error: GH013 Push cannot contain secrets",
    chips:["It still says rejected","I lost my commits","force push"],
    why:"Assume a pushed secret is already compromised — bots scrape public commits within minutes. Rotating the key is the real fix; removing it from Git is secondary.",
    steps:[
      { title:"Revoke the key at its provider first", text:"Dashboard → revoke and reissue. Do this before anything else.", warn:"A force-pushed secret can persist in forks and caches. Rotation is mandatory." },
      { title:"Stop tracking the file", cmd:"git rm --cached .env" },
      { title:"Ignore it", text:"Add .env to .gitignore; keep .env.example with fake values.", cmd:"git add .gitignore" },
      { title:"If it is only in your last commit, fold it away", cmd:"git reset --soft HEAD~1" },
      { title:"Recommit without the secret", cmd:'git add {file}\ngit commit -m "Load config from environment"' },
      { title:"Update your branch", cmd:"git push --force-with-lease origin {branch}", warn:"If it reached main or another repo, tell a maintainer immediately." }
    ],
    done:"The key is revoked, the file is untracked and ignored, and the diff is clean.",
    tip:"Use .env plus .gitignore from day one, and enable GitHub push protection." },

  { id:"permission-denied", cat:"fork", time:"8 min", title:"Permission denied pushing to a repo I don't own",
    err:"remote: Permission to org/project.git denied to yourname.\nfatal: ... error: 403",
    chips:["denied to my username","Permission denied (publickey)","src refspec does not match"],
    why:"You cloned the project directly. Strangers cannot push to other people's repositories. Fork it, push to your copy, send a pull request.",
    steps:[
      { title:"Fork on GitHub", text:"Click Fork on the project page." },
      { title:"Point origin at your fork", cmd:"git remote set-url origin https://github.com/{repo}.git" },
      { title:"Keep the original as upstream", cmd:"git remote add upstream https://github.com/{upstream}.git" },
      { title:"Push to your fork", cmd:"git push -u origin {branch}" },
      { title:"Open the pull request", text:"Base = original/main, compare = your branch." }
    ],
    done:"The push succeeds to your fork and the PR appears on the original repo.",
    tip:"Fork first, then clone your fork." },

  { id:"sync-fork", cat:"fork", time:"6 min", title:"My fork is behind the original repository",
    err:"This branch is 23 commits behind original:main",
    chips:["upstream does not appear to be a git repository","already up to date","refusing to merge unrelated histories"],
    why:"A fork is a photo taken the day you forked it. Connect the original as upstream, pull its commits, push them to your fork.",
    steps:[
      { title:"Check your remotes", cmd:"git remote -v" },
      { title:"Register the original once", cmd:"git remote add upstream https://github.com/{upstream}.git" },
      { title:"Download its work", cmd:"git fetch upstream" },
      { title:"Update local main", cmd:"git switch main\ngit merge upstream/main" },
      { title:"Push to your fork", cmd:"git push origin main" }
    ],
    done:"Your fork says it is even with original:main.",
    tip:"GitHub's Sync fork button does this server-side; then git pull locally." },

  { id:"wrong-branch", cat:"branch", time:"5 min", title:"I made my changes on the wrong branch",
    err:"git status on main shows edits that belong on a feature branch",
    chips:["local changes would be overwritten","I lost my commits","pathspec did not match"],
    why:"Uncommitted edits float in your working folder and can be carried elsewhere. Committed work is just a label — move the label, not the work.",
    steps:[
      { title:"Not committed, branch doesn't exist? Create it", text:"Your edits come along automatically.", cmd:"git switch -c {branch}" },
      { title:"Not committed, branch exists? Pocket the edits", cmd:'git stash push -m "my edits"\ngit switch {branch}\ngit stash pop' },
      { title:"Already committed on main? Label the commit first", cmd:"git branch {branch}" },
      { title:"Then rewind main to the server", cmd:"git fetch origin\ngit reset --hard origin/main", warn:"--hard discards uncommitted edits on main. Your commit is safe on the new branch — that is why step 3 comes first." },
      { title:"Switch and push", cmd:"git switch {branch}\ngit push -u origin {branch}" }
    ],
    done:"main matches the server; your work lives on the feature branch.",
    tip:"Branch first, edit second." },

  { id:"ci-failing", cat:"ci", time:"10 min", title:"The PR checks are failing (red ✗)",
    err:"Some checks were not successful — 1 failing, 2 successful",
    chips:["pre-commit hook failed","nothing to commit","It still says rejected"],
    why:"GitHub ran the project's tests, linter or build against your branch. The summary line is never the real error — the answer is inside the job log.",
    steps:[
      { title:"Open the failing job", text:"Click Details next to the red check, expand the red step, read the FIRST error." },
      { title:"Run the same checks locally", cmd:"npm test" },
      { title:"Or the linter", cmd:"npm run lint" },
      { title:"Fix the real failure, then commit", cmd:'git add {file}\ngit commit -m "Fix lint errors"' },
      { title:"Push — checks re-run automatically", cmd:"git push origin {branch}" }
    ],
    done:"All checks show a green tick and the merge button becomes available.",
    tip:"If a check fails on main too, it is not your fault — say so politely in the PR." }
];

/* Follow-up answers: matched against words the user types. */
const ANSWERS = [
  { keys:["not a git repository","not a git repo"], title:"Your terminal isn't inside the project folder",
    why:"Git looks for a hidden .git folder in your current directory. A new terminal usually opens in your home folder instead.",
    steps:[["See where you are.","pwd"],["Move into the project.","cd {repo}"],["Check Git is happy.","git status"]] },
  { keys:["upstream does not appear","don't have upstream","no upstream","no such remote","unknown revision","upstream"], title:"The nickname 'upstream' doesn't exist yet",
    why:"Git creates only one remote nickname for you: origin. 'upstream' is one you add by hand, once.",
    steps:[["List your nicknames.","git remote -v"],["Add the original.","git remote add upstream https://github.com/{upstream}.git"],["Fetch it.","git fetch upstream"]] },
  { keys:["stuck in an editor","stuck in","vim",":wq","can't type","editor opened","nano","merge message"], title:"Git opened a text editor and is waiting",
    why:"Git wants a message and opened your default editor inside the terminal. In Vim, typing does nothing until you switch modes.",
    steps:[["Accept: press Esc, type :wq, press Enter. (nano: Ctrl+O, Enter, Ctrl+X.)"],["Cancel: press Esc, type :q!, press Enter."],["Use a friendly editor from now on.",'git config --global core.editor "code --wait"']] },
  { keys:["local changes would be overwritten","commit your changes or stash","please commit or stash","would be overwritten"], title:"Uncommitted edits are in the way",
    why:"The pull needs to change files you edited but never committed. Git refuses rather than destroy your work.",
    steps:[["See the files.","git status"],["Pocket the edits.",'git stash push -m "before updating"'],["Do the update.","git pull"],["Bring them back.","git stash pop"]] },
  { keys:["need to specify how to reconcile","divergent branches","pull.rebase"], title:"Git is asking how to combine histories",
    why:"Both sides have new commits. Newer Git refuses to guess between merge and rebase. It is a one-time preference question.",
    steps:[["Choose merge — safest for beginners.","git config --global pull.rebase false"],["Pull again.","git pull"]] },
  { keys:["refusing to merge unrelated histories","unrelated histories"], title:"The two repositories share no starting point",
    why:"GitHub created the repo with a README while you separately ran git init locally. Neither history descends from the other.",
    steps:[["Allow them to join.","git pull origin main --allow-unrelated-histories"],["Resolve, then commit.",'git add .\ngit commit -m "Join local and remote history"'],["Push.","git push -u origin main"]] },
  { keys:["src refspec","does not match any"], title:"Git can't find a branch with that name",
    why:"Either the name is spelled differently, or you have no commits yet — a branch does not exist until its first commit.",
    steps:[["Check the exact name.","git branch --show-current"],["If empty, make a first commit.",'git add .\ngit commit -m "First commit"'],["Push the real name.","git push -u origin {branch}"]] },
  { keys:["pathspec","did not match any file"], title:"That file or branch name doesn't exist from here",
    why:"Git paths are relative to your current folder, and names are case-sensitive.",
    steps:[["See real file names.","git status"],["See real branch names.","git branch -a"],["Copy the exact name from that output."]] },
  { keys:["please tell me who you are","user.email","identity unknown","empty ident"], title:"Git doesn't know who to credit",
    why:"Every commit stores a name and email. This is local configuration, not a login.",
    steps:[["Set them.",'git config --global user.name "Your Name"'],["And your GitHub email.",'git config --global user.email "you@example.com"'],["Commit again.",'git commit -m "Your message"']] },
  { keys:["nothing to commit","working tree clean","nothing happened","no changes added"], title:"Git sees no new changes to save",
    why:"Either the edits are already committed, you edited a different folder, or the file is ignored by .gitignore.",
    steps:[["Check state and folder.","git status"],["Check if already saved.","git log --oneline -3"],["Check if it is ignored.","git check-ignore -v {file}"]] },
  { keys:["authentication failed","password","token","401","publickey","ssh"], title:"GitHub rejected your credentials",
    why:"Over HTTPS GitHub wants a token, not your account password. An SSH address needs a registered key. Switching to HTTPS is the quickest way out.",
    steps:[["Check the address.","git remote -v"],["Switch to HTTPS if it starts with git@.","git remote set-url origin https://github.com/{repo}.git"],["Log in once with the CLI.","gh auth login"],["Push again.","git push"]] },
  { keys:["denied to","permission to","403","permission denied"], title:"Pushing to a repository you don't own",
    why:"GitHub knows who you are but you have no write access. Fork, push to your copy, open a PR.",
    steps:[["Fork on GitHub first."],["Point origin at your fork.","git remote set-url origin https://github.com/{repo}.git"],["Push.","git push -u origin {branch}"]] },
  { keys:["<<<<<<<","conflict markers","markers","unmerged","both modified"], title:"The conflict isn't marked as resolved",
    why:"A conflict stays open until the marker lines are gone AND you run git add on that file.",
    steps:[["List unmerged files.","git status"],["Delete every marker line, keeping the correct code."],["Mark resolved.","git add {file}"],["Finish.","git commit"]] },
  { keys:["already up to date","already up-to-date"], title:"You pulled from a place with nothing new",
    why:"Most often you pulled from your own fork (origin), which is behind, instead of the original (upstream).",
    steps:[["Check the addresses.","git remote -v"],["Fetch the original.","git fetch upstream"],["Merge it.","git merge upstream/main"]] },
  { keys:["pr is not updated","not updated","everything up-to-date","not showing my commit"], title:"Your commit went where the PR isn't watching",
    why:"A PR follows one branch on one fork. A different branch or remote will not update it.",
    steps:[["Check your branch.","git branch --show-current"],["Check the commit exists here.","git log --oneline -3"],["Push that branch.","git push origin {branch}"]] },
  { keys:["undo everything","lost","deleted","gone","disappeared","reflog","panic","ruined"], title:"Breathe — your commits are almost certainly still there",
    why:"Git keeps a private diary called the reflog for about 90 days. Reset, rebase and deleted branches all leave entries.",
    steps:[["Open the diary.","git reflog"],["Create a branch at the good moment.","git branch rescue HEAD@{2}"],["Inspect it.","git switch rescue"]],
    warn:"Uncommitted edits that were never staged are the one thing Git cannot recover. Check your editor's local history." },
  { keys:["index.lock","unable to create","file exists"], title:"A leftover lock file is blocking Git",
    why:"Git writes .git/index.lock during operations. If one crashed, the file stays and blocks everything else.",
    steps:[["Close other terminals, GUIs and editors first."],["macOS / Linux:","rm .git/index.lock"],["Windows:","del .git\\index.lock"],["Check.","git status"]],
    warn:"Only delete it when no Git command is running." },
  { keys:["pre-commit","husky","hook","lint","eslint","prettier","checks were not successful","failing"], title:"Automatic checks blocked you",
    why:"The project runs formatting, linting or tests before commits and in CI. The useful error is above the word 'hook' or inside the job log.",
    steps:[["Run the checks yourself.","npm run lint"],["And the tests.","npm test"],["Fix what they list, then commit again.",'git add {file}\ngit commit -m "Fix lint errors"']],
    warn:"Do not use --no-verify to skip them — CI runs the same checks and the PR will fail anyway." },
  { keys:["rejected","fetch first","non-fast-forward","failed to push"], title:"The remote moved again — or you pulled a different branch",
    why:"If a pull didn't fix it, you probably pulled one branch and pushed another. They must match exactly.",
    steps:[["Check your branch.","git branch --show-current"],["Pull that same branch.","git pull origin {branch}"],["Push it.","git push origin {branch}"]] },
  { keys:["force push","force-with-lease","--force","force","squash","too many commits"], title:"You rewrote commits already on the server",
    why:"After amend, reset, rebase or squash your history differs from the remote. On your own PR branch a careful force-push is correct.",
    steps:[["Confirm the branch is yours alone.","git branch --show-current"],["Push with the safety belt.","git push --force-with-lease origin {branch}"]],
    warn:"--force-with-lease refuses if someone else pushed meanwhile. Never force-push main." }
];

/* The 20 checklist steps. test(f) returns pass / fail / ask + a note.
   "ask" is honest: the pasted output genuinely cannot prove it. */
const PHASES = [
  { title:"Get ready", sub:"fork → clone → connect", icon:"🍴", color:"#FFB020" },
  { title:"Make the change", sub:"fresh branch, small edits", icon:"🌿", color:"#3DDC84" },
  { title:"Open the pull request", sub:"push, describe, double-check", icon:"📬", color:"#4C9AFF" },
  { title:"After the review", sub:"respond, update, be kind", icon:"💬", color:"#A78BFA" }
];
const pass = note => ({ s:"pass", note });
const fail = note => ({ s:"fail", note });
const ask  = note => ({ s:"ask",  note });
const owner = slug => (slug || "").split("/")[0];

const CHECKS = [
  { p:0, text:"Fork the project on GitHub.", must:true, fix:"permission-denied",
    why:"Without your own copy you have nowhere to push — you cannot write to someone else's repo.",
    test:f => !f.upstream ? ask("No upstream remote, so I can't compare owners.")
      : owner(f.origin) !== owner(f.upstream) ? pass("origin "+f.origin+" · upstream "+f.upstream)
      : fail("origin and upstream have the same owner — you cloned the original, not a fork.") },
  { p:0, text:"Clone YOUR fork, not the original.", must:true, fix:"permission-denied",
    cmd:"git clone https://github.com/{repo}.git",
    why:"Cloning the original leaves origin pointing somewhere you cannot push, causing a 403 later.",
    test:f => f.origin ? pass("origin → "+f.origin) : fail("No origin remote in your output.") },
  { p:0, text:"Add the original repo as upstream.", fix:"sync-fork",
    cmd:"git remote add upstream https://github.com/{upstream}.git",
    why:"Without upstream you cannot pull the original's newest commits, so your branch drifts out of date.",
    test:f => f.upstream ? pass("upstream → "+f.upstream) : fail("No remote named 'upstream'.") },
  { p:0, text:"Check the wiring: origin = fork, upstream = original.", fix:"sync-fork",
    cmd:"git remote -v",
    why:"Ten seconds of checking prevents pushing your work to the wrong place.",
    test:f => f.origin && f.upstream ? pass("Both remotes present and distinct.") : ask("Add the missing remote, then re-check.") },
  { p:0, text:"Set your name and email (an email on your GitHub account).", must:true,
    cmd:'git config --global user.email "you@example.com"',
    why:"Commits with an unrecognised email do not link to your profile or count as contributions.",
    test:f => f.email ? pass("user.email = "+f.email) : ask("git config user.email printed nothing — set it, then re-check.") },

  { p:1, text:"Update main before you start.", must:true, fix:"out-of-date",
    cmd:"git switch main\ngit pull upstream main",
    why:"Branching from stale main is the number one cause of conflicts and stray commits in a PR.",
    test:f => f.behind > 0 ? fail("Your branch is behind its remote by "+f.behind+" commit(s).")
      : ask("Output can't show what main looked like when you started. Confirm you pulled first.") },
  { p:1, text:"Create a branch with a clear name.", must:true, fix:"wrong-branch",
    cmd:"git switch -c {branch}",
    why:"Commits made on main cannot become a clean pull request.",
    test:f => f.detached ? fail("HEAD is detached — you are not on any branch.")
      : !f.branch ? ask("Could not read your branch name.")
      : (f.branch === "main" || f.branch === "master") ? fail("You are on '"+f.branch+"'. Create a feature branch.")
      : pass("On branch '"+f.branch+"'.") },
  { p:1, text:"Read CONTRIBUTING.md and the whole issue thread.",
    why:"Projects close PRs that skip their setup, style or commit-message rules.",
    test:() => ask("Only you can confirm you read it.") },
  { p:1, text:"Keep it small: one issue, one PR. Run the tests.", must:true, fix:"ci-failing",
    why:"A PR that breaks tests or mixes unrelated changes gets sent back for rework.",
    test:f => f.stray.length ? fail(f.stray.length+" unwanted file(s) in your working tree — clean them up.")
      : ask("Run the project's tests and confirm they pass.") },
  { p:1, text:"Commit with a clear message.", must:true, fix:"squash",
    cmd:'git add {file}\ngit commit -m "fix: validate empty input (#123)"',
    why:"Nothing can be pushed until it exists as a commit.",
    test:f => f.commits === 0 ? fail("No commits found in your log.")
      : (f.lastMsg.length < 12 || /^(wip|fix|update|changes|test|asdf)$/i.test(f.lastMsg.trim()))
        ? fail('Last message is vague: "'+f.lastMsg+'". Say what and why.')
        : pass('Last message: "'+f.lastMsg+'"') },

  { p:2, text:"Push your branch to your fork.", must:true, fix:"push-rejected",
    cmd:"git push -u origin {branch}",
    why:"GitHub can only see commits that have been pushed.",
    test:f => f.ahead > 0 ? fail("You are ahead of origin by "+f.ahead+" commit(s) — not pushed.")
      : f.tracking ? pass("Branch tracks origin and is up to date.")
      : fail("Your branch has no origin/ counterpart — it has never been pushed.") },
  { p:2, text:"Open the PR with base = original/main.", must:true,
    why:"The wrong base fills your PR with other people's commits and an unreviewable diff.",
    test:() => ask("Check the PR page: base must be the original repo's main.") },
  { p:2, text:"Describe what and why. Add 'Fixes #123'.",
    why:"Reviewers cannot approve what they do not understand, and 'Fixes #123' closes the issue automatically.",
    test:() => ask("Only you can confirm the description.") },
  { p:2, text:"Scan Files changed for stray files.", must:true, fix:"wrong-files",
    why:"node_modules, .env and editor junk are the most common beginner PR mistake.",
    test:f => f.stray.length ? fail("Found: "+f.stray.slice(0,3).join(", "))
      : f.parsed ? pass("No junk, secrets or generated folders in your status output.")
      : ask("Paste the status section so I can look.") },
  { p:2, text:"Tick 'Allow edits by maintainers'.",
    why:"Maintainers can push small fixes to your branch instead of asking for another round.",
    test:() => ask("Only you can confirm this on GitHub.") },

  { p:3, text:"Reply to every comment, even just 'Done ✅'.", fix:"update-pr",
    why:"Silence looks like abandonment; a one-line reply keeps the review moving.",
    test:() => ask("Only you can confirm this.") },
  { p:3, text:"Push fixes to the same branch.", must:true, fix:"update-pr",
    cmd:'git add {file}\ngit commit -m "Address review feedback"\ngit push',
    why:"Feedback is not addressed until a new commit lands on the branch the PR watches.",
    test:f => f.ahead > 0 ? fail(f.ahead+" local commit(s) still not pushed.")
      : f.tracking ? pass("Everything is pushed to origin.") : ask("Push status unknown.") },
  { p:3, text:"Resolve conflicts if GitHub shows them.", must:true, fix:"pr-conflict",
    why:"GitHub cannot merge a conflicted PR, however good the code.",
    test:f => f.conflicts.length ? fail("Unmerged files: "+f.conflicts.slice(0,3).join(", "))
      : f.parsed ? pass("No unmerged files reported.") : ask("Paste the conflicts section to verify.") },
  { p:3, text:"Click 'Re-request review' when ready.",
    why:"A push alone does not notify the reviewer that you are done.",
    test:() => ask("Only you can confirm this.") },
  { p:3, text:"Wait kindly. One polite ping after a week.",
    why:"Maintainers are volunteers; a single friendly nudge is the accepted norm.",
    test:() => ask("Only you can confirm this.") }
];

const CHEATS = [
  { title:"Look around", icon:"🔍", rows:[
    ["git status","What changed, what is staged, which branch. Run it constantly."],
    ["git log --oneline -10","The last ten commits, one line each."],
    ["git diff","Your unstaged changes, line by line."],
    ["git diff --staged","What goes into the next commit."],
    ["git remote -v","Which servers this repo talks to."]]},
  { title:"Save your work", icon:"💾", rows:[
    ["git add {file}","Stage one file."],
    ['git commit -m "message"',"Save a snapshot with a message."],
    ["git push origin {branch}","Send your commits to your fork."],
    ["git pull origin {branch}","Fetch and merge the remote's new commits."],
    ["git restore --staged {file}","Unstage a file, keep the edits."]]},
  { title:"Branches & syncing", icon:"🌿", rows:[
    ["git switch -c {branch}","Create a branch and move to it."],
    ["git fetch upstream","Download the original repo's newest commits."],
    ["git merge upstream/main","Bring those commits into your branch."],
    ["git stash","Pocket edits. Bring them back with git stash pop."],
    ["git branch backup-{branch}","A free save point before anything risky."]]},
  { title:"Fix mistakes", icon:"⏪", rows:[
    ["git reset --soft HEAD~1","Undo the last commit, keep changes staged."],
    ["git revert HEAD","Safely undo a pushed commit by adding its opposite."],
    ['git commit --amend -m "new message"',"Rewrite the last commit message."],
    ["git merge --abort","Cancel a merge and return to before it."],
    ["git reflog","The diary of everywhere your branch has been."]]}
];

/* Six read-only commands. The echo markers make the output easy to split. */
const DIAG = [
  "echo --- branch", "git branch --show-current",
  "echo --- status", "git status --short --branch",
  "echo --- remotes", "git remote -v",
  "echo --- log", "git log --oneline -5",
  "echo --- email", "git config user.email",
  "echo --- conflicts", "git diff --name-only --diff-filter=U"
].join("\n");

const SAMPLE = [
  "--- branch","fix/empty-input",
  "--- status","## fix/empty-input"," M src/validate.js","?? node_modules/","?? .DS_Store",
  "--- remotes","origin  https://github.com/you/cool-project.git (fetch)","origin  https://github.com/you/cool-project.git (push)",
  "--- log","a1b2c3d fix","9f8e7d6 Update README",
  "--- email","you@example.com",
  "--- conflicts"
].join("\n");

const DEFAULTS = { branch:"fix/my-change", repo:"you/project", upstream:"org/project", file:"src/app.js" };
const JUNK = [/node_modules\//, /\.env$/, /\.DS_Store$/i, /thumbs\.db$/i, /\.log$/, /\.swp$/, /(^|\/)dist\//, /(^|\/)build\//, /__pycache__\//, /\.pem$/, /id_rsa/];
const DANGER = /reset --hard|push --force|push -f |clean -fd|rm -rf|branch -D|rebase --skip/;

/* ---------- 2. HELPERS ---------- */

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

let state = { names:{...DEFAULTS}, ticks:[], steps:{}, threads:{}, facts:null };
try {
  const stored = JSON.parse(localStorage.getItem("gitHelper") || "null");
  if (stored) state = Object.assign(state, stored);
} catch (e) { /* private mode: run in memory */ }
function save() { try { localStorage.setItem("gitHelper", JSON.stringify(state)); } catch (e) {} }

let toastTimer;
function toast(msg, actionLabel, action) {
  const box = $("toast");
  box.innerHTML = "<span>" + esc(msg) + "</span>";
  if (actionLabel) {
    const b = document.createElement("button");
    b.textContent = actionLabel;
    b.onclick = () => { action(); box.classList.remove("show"); };
    box.appendChild(b);
  }
  box.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove("show"), actionLabel ? 6000 : 2800);
}

/* Replace {branch} etc. with the user's real names. */
function fill(text) {
  return text.replace(/\{(\w+)\}/g, (whole, key) => state.names[key] || DEFAULTS[key] || whole);
}
/* Same, but keep placeholders visually marked when still unset. */
function codeHTML(raw) {
  return esc(raw).replace(/\{(\w+)\}/g, (whole, key) => {
    const value = state.names[key] || DEFAULTS[key];
    return value === DEFAULTS[key] ? '<span class="ph">' + esc(value) + "</span>" : esc(value);
  });
}

/* One copy button PER command line, so copying can never run a neighbour. */
function cmdBox(raw, label) {
  const rows = raw.split("\n").filter(line => line.trim()).map(line => {
    const risky = DANGER.test(line);
    return '<div class="cmd-row' + (risky ? " danger" : "") + '"><code>' + codeHTML(line) + "</code>" +
      '<button class="copy" type="button" data-cmd="' + esc(line) + '">' + (risky ? "⚠ Copy" : "⧉ Copy") + "</button></div>";
  }).join("");
  const hint = /\{\w+\}/.test(raw) ? '<div class="cmd-hint">Purple italics are placeholders — fill in Your names above.</div>' : "";
  return '<div class="cmd"><div class="cmd-head"><span class="cmd-l">' + esc(label || "terminal") + "</span></div>" + rows + hint + "</div>";
}

function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => oldCopy(text));
  }
  return Promise.resolve(oldCopy(text));
}
function oldCopy(text) {
  const area = document.createElement("textarea");
  area.value = text; area.style.position = "fixed"; area.style.left = "-9999px";
  document.body.appendChild(area); area.select();
  let ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
  area.remove(); return ok;
}

/* Give every copy button its behaviour. Using onclick means calling this
   again after new HTML appears never doubles anything up. */
function wireCopy() {
  document.querySelectorAll(".copy").forEach(btn => {
    btn.onclick = () => {
      const risky = DANGER.test(btn.dataset.cmd);
      if (risky && !btn.classList.contains("armed")) {
        btn.classList.add("armed"); btn.textContent = "Sure? Copy";
        toast("This rewrites history or deletes work. Read the warning, then click again.");
        setTimeout(() => { if (btn.isConnected) { btn.classList.remove("armed"); btn.textContent = "⚠ Copy"; } }, 4000);
        return;
      }
      copyText(fill(btn.dataset.cmd)).then(ok => {
        if (!ok) return toast("Copy failed — please select the text manually.");
        btn.classList.add("ok"); btn.classList.remove("armed"); btn.textContent = "✓ Copied";
        toast("Copied to your clipboard ✓");
        setTimeout(() => { if (btn.isConnected) { btn.classList.remove("ok"); btn.textContent = risky ? "⚠ Copy" : "⧉ Copy"; } }, 1600);
      });
    };
  });
}

function lockScroll() {
  const locked = $("drawer").classList.contains("open") || $("reportModal").classList.contains("open");
  document.body.classList.toggle("locked", locked);
}

/* ---------- 3. FIXES: cards, search, side panel ---------- */

let category = "all", query = "", sortBy = "default", openId = null;
const getProblem = id => PROBLEMS.find(p => p.id === id);
const getCat = id => CATS.find(c => c.id === id);

function renderFilters() {
  $("filters").innerHTML = CATS.map(c => {
    const n = c.id === "all" ? PROBLEMS.length : PROBLEMS.filter(p => p.cat === c.id).length;
    return '<button class="filter' + (c.id === category ? " active" : "") + '" data-cat="' + c.id + '" style="color:' + c.color + '">' +
      c.icon + " " + c.name + ' <span class="n">' + n + "</span></button>";
  }).join("");
  document.querySelectorAll(".filter").forEach(b => b.onclick = () => { category = b.dataset.cat; renderFilters(); renderCards(); });
}

function renderCards() {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  let list = PROBLEMS.filter(p => {
    if (category !== "all" && p.cat !== category) return false;
    const hay = (p.title + " " + p.err + " " + p.why).toLowerCase();
    return words.every(w => hay.includes(w));
  });
  if (sortBy === "az") list = list.slice().sort((a, b) => a.title.localeCompare(b.title));
  if (sortBy === "quick") list = list.slice().sort((a, b) => parseInt(a.time) - parseInt(b.time));

  $("cardGrid").innerHTML = list.map(p => {
    const c = getCat(p.cat), done = (state.steps[p.id] || []).length;
    const status = done === p.steps.length ? '<span class="card-s done">✓ solved</span>'
      : done ? '<span class="card-s part">' + done + "/" + p.steps.length + "</span>" : "";
    return '<button class="card" data-id="' + p.id + '" style="--accent:' + c.color + '">' +
      '<div class="card-top"><span class="card-i">' + c.icon + '</span><span class="card-c">' + c.name + '</span><span class="card-t">' + p.time + "</span></div>" +
      "<h3>" + esc(p.title) + '</h3><div class="card-e">' + esc(p.err) + "</div>" +
      '<div class="card-b"><span class="card-s">' + p.steps.length + " steps</span>" + status + '<span class="card-o">Fix it →</span></div></button>';
  }).join("");
  document.querySelectorAll(".card").forEach(c => c.onclick = () => openFix(c.dataset.id));
  $("resultCount").innerHTML = "Showing <b>" + list.length + "</b> of " + PROBLEMS.length + " fixes";
  $("emptyState").hidden = list.length > 0;
}

function openFix(id) {
  const p = getProblem(id), c = getCat(p.cat);
  openId = id;
  const steps = p.steps.map((s, i) => {
    const done = (state.steps[id] || []).includes(i);
    return '<li class="step' + (done ? " done" : "") + '">' +
      '<input type="checkbox" data-i="' + i + '"' + (done ? " checked" : "") + ' aria-label="Mark step ' + (i + 1) + ' done">' +
      '<span class="num">' + (done ? "✓" : i + 1) + '</span><div class="s-body"><h4>' + esc(s.title) + "</h4>" +
      (s.text ? "<p>" + esc(s.text) + "</p>" : "") + (s.cmd ? cmdBox(s.cmd) : "") +
      (s.example ? '<pre class="example">' + esc(s.example) + "</pre>" : "") +
      (s.warn ? '<div class="warn"><span>⚠️</span><span>' + esc(s.warn) + "</span></div>" : "") + "</div></li>";
  }).join("");

  $("drawer").style.setProperty("--accent", c.color);
  $("drawer").innerHTML =
    '<div class="d-head"><div class="d-top"><span class="d-cat">' + c.icon + " " + c.name + "</span>" +
    '<button class="close" id="closeFix" aria-label="Close">✕</button></div><h2>' + esc(p.title) + "</h2>" +
    '<div class="d-err">' + esc(p.err) + '</div><div class="d-prog"><div class="track"><i id="fixFill"></i></div>' +
    '<span id="fixCount"></span><button class="reset" id="resetSteps">reset</button></div></div>' +
    '<div class="d-body"><div class="info why"><h4>💡 Why this happens</h4>' + esc(p.why) + "</div>" +
    '<ol class="steps">' + steps + "</ol>" +
    '<div class="info good"><h4>✅ How you know it worked</h4>' + esc(p.done) + "</div>" +
    '<div class="info tip"><h4>🛡️ Avoid it next time</h4>' + esc(p.tip) + "</div>" +
    '<div class="stuck"><h3>🩺 Still stuck? Tell me what you see.</h3>' +
    "<p>Paste the exact line Git printed, or describe it. This matches your words against known situations — for a real look at your repo, use Check my work above.</p>" +
    '<textarea id="stuckInput" placeholder="e.g. it says upstream does not appear to be a git repository"></textarea>' +
    '<div class="chips">' + p.chips.map(t => '<button class="chipbtn" type="button">' + esc(t) + "</button>").join("") + "</div>" +
    '<div class="stuck-btns"><button class="btn primary small" id="askBtn">Explain what\'s happening</button>' +
    '<span class="key">Ctrl + Enter</span><button class="reset" id="clearThread">Clear conversation</button></div>' +
    '<div class="thread" id="thread" aria-live="polite"></div></div></div>';

  $("closeFix").onclick = closeFix;
  $("resetSteps").onclick = () => { state.steps[id] = []; save(); openFix(id); renderCards(); toast("Steps reset for this fix."); };
  $("askBtn").onclick = askStuck;
  $("clearThread").onclick = () => { state.threads[id] = []; save(); $("thread").innerHTML = ""; };
  $("stuckInput").onkeydown = e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) askStuck(); };
  document.querySelectorAll(".chipbtn").forEach(b => b.onclick = () => { $("stuckInput").value = b.textContent; askStuck(); });
  document.querySelectorAll(".step input").forEach(box => box.onchange = () => {
    const i = Number(box.dataset.i);
    let list = state.steps[id] || [];
    list = box.checked ? list.concat(i) : list.filter(x => x !== i);
    state.steps[id] = list; save();
    const li = box.closest(".step");
    li.classList.toggle("done", box.checked);
    li.querySelector(".num").textContent = box.checked ? "✓" : i + 1;
    fixProgress(); renderCards();
    if (list.length === p.steps.length) toast("All steps done — problem solved 🎉");
  });
  (state.threads[id] || []).forEach(t => showAnswer(t.q, t.a, false));
  wireCopy(); fixProgress();
  $("drawer").classList.add("open"); $("scrim").classList.add("show"); lockScroll();
  $("closeFix").focus();
}

function fixProgress() {
  const p = getProblem(openId);
  if (!p || !$("fixFill")) return;
  const done = (state.steps[p.id] || []).length, pct = done / p.steps.length * 100;
  $("fixFill").style.width = pct + "%";
  $("fixFill").classList.toggle("full", pct === 100);
  $("fixCount").textContent = done + "/" + p.steps.length + " steps";
}
function closeFix() {
  $("drawer").classList.remove("open"); $("scrim").classList.remove("show");
  openId = null; lockScroll();
}

/* Match the user's words to an answer. Longer phrases score higher. */
function askStuck() {
  const text = $("stuckInput").value.trim();
  if (!text) { toast("Type or paste what you're seeing first."); return $("stuckInput").focus(); }
  const clean = text.toLowerCase().replace(/[’‘]/g, "'");
  let best = -1, bestScore = 0;
  ANSWERS.forEach((a, i) => {
    let score = 0;
    a.keys.forEach(k => { if (clean.includes(k)) score += k.includes(" ") ? 3 : 1; });
    if (score > bestScore) { best = i; bestScore = score; }
  });
  showAnswer(text, best, true);
  $("stuckInput").value = "";
}

function showAnswer(question, answerIndex, remember) {
  const p = getProblem(openId);
  const a = answerIndex >= 0 ? ANSWERS[answerIndex] : {
    title:"I don't recognise that wording — let's find out together",
    why:"I couldn't match your words to a known situation. Collect the three facts that explain almost every Git problem, then paste them here — or run Check my work above for a real answer.",
    steps:[["Which branch, which files, is a merge paused?","git status"],["What are your recent commits?","git log --oneline -5"],["Which servers do you talk to?","git remote -v"]],
    warn:"Copy the exact error line rather than paraphrasing — the wording is what identifies the problem.",
    fallback:true
  };
  if (remember) {
    state.threads[p.id] = (state.threads[p.id] || []).concat({ q:question, a:answerIndex });
    save();
  }
  const steps = a.steps.map((s, i) =>
    '<li><span class="n">' + (i + 1) + "</span><div><p>" + esc(s[0]) + "</p>" + (s[1] ? cmdBox(s[1]) : "") + "</div></li>").join("");
  const item = document.createElement("div");
  item.innerHTML = '<div class="said"><small>You said</small><p>' + esc(question) + "</p></div>" +
    '<div class="answer' + (a.fallback ? " fallback" : "") + '"><div class="a-head"><span>' + (a.fallback ? "🧭" : "🩺") + "</span>" +
    "<div><h4>" + esc(a.title) + '</h4><p class="a-ctx">while working on: ' + esc(p.title) + "</p></div></div>" +
    '<p class="happening">' + esc(a.why) + '</p><ol class="a-steps">' + steps + "</ol>" +
    (a.warn ? '<div class="warn"><span>⚠️</span><span>' + esc(a.warn) + "</span></div>" : "") +
    '<div class="fb"><span class="fb-l">Did that sort it?</span><button class="btn green small" data-yes>✅ That fixed it</button>' +
    '<button class="btn ghost small" data-no>🔁 Still stuck</button></div></div>';
  $("thread").appendChild(item);
  wireCopy();
  const fb = item.querySelector(".fb");
  fb.querySelector("[data-yes]").onclick = () => {
    fb.innerHTML = '<span class="fb-l">🎉 Another Git mystery solved.</span><button class="btn green small" data-all>Mark all steps done</button>';
    fb.querySelector("[data-all]").onclick = () => {
      state.steps[p.id] = p.steps.map((s, i) => i); save(); openFix(p.id); renderCards(); toast("Marked as solved ✓");
    };
  };
  fb.querySelector("[data-no]").onclick = () => {
    fb.innerHTML = '<span class="fb-l">Okay — one level deeper.</span>';
    showAnswer("Still stuck after trying that.", -1, true);
  };
  item.scrollIntoView({ block:"nearest" });
}

/* ---------- 4. CHECK: read the pasted Git output ---------- */

/* Split the paste into sections using the "--- name" markers. */
function readSections(text) {
  const out = {}; let key = "";
  text.split("\n").forEach(line => {
    const clean = line.replace(/"/g, "").trim();
    const marker = clean.match(/^-{2,}\s*(\w+)/);
    if (marker) { key = marker[1].toLowerCase(); out[key] = []; }
    else if (key && clean && !/^(fatal|warning):/i.test(clean)) out[key].push(clean);
  });
  return out;
}

function readRepo(text) {
  const s = readSections(text);
  const f = { parsed:false, sample:false, branch:"", detached:false, ahead:0, behind:0,
              tracking:false, origin:"", upstream:"", email:"", commits:0, lastMsg:"",
              conflicts:[], changed:[], stray:[] };

  f.branch = (s.branch || [])[0] || "";
  if (/no branch|detached/i.test(f.branch)) { f.detached = true; f.branch = ""; }

  (s.status || []).forEach(line => {
    if (line.startsWith("##")) {
      f.parsed = true;
      f.tracking = line.includes("...");
      const ahead = line.match(/ahead (\d+)/), behind = line.match(/behind (\d+)/);
      if (ahead) f.ahead = Number(ahead[1]);
      if (behind) f.behind = Number(behind[1]);
      if (!f.branch) f.branch = line.slice(3).split(/[.\s]/)[0];
      return;
    }
    const code = line.slice(0, 2), path = line.slice(3).trim();
    if (!path) return;
    if (/^(UU|AA|DD|AU|UA|DU|UD)/.test(code)) f.conflicts.push(path);
    else f.changed.push(path);
    if (JUNK.some(r => r.test(path))) f.stray.push(path);
  });

  (s.remotes || []).forEach(line => {
    if (!line.includes("(fetch)")) return;
    const parts = line.split(/\s+/);
    const slug = parts[1].replace(/\.git$/, "").split(/[/:]/).slice(-2).join("/");
    if (parts[0] === "origin") f.origin = slug;
    if (parts[0] === "upstream") f.upstream = slug;
  });

  const log = (s.log || []).filter(l => /^[0-9a-f]{7,40}\s/.test(l));
  f.commits = log.length;
  f.lastMsg = log[0] ? log[0].replace(/^[0-9a-f]+\s+/, "") : "";
  f.email = (s.email || [])[0] || "";
  (s.conflicts || []).forEach(path => { if (!f.conflicts.includes(path)) f.conflicts.push(path); });

  /* Fallback: plain "git status" pasted without the markers. */
  if (!f.parsed) {
    const on = text.match(/On branch (\S+)/);
    if (on) { f.branch = on[1]; f.parsed = true; }
    const ahead = text.match(/ahead of '[^']+' by (\d+)/);
    if (ahead) f.ahead = Number(ahead[1]);
    if (/nothing to commit, working tree clean/i.test(text)) f.changed = [];
  }
  return f;
}

function runCheck(text, isSample) {
  const f = readRepo(text);
  f.sample = !!isSample;
  if (!f.parsed && !f.origin && !f.branch) {
    toast("That doesn't look like Git output. Copy the whole block above and paste everything it prints.");
    return;
  }
  state.facts = f;
  if (f.branch) state.names.branch = f.branch;
  if (f.origin) state.names.repo = f.origin;
  if (f.upstream) state.names.upstream = f.upstream;
  if (f.changed[0]) state.names.file = f.changed[0];
  else if (f.stray[0]) state.names.file = f.stray[0];
  save();
  renderNames(); renderResults(); renderChecklist(); renderCheats();
  if (openId) openFix(openId);
  $("results").scrollIntoView({ behavior:"smooth", block:"start" });
  const r = score();
  toast(r.fail ? r.fail + " step(s) genuinely not done — see the plan." : "Check complete ✓");
}

/* Run every checklist test against the facts. */
function score() {
  const f = state.facts;
  const rows = CHECKS.map((item, i) => ({
    i, item,
    res: f ? item.test(f) : ask("No check yet."),
    ticked: state.ticks.includes(i)
  }));
  return {
    rows,
    pass: rows.filter(r => r.res.s === "pass").length,
    fail: rows.filter(r => r.res.s === "fail").length,
    ask: rows.filter(r => r.res.s === "ask").length,
    conflicts: rows.filter(r => r.ticked && r.res.s === "fail").length
  };
}

function renderResults() {
  const f = state.facts;
  $("results").hidden = !f;
  if (!f) return;
  const r = score(), pct = Math.round(r.pass / CHECKS.length * 100);
  $("scoreFill").style.strokeDashoffset = 326.7 - 326.7 * pct / 100;
  $("scoreFill").style.stroke = pct >= 80 ? "#3DDC84" : pct >= 45 ? "#FFB020" : "#FF5C2B";
  $("scorePct").textContent = pct + "%";
  $("navScoreFill").style.width = pct + "%";
  $("navScoreText").textContent = pct + "% verified";
  $("resultsTitle").textContent = f.sample ? "Example repository — this is what a check looks like"
    : (f.origin ? f.origin + " — checked" : "Your repository — checked");
  $("resultsSub").textContent = (f.sample ? "Sample data, not your repo. Paste your own output to replace it. " : "") +
    (r.fail ? r.fail + " step(s) are provably not done. " : "Nothing is provably missing. ") +
    r.ask + " can only be confirmed by you.";
  $("tally").innerHTML = '<span class="t-pass">✓ ' + r.pass + ' verified</span><span class="t-fail">✕ ' + r.fail +
    ' not done</span><span class="t-ask">? ' + r.ask + " needs you</span>" +
    (r.conflicts ? '<span class="t-fail">⚠ ' + r.conflicts + " ticked but not detected</span>" : "");

  const fact = (k, v, cls, note, color) =>
    '<div class="fact" style="--fc:' + color + '"><div class="fact-k">' + k + '</div><div class="fact-v ' + cls + '">' + esc(v) + "</div>" +
    (note ? '<div class="fact-n">' + esc(note) + "</div>" : "") + "</div>";
  $("facts").innerHTML = [
    fact("branch", f.detached ? "detached HEAD" : (f.branch || "unknown"),
      f.detached ? "bad" : (f.branch && f.branch !== "main" && f.branch !== "master") ? "good" : "warn", "", "#3DDC84"),
    fact("origin (your fork)", f.origin || "not configured", f.origin ? "" : "bad", "", "#FF5C2B"),
    fact("upstream (original)", f.upstream || "not configured", f.upstream ? "" : "warn", "Add it to stay in sync.", "#FF3D9A"),
    fact("recent commits", String(f.commits), f.commits ? "good" : "bad", f.lastMsg ? 'last: "' + f.lastMsg + '"' : "", "#A78BFA"),
    fact("push state", f.ahead ? f.ahead + " commit(s) not pushed" : f.tracking ? "up to date with origin" : "no origin branch",
      f.ahead || !f.tracking ? "bad" : "good", "", "#FFB020"),
    fact("unwanted files", f.stray.length ? f.stray.length + " found" : "none", f.stray.length ? "bad" : "good",
      f.stray.slice(0, 3).join(", "), f.stray.length ? "#FF4D4D" : "#3DDC84"),
    fact("conflicts", f.conflicts.length ? f.conflicts.length + " file(s)" : "none", f.conflicts.length ? "bad" : "good",
      f.conflicts.slice(0, 3).join(", "), "#22D3EE"),
    fact("identity", f.email || "not set", f.email ? "good" : "warn", "", "#4C9AFF")
  ].join("");

  const order = { fail:0, ask:1, pass:2 };
  $("checkResults").innerHTML = r.rows.slice().sort((a, b) => order[a.res.s] - order[b.res.s]).map(row => {
    const color = row.res.s === "pass" ? "#3DDC84" : row.res.s === "fail" ? "#FF4D4D" : "#FFB020";
    const icon = row.res.s === "pass" ? "✓" : row.res.s === "fail" ? "✕" : "?";
    return '<div class="cres" style="--st:' + color + '"><span class="cres-i">' + icon + "</span><div><h5>" + esc(row.item.text) +
      (row.item.must ? ' <span class="must">must do</span>' : "") + "</h5><p>" + esc(row.res.note) + "</p>" +
      (row.res.s === "fail" ? '<p class="ev">' + esc(row.item.why) + "</p>" : "") + "</div>" +
      '<div class="cres-side">' + (row.ticked && row.res.s === "fail" ? '<span class="mini">ticked, not detected</span>' : "") +
      (row.item.fix ? '<button class="mini" data-fix="' + row.item.fix + '">📂 open fix</button>' : "") +
      '<button class="mini" data-goto="' + row.i + '">↧ in checklist</button></div></div>';
  }).join("");
  $("checkResults").querySelectorAll("[data-fix]").forEach(b => b.onclick = () => openFix(b.dataset.fix));
  $("checkResults").querySelectorAll("[data-goto]").forEach(b => b.onclick = () => goTo(Number(b.dataset.goto)));
}

/* ---------- 5. CHECKLIST + SUBMIT REPORT ---------- */

let reviewed = false, reportOpen = false, lastFocus = null;

function renderChecklist() {
  const f = state.facts;
  $("phases").innerHTML = PHASES.map((phase, pi) => {
    const items = CHECKS.map((item, i) => ({ item, i })).filter(x => x.item.p === pi).map(({ item, i }) => {
      const ticked = state.ticks.includes(i);
      const v = f ? item.test(f) : null;
      const badge = v ? '<span class="vb ' + v.s + '">' + (v.s === "pass" ? "✓ verified" : v.s === "fail" ? "✕ not done" : "? needs you") + "</span>" : "";
      const cls = "item" + (ticked ? " done" : "") + (ticked && v && v.s === "fail" ? " conflict" : "");
      return '<div class="' + cls + '" id="check-' + i + '"><label><input type="checkbox" data-i="' + i + '"' + (ticked ? " checked" : "") + ">" +
        '<span class="box">✓</span><span class="itext">' + esc(item.text) + (item.must ? '<span class="must">must do</span>' : "") + badge + "</span></label>" +
        (v ? '<p class="ev">' + esc(v.note) + "</p>" : "") + (item.cmd ? cmdBox(item.cmd) : "") + "</div>";
    }).join("");
    return '<div class="phase" style="--accent:' + phase.color + '"><div class="phase-head"><span class="phase-i">' + phase.icon + "</span>" +
      "<div><h3>" + phase.title + "</h3><p>" + phase.sub + '</p></div><span class="phase-n" id="phaseN' + pi + '"></span></div>' + items + "</div>";
  }).join("");

  document.querySelectorAll(".item input").forEach(box => box.onchange = () => {
    const i = Number(box.dataset.i);
    state.ticks = box.checked ? state.ticks.concat(i) : state.ticks.filter(x => x !== i);
    save();
    box.closest(".item").classList.toggle("done", box.checked);
    box.closest(".item").classList.remove("missing");
    updateProgress();
    if (reviewed) markMissing();
    if (reportOpen) renderReport();
  });
  wireCopy(); updateProgress();
  if (reviewed) markMissing();
}

function updateProgress() {
  const done = state.ticks.length, pct = Math.round(done / CHECKS.length * 100);
  $("progressPercent").textContent = pct + "%";
  $("progressFill").style.width = pct + "%";
  $("progressDone").textContent = done;
  const r = score();
  $("progressVerified").textContent = state.facts
    ? r.pass + " verified · " + r.fail + " not done · " + r.ask + " need you"
    : "No check yet — ticks are unconfirmed.";
  $("progressVerified").style.color = state.facts ? (r.fail ? "#FF4D4D" : "#3DDC84") : "";
  $("progressMessage").textContent = pct === 100 ? "All ticked. Submit to verify it. 🎉"
    : pct >= 75 ? "Your PR is out in the world. 📬" : pct >= 50 ? "Halfway. Your change is real now. ⚡"
    : pct >= 25 ? "Nice — your branch is alive. 🌿" : "Fork it. You've got this. 🌱";
  PHASES.forEach((p, pi) => {
    const items = CHECKS.map((c, i) => ({ c, i })).filter(x => x.c.p === pi);
    $("phaseN" + pi).textContent = items.filter(x => state.ticks.includes(x.i)).length + "/" + items.length;
  });
}

function markMissing() {
  const r = score();
  document.querySelectorAll(".item").forEach(el => el.classList.remove("missing"));
  r.rows.forEach(row => { if (row.res.s === "fail") $("check-" + row.i).classList.add("missing"); });
  const bar = $("reviewBar"), clean = r.fail === 0 && r.ask === 0;
  bar.hidden = false;
  bar.classList.toggle("pass", clean);
  $("reviewBarText").innerHTML = clean ? "✅ <strong>Everything checks out.</strong> Verified or confirmed — you're ready."
    : "🔎 <strong>" + r.fail + " not done</strong> · " + r.ask + " need your confirmation" +
      (r.conflicts ? " · <strong>" + r.conflicts + " ticked but not detected</strong>" : "") + ". Highlighted below.";
}

function openReport() {
  lastFocus = document.activeElement; reportOpen = true;
  renderReport();
  $("reportModal").classList.add("open"); $("reportScrim").classList.add("show"); lockScroll();
  $("reportModal").querySelector(".close").focus();
}
function closeReport() {
  reportOpen = false;
  $("reportModal").classList.remove("open"); $("reportScrim").classList.remove("show"); lockScroll();
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
}

function renderReport() {
  const r = score();
  const missing = r.rows.filter(x => x.res.s === "fail");
  const unconfirmed = r.rows.filter(x => x.res.s === "ask" && !x.ticked);
  const conflicts = r.rows.filter(x => x.ticked && x.res.s === "fail");
  const pct = Math.round((state.facts ? r.pass : state.ticks.length) / CHECKS.length * 100);
  const clean = state.facts && !missing.length && !unconfirmed.length;

  let title, sub, cls = "";
  if (!state.facts) { title = "Ticks only — nothing verified yet"; sub = "Run Check my work above and this report becomes evidence instead of self-reporting."; }
  else if (clean) { title = "Ready to open your pull request 🎉"; sub = "Every step is verified by your repository or confirmed by you."; cls = "pass"; }
  else if (missing.length) { title = missing.length + " step(s) genuinely not done"; sub = "Backed by evidence from your Git output, not by a checkbox. Work down the plan."; cls = missing.some(x => x.item.must) ? "bad" : ""; }
  else { title = "Nothing is provably missing"; sub = unconfirmed.length + " step(s) can only be confirmed by you."; }

  let body = '<div class="verdict ' + cls + '"><span class="v-score">' + pct + '%</span><div><h3>' + esc(title) + "</h3><p>" + esc(sub) + "</p></div></div>";

  if (conflicts.length) {
    body += '<div class="group"><h4>⚠️ Ticked, but not detected <span>' + conflicts.length + "</span></h4>" +
      conflicts.map(x => missCard(x, "warn2", "recheck", "You ticked this, but your Git output says otherwise.")).join("") + "</div>";
  }
  if (missing.length) {
    body += '<div class="group"><h4>🔧 Do these, in this order <span>' + missing.length + "</span></h4><ol class=\"plan\">" +
      missing.map((x, n) => '<li><span class="pn">' + (n + 1) + "</span><div><h5>" + esc(x.item.text) +
        (x.item.must ? ' <span class="must">must do</span>' : "") + "</h5><p>" + esc(x.item.why) + "</p>" +
        '<p class="miss-ev">Evidence: ' + esc(x.res.note) + "</p>" + (x.item.cmd ? cmdBox(x.item.cmd, "do this now") : "") +
        buttons(x) + "</div></li>").join("") + "</ol></div>";
  }
  if (unconfirmed.length) {
    body += '<div class="group"><h4>🙋 Only you can confirm these <span>' + unconfirmed.length + "</span></h4>" +
      unconfirmed.map(x => missCard(x, "rec", "confirm", x.item.why)).join("") + "</div>";
  }
  if (clean) {
    body += '<div class="info good"><h4>✅ What you have proved</h4>Your fork is wired correctly, your work sits on its own branch, it is pushed, and the diff contains only what you intended.</div>' +
      cmdBox("## What this PR does\n## Why\nFixes #123\n## How I tested", "pr description");
  }
  if (!state.facts) {
    const unticked = CHECKS.map((item, i) => ({ item, i, res:ask(""), ticked:false })).filter(x => !state.ticks.includes(x.i));
    body += '<div class="group"><h4>📋 Unticked steps <span>' + unticked.length + "</span></h4>" +
      (unticked.length ? unticked.map(x => missCard(x, x.item.must ? "" : "rec", x.item.must ? "must do" : "recommended", x.item.why)).join("")
        : '<p class="miss-why">All ticked — now run a check to prove it.</p>') + "</div>";
  }

  $("reportModal").innerHTML =
    '<div class="m-head"><div><h2 id="reportTitle">Checklist review</h2><p class="sub2">' + r.pass + " verified · " + r.fail +
    " not done · " + r.ask + ' need you</p></div><button class="close" id="closeReport" aria-label="Close">✕</button></div>' +
    '<div class="m-body">' + body + '</div><div class="m-foot">' +
    (missing.length ? '<button class="btn primary" id="jumpFirst">↧ First thing to fix</button>' : "") +
    '<button class="btn ghost" id="copyTodo">⧉ Copy my to-do list</button><button class="btn ghost" id="closeReport2">Close</button></div>';

  wireCopy();
  $("closeReport").onclick = closeReport;
  $("closeReport2").onclick = closeReport;
  if ($("jumpFirst")) $("jumpFirst").onclick = () => goTo(missing[0].i);
  $("copyTodo").onclick = () => {
    const lines = ["My first-PR to-do list", ""];
    missing.forEach(x => lines.push("[ ] " + x.item.text + (x.item.must ? "  (must do)" : "") + "\n    → " + x.res.note));
    unconfirmed.forEach(x => lines.push("[ ] " + x.item.text + "  (confirm)"));
    if (!missing.length && !unconfirmed.length) lines.push("Everything verified. Open the PR.");
    copyText(lines.join("\n")).then(ok => toast(ok ? "To-do list copied ✓" : "Copy failed — select the text manually."));
  };
  $("reportModal").querySelectorAll("[data-goto]").forEach(b => b.onclick = () => goTo(Number(b.dataset.goto)));
  $("reportModal").querySelectorAll("[data-fix]").forEach(b => b.onclick = () => { const id = b.dataset.fix; closeReport(); openFix(id); });
}

function buttons(x) {
  return '<div class="miss-btns"><button class="btn ghost small" data-goto="' + x.i + '">↧ Show me this step</button>' +
    (x.item.fix ? '<button class="btn ghost small" data-fix="' + x.item.fix + '">📂 Open the full fix</button>' : "") + "</div>";
}
function missCard(x, cls, badge, why) {
  return '<div class="miss ' + cls + '"><div class="miss-top"><span class="badge ' + cls + '">' + badge + "</span><div><h5>" + esc(x.item.text) +
    '</h5><p class="miss-why">' + esc(why) + '</p><p class="miss-ev">' + esc(x.res.note) + "</p></div></div>" +
    (x.item.cmd ? cmdBox(x.item.cmd) : "") + buttons(x) + "</div>";
}
function goTo(i) {
  closeReport();
  const el = $("check-" + i);
  if (!el) return;
  el.scrollIntoView({ behavior:"smooth", block:"center" });
  el.classList.add("flash");
  setTimeout(() => el.classList.remove("flash"), 1800);
  el.querySelector("input").focus({ preventScroll:true });
}

/* ---------- 6. CHEAT SHEET, NAMES, MENU, START ---------- */

function renderCheats() {
  $("cheatGrid").innerHTML = CHEATS.map(g =>
    '<div class="cheat"><h3>' + g.icon + " " + g.title + "</h3>" + g.rows.map(row =>
      '<div class="cheat-row"><div><code>' + codeHTML(row[0]) + "</code><p>" + esc(row[1]) + "</p></div>" +
      '<button class="copy" type="button" data-cmd="' + esc(row[0]) + '">⧉</button></div>').join("") + "</div>").join("");
  wireCopy();
}

function renderNames() {
  const map = { nameBranch:"branch", nameRepo:"repo", nameUpstream:"upstream", nameFile:"file" };
  Object.keys(map).forEach(id => {
    const input = $(id), key = map[id], value = state.names[key];
    input.value = value === DEFAULTS[key] ? "" : value;
    input.classList.toggle("filled", value !== DEFAULTS[key]);
    input.oninput = () => {
      state.names[key] = input.value.trim() || DEFAULTS[key];
      input.classList.toggle("filled", !!input.value.trim());
      save();
      const scroll = $("drawer").scrollTop;
      renderChecklist(); renderCheats();
      if (openId) { openFix(openId); $("drawer").scrollTop = scroll; }
      if (reportOpen) renderReport();
    };
  });
}

/* Buttons and keys */
$("heroCheck").onclick = () => { $("verify").scrollIntoView({ behavior:"smooth" }); setTimeout(() => $("pasteBox").focus(), 500); };
$("runCheck").onclick = () => {
  const text = $("pasteBox").value.trim();
  if (!text) { toast("Paste your terminal output first."); return $("pasteBox").focus(); }
  runCheck(text, false);
};
$("loadSample").onclick = () => { $("pasteBox").value = SAMPLE; runCheck(SAMPLE, true); };
$("guideButton").onclick = () => { reviewed = true; markMissing(); openReport(); };
$("recheckButton").onclick = () => { $("verify").scrollIntoView({ behavior:"smooth" }); $("pasteBox").focus(); };
$("clearScan").onclick = () => {
  const before = state.facts;
  state.facts = null; save(); renderResults(); renderChecklist();
  $("navScoreFill").style.width = "0"; $("navScoreText").textContent = "not checked";
  toast("Check cleared.", "Undo", () => { state.facts = before; save(); renderResults(); renderChecklist(); });
};
$("submitChecklist").onclick = () => { reviewed = true; markMissing(); openReport(); };
$("viewReport").onclick = openReport;
$("clearMarks").onclick = () => { reviewed = false; $("reviewBar").hidden = true; document.querySelectorAll(".item").forEach(el => el.classList.remove("missing")); };
$("resetChecklist").onclick = () => {
  const before = state.ticks.slice();
  state.ticks = []; save(); reviewed = false; $("reviewBar").hidden = true;
  if (reportOpen) closeReport();
  renderChecklist();
  toast("Ticks reset.", "Undo", () => { state.ticks = before; save(); renderChecklist(); });
};
$("fixSearch").oninput = e => { query = e.target.value; renderCards(); };
$("fixSort").onchange = e => { sortBy = e.target.value; renderCards(); };
$("clearSearch").onclick = () => { category = "all"; query = ""; $("fixSearch").value = ""; renderFilters(); renderCards(); };
$("menuButton").onclick = () => {
  const open = $("navLinks").classList.toggle("open");
  $("menuButton").setAttribute("aria-expanded", String(open));
};
document.querySelectorAll(".link").forEach(l => l.onclick = () => $("navLinks").classList.remove("open"));
$("scrim").onclick = closeFix;
$("reportScrim").onclick = closeReport;
document.addEventListener("keydown", e => {
  if (e.key === "Escape") { if (reportOpen) return closeReport(); closeFix(); $("navLinks").classList.remove("open"); }
  if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); $("fixSearch").focus(); }
});

/* Highlight the nav link for the section on screen, and reveal on scroll. */
const spy = new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) document.querySelectorAll(".link").forEach(l =>
    l.classList.toggle("active", l.getAttribute("href") === "#" + entry.target.id));
}), { rootMargin:"-40% 0px -55% 0px" });
document.querySelectorAll(".section").forEach(s => spy.observe(s));

const revealer = new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) { entry.target.classList.add("in"); revealer.unobserve(entry.target); }
}), { threshold:.12 });
document.querySelectorAll(".reveal").forEach(el => revealer.observe(el));

/* First render */
$("diagBox").innerHTML = cmdBox(DIAG, "6 read-only commands · copy all");
renderNames(); renderFilters(); renderCards(); renderChecklist(); renderCheats(); renderResults();