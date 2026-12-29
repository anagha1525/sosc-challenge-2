/* ===================== script.js =====================
   How this file is organised:
   1. The content (problems, checklist, cheat sheet)
   2. Small helper functions
   3. Problem cards + search + filters
   4. The side panel with step-by-step instructions
   5. The checklist
   6. The cheat sheet
   7. Menu, scroll effects and start-up
====================================================== */


/* ---------- 1. THE CONTENT ----------------------------------------
   To add a new problem, copy one of these objects and edit the text.
   Each step can have: title, text, command, example, warning.
------------------------------------------------------------------ */

const categories = [
  { id: "all",       name: "All problems",   icon: "🧰", color: "#FF9558" },
  { id: "conflicts", name: "Merge conflicts", icon: "🔀", color: "#FF6B35" },
  { id: "pr",        name: "Pull requests",  icon: "📬", color: "#4C9AFF" },
  { id: "push",      name: "Push problems",  icon: "📤", color: "#FFB020" },
  { id: "fork",      name: "Forks & remotes", icon: "🍴", color: "#FF6FB5" },
  { id: "branch",    name: "Branches",       icon: "🌿", color: "#3DDC84" },
  { id: "commit",    name: "Commits",        icon: "✏️", color: "#A78BFA" }
];

const problems = [
  {
    id: "pr-conflict",
    category: "conflicts",
    title: "GitHub says my pull request has conflicts",
    error: "This branch has conflicts that must be resolved.",
    time: "10 min",
    why: "While your pull request was waiting, someone else changed the same lines of the same file. Git can merge most things automatically, but it refuses to guess when two people edited the same spot. Resolving it just means telling Git which version should survive.",
    steps: [
      { title: "Switch to the branch your pull request uses",
        text: "The branch name is shown at the top of your pull request page.",
        command: "git switch fix-readme" },
      { title: "Download the newest changes from the original repo",
        text: "If you forked the project, the original repo is called upstream. If you cloned it directly, use origin instead.",
        command: "git fetch upstream" },
      { title: "Merge the main branch into your branch",
        command: "git merge upstream/main",
        warning: "Git will print CONFLICT and stop. That is expected — nothing is broken." },
      { title: "Open each conflicted file and clean it up",
        text: "Your editor shows three marker lines. Keep the code that should survive (sometimes a mix of both), then delete the marker lines themselves.",
        example: "<<<<<<< HEAD\nyour version of the lines\n=======\ntheir version of the lines\n>>>>>>> upstream/main" },
      { title: "Tell Git the file is fixed",
        text: "Repeat for every conflicted file. git status lists the ones still waiting.",
        command: "git add README.md" },
      { title: "Finish the merge with a commit",
        command: 'git commit -m "Merge main and resolve conflicts"' },
      { title: "Push — your pull request updates itself",
        text: "You do not need to open a new pull request.",
        command: "git push origin fix-readme" }
    ],
    done: "The red banner disappears and the pull request says it has no conflicts with the base branch.",
    tip: "Sync your branch with main every few days while the pull request is open. Small pull requests conflict far less."
  },
  {
    id: "pull-conflict",
    category: "conflicts",
    title: "git pull stopped with CONFLICT",
    error: "CONFLICT (content): Merge conflict in app.js\nAutomatic merge failed; fix conflicts and then commit.",
    time: "8 min",
    why: "git pull does two things: download, then merge. The download worked; the merge hit lines that changed in both places. Your files are safe — Git simply paused so you can decide.",
    steps: [
      { title: "See which files need attention",
        text: "Conflicted files are listed under 'Unmerged paths' as 'both modified'.",
        command: "git status" },
      { title: "Open a conflicted file",
        text: "It now contains both versions, separated by marker lines. In VS Code you get buttons like 'Accept Current / Incoming / Both'.",
        example: "<<<<<<< HEAD\nyour lines\n=======\ntheir lines\n>>>>>>> origin/main" },
      { title: "Edit until it reads like normal code",
        text: "Remove every <<<<<<<, ======= and >>>>>>> line, keep the correct logic, then save." },
      { title: "Mark the file as resolved",
        command: "git add app.js" },
      { title: "Commit the finished merge",
        command: 'git commit -m "Resolve merge conflict in app.js"' }
    ],
    done: "git status says 'nothing to commit, working tree clean' and no marker lines are left in the file.",
    tip: "Pull before you start working each day. Conflicts shrink when changes are small."
  },
  {
    id: "abort-merge",
    category: "conflicts",
    title: "I'm lost in a merge — take me back",
    error: "error: you need to resolve your current index first",
    time: "2 min",
    why: "Git keeps a 'before' snapshot whenever a merge or rebase starts, and one command rewinds to it. Aborting is not failure — it is the undo button.",
    steps: [
      { title: "Check what is paused",
        text: "'You have unmerged paths' means a merge. 'rebase in progress' means a rebase.",
        command: "git status" },
      { title: "If it is a merge, abort it",
        command: "git merge --abort" },
      { title: "If it is a rebase, abort that instead",
        command: "git rebase --abort" },
      { title: "Confirm you are back to normal",
        command: "git status" }
    ],
    done: "No 'merging' or 'rebasing' in git status. Your work is exactly where it was before.",
    tip: "Before anything risky, make a spare branch: git branch backup. It is a free save point."
  },
  {
    id: "update-pr",
    category: "pr",
    title: "A reviewer asked for changes",
    error: "✗ Changes requested — \"Could you also handle the empty input case?\"",
    time: "4 min",
    why: "A pull request is not a snapshot, it is a live view of your branch. Every new commit you push to that same branch shows up in the pull request automatically. Never close it and open a new one just to address feedback.",
    steps: [
      { title: "Switch to the same branch",
        command: "git switch fix-readme" },
      { title: "Make the edits in your editor",
        text: "Same files, same branch. Just fix what the reviewer asked for." },
      { title: "Stage and commit the fixes",
        command: 'git add .\ngit commit -m "Handle empty input (review feedback)"' },
      { title: "Push to the same branch",
        command: "git push origin fix-readme" },
      { title: "Reply on GitHub",
        text: "Answer each comment ('Done in the latest commit ✅') and click 'Re-request review' next to the reviewer's name." }
    ],
    done: "Your new commit appears in the Commits tab and the diff updates automatically.",
    tip: "Push unfinished work as a Draft pull request if you want early feedback."
  },
  {
    id: "wrong-files",
    category: "pr",
    title: "My pull request contains files I never meant to change",
    error: "Files changed: 27 — node_modules/, .DS_Store, debug.log…",
    time: "8 min",
    why: "git add . stages everything that changed, including editor junk, logs and dependencies. Those files rode along into your commit. The fix is to stop tracking them (while keeping them on your disk) and tell Git to ignore them forever.",
    steps: [
      { title: "Switch to your pull request branch",
        command: "git switch fix-readme" },
      { title: "Stop tracking the junk files",
        text: "--cached means 'stop tracking, keep the file on my computer'. Use -r for a whole folder.",
        command: "git rm --cached debug.log\ngit rm -r --cached node_modules",
        warning: "Only untrack files that should never be in the repo. Never untrack your real source files." },
      { title: "Add them to .gitignore",
        text: "One pattern per line. This stops them coming back.",
        command: 'echo "node_modules/" >> .gitignore\necho "debug.log" >> .gitignore\necho ".DS_Store" >> .gitignore' },
      { title: "Commit the cleanup",
        command: 'git add .gitignore\ngit commit -m "Remove accidental files and update .gitignore"' },
      { title: "Push and check the Files changed tab",
        command: "git push origin fix-readme" }
    ],
    done: "The Files changed tab lists only the files you meant to edit.",
    tip: "Run git status before every commit, and add a .gitignore at the start of the project."
  },
  {
    id: "out-of-date",
    category: "pr",
    title: "My branch is out of date with the base branch",
    error: "This branch is out-of-date with the base branch. [Update branch]",
    time: "5 min",
    why: "Main moved forward after you created your branch. Your work still applies, but maintainers like to see it tested against the newest code. Updating just means bringing main's new commits into your branch.",
    steps: [
      { title: "Switch to your branch",
        command: "git switch fix-readme" },
      { title: "Fetch the newest main",
        text: "Forked project → upstream. Direct clone → origin.",
        command: "git fetch upstream" },
      { title: "Merge it into your branch",
        command: "git merge upstream/main",
        warning: "If a conflict appears, follow the 'pull request has conflicts' fix, then come back." },
      { title: "Push the update",
        command: "git push origin fix-readme" }
    ],
    done: "The out-of-date banner disappears and the tests run again against the newest main.",
    tip: "If there are no conflicts, GitHub's 'Update branch' button does all of this for you."
  },
  {
    id: "push-rejected",
    category: "push",
    title: "Push rejected — remote contains work I don't have",
    error: "! [rejected] main -> main (fetch first)\nerror: failed to push some refs",
    time: "5 min",
    why: "Someone (or you from another machine, or an edit made on the GitHub website) added commits after your last sync. Git refuses to overwrite them. The remedy is: combine first, then push.",
    steps: [
      { title: "Pull the remote's new commits",
        text: "This downloads their work and merges it with yours. Use your branch name if you are not on main.",
        command: "git pull origin main" },
      { title: "If an editor opens, save and close it",
        text: "Git wants a merge message; the default is fine.",
        warning: "Stuck in Vim? Press Esc, type :wq and press Enter. Everyone gets trapped once." },
      { title: "Resolve conflicts if any appear",
        text: "See the 'git pull stopped with CONFLICT' fix, then continue here." },
      { title: "Push again",
        command: "git push origin main" }
    ],
    done: "The push prints 'main -> main' with no 'rejected' line.",
    tip: "Run git pull before you start working and before you push."
  },
  {
    id: "auth-failed",
    category: "push",
    title: "GitHub says password authentication was removed",
    error: "remote: Support for password authentication was removed.\nfatal: Authentication failed",
    time: "10 min",
    why: "Since 2021 GitHub no longer accepts your account password over HTTPS. You use a Personal Access Token (a long generated password) or an SSH key instead. The easiest path is the GitHub CLI, which logs you in once.",
    steps: [
      { title: "Easy road: install GitHub CLI and log in",
        text: "Get it from cli.github.com, then run this. Choose GitHub.com → HTTPS → login with a browser.",
        command: "gh auth login" },
      { title: "Or create a token on GitHub",
        text: "Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token. Tick the 'repo' scope and copy the token — you only see it once." },
      { title: "Use the token as your password",
        text: "On the next push: username = your GitHub username, password = paste the token. Nothing appears while you paste; that is normal." },
      { title: "Make Git remember it (run only your system's line)",
        command: 'git config --global credential.helper manager\ngit config --global credential.helper osxkeychain\ngit config --global credential.helper "cache --timeout=86400"',
        warning: "Line 1 = Windows, line 2 = macOS, line 3 = Linux. Run one, not all three." },
      { title: "Push again to confirm",
        command: "git push" }
    ],
    done: "Push works without a password prompt, and future pushes just work.",
    tip: "Tokens are passwords. Never paste one into your code or a commit."
  },
  {
    id: "large-file",
    category: "push",
    title: "Push rejected — file is bigger than 100 MB",
    error: "remote: error: File data/big.csv is 156 MB; exceeds GitHub's limit of 100 MB",
    time: "10 min",
    why: "GitHub blocks files over 100 MB. Deleting the file in a new commit is not enough, because it still lives inside the older commit you are pushing. You have to remove it from the commit itself.",
    steps: [
      { title: "Check the big file is only in your last commit",
        command: "git log --oneline -5",
        warning: "If the file was added several commits ago, this simple fix is not enough — ask a maintainer about git filter-repo." },
      { title: "Undo the last commit but keep all your files",
        text: "--soft keeps every change staged. Nothing on your disk is touched.",
        command: "git reset --soft HEAD~1" },
      { title: "Take the big file out of the staging area",
        command: "git restore --staged data/big.csv" },
      { title: "Ignore it so it cannot come back",
        command: 'echo "data/big.csv" >> .gitignore\ngit add .gitignore' },
      { title: "Commit your real work and push",
        command: 'git commit -m "Add analysis script"\ngit push origin main' }
    ],
    done: "The push completes. The big file is still on your computer, just not inside Git.",
    tip: "Need to share big data? Ask the project about Git LFS or release attachments."
  },
  {
    id: "permission-denied",
    category: "fork",
    title: "Permission denied pushing to a repo I don't own",
    error: "remote: Permission to someorg/project.git denied to yourname.\nfatal: ... error: 403",
    time: "8 min",
    why: "You cloned the project directly, but you cannot push to someone else's repository. The open-source way is: fork it, push to your own copy, then send a pull request from there.",
    steps: [
      { title: "Fork the repo on GitHub",
        text: "Open the project page and click Fork (top right). Now you own yourname/project." },
      { title: "Point origin at your fork",
        text: "Your commits and branches stay exactly as they are — only the address changes.",
        command: "git remote set-url origin https://github.com/YOUR-NAME/project.git" },
      { title: "Keep the original connected as upstream",
        command: "git remote add upstream https://github.com/ORIGINAL-OWNER/project.git" },
      { title: "Push to your fork",
        command: "git push -u origin fix-readme" },
      { title: "Open the pull request",
        text: "GitHub shows a 'Compare & pull request' banner. Base = the original's main, compare = your branch." }
    ],
    done: "The push succeeds to your fork and the pull request appears on the original repo.",
    tip: "For projects you don't maintain: fork first, then clone your fork."
  },
  {
    id: "sync-fork",
    category: "fork",
    title: "My fork is behind the original repository",
    error: "This branch is 23 commits behind original:main",
    time: "6 min",
    why: "A fork is a photo taken on the day you forked it — it does not update itself. You connect the original repo as a second remote called upstream, pull its new commits, and push them to your fork.",
    steps: [
      { title: "Check which remotes you have",
        text: "origin = your fork. If upstream is missing, add it in the next step.",
        command: "git remote -v" },
      { title: "One time only: register the original repo",
        command: "git remote add upstream https://github.com/ORIGINAL-OWNER/REPO.git" },
      { title: "Download its newest work",
        command: "git fetch upstream" },
      { title: "Update your local main",
        command: "git switch main\ngit merge upstream/main" },
      { title: "Push the freshness to your fork",
        command: "git push origin main" }
    ],
    done: "Your fork now says it is even with original:main.",
    tip: "GitHub's 'Sync fork' button does this on the server. Afterwards run git pull locally."
  },
  {
    id: "remote-exists",
    category: "fork",
    title: "error: remote origin already exists",
    error: "error: remote origin already exists",
    time: "3 min",
    why: "You ran git remote add origin in a repo that already has one — common when following two tutorials at once. You don't need to add it, just point the existing one at the right address.",
    steps: [
      { title: "See where origin points right now",
        text: "If the address is already correct, you are done.",
        command: "git remote -v" },
      { title: "Change the address instead of adding",
        command: "git remote set-url origin https://github.com/YOUR-NAME/REPO.git" },
      { title: "Check it worked",
        command: "git remote -v" }
    ],
    done: "Both lines show the repository you actually want.",
    tip: "Remember the trio: remote add (create), remote set-url (change), remote -v (look)."
  },
  {
    id: "wrong-branch",
    category: "branch",
    title: "I made my changes on the wrong branch",
    error: "git status on main shows edits that belong on a feature branch",
    time: "5 min",
    why: "Uncommitted changes are not attached to any branch — they float in your working folder, so Git can carry them somewhere else. If you already committed, branches are just movable labels, so we move the label instead of the work.",
    steps: [
      { title: "Not committed yet, and the branch does not exist? Just create it",
        text: "Creating a branch carries your uncommitted edits along automatically. Skip to step 4.",
        command: "git switch -c fix-readme" },
      { title: "Not committed, but the branch already exists? Pocket the edits",
        command: 'git stash push -m "my edits"\ngit switch fix-readme\ngit stash pop' },
      { title: "Already committed on main? Save the commit on a new branch",
        text: "This puts a new label on your commit, then rewinds main to match the server.",
        command: "git branch fix-readme\ngit fetch origin\ngit reset --hard origin/main\ngit switch fix-readme",
        warning: "--hard deletes uncommitted edits on main. Your commit is safe on the new branch — that is why we create it first." },
      { title: "Push the correct branch",
        command: "git push -u origin fix-readme" }
    ],
    done: "main matches the server, and your work lives on the feature branch.",
    tip: "Make 'git switch -c my-fix' a habit before touching any file. Branch first, edit second."
  },
  {
    id: "detached-head",
    category: "branch",
    title: "Git says I'm in 'detached HEAD' state",
    error: "You are in 'detached HEAD' state… commits here will be orphaned.",
    time: "3 min",
    why: "You checked out a commit or a tag directly, so you are standing on a snapshot instead of a branch. It sounds scary but it is harmless — give your position a branch name and you are home.",
    steps: [
      { title: "Made commits you want to keep? Name them",
        text: "This creates a branch exactly where you stand, so nothing is orphaned.",
        command: "git switch -c save-my-work" },
      { title: "Just looking around? Go back to a real branch",
        command: "git switch main" },
      { title: "Confirm you are on a branch",
        command: "git status" }
    ],
    done: "git status starts with 'On branch …' instead of 'HEAD detached'.",
    tip: "To explore old code safely: git switch -c look-around a1b2c3d."
  },
  {
    id: "undo-commit",
    category: "commit",
    title: "Undo my last commit but keep the changes",
    error: "You committed too early — but the code itself is fine.",
    time: "3 min",
    why: "git reset --soft HEAD~1 slides the branch label back one commit while leaving every change staged. Think 'uncommit', not 'delete'. The dangerous cousin is --hard, which throws edits away.",
    steps: [
      { title: "Was the commit already pushed?",
        text: "Not pushed → continue below. Already pushed and shared → jump to step 4 and use revert instead." },
      { title: "Uncommit, keeping everything staged",
        text: "HEAD~1 means 'one commit before now'. Your files do not change at all.",
        command: "git reset --soft HEAD~1" },
      { title: "Fix what was wrong and commit again",
        command: 'git add missing-file.js\ngit commit -m "A better, complete commit"' },
      { title: "Already pushed? Revert instead",
        text: "revert adds a new commit that undoes the old one. It is safe for shared history.",
        command: "git revert HEAD\ngit push",
        warning: "Never reset commits other people already pulled — it rewrites shared history." }
    ],
    done: "Locally the premature commit is gone and your edits are intact. Shared: a clean 'Revert …' commit.",
    tip: "Before committing, run git status then git diff --staged. Ten seconds of looking saves ten minutes of undoing."
  },
  {
    id: "commit-message",
    category: "commit",
    title: "Fix a typo in my last commit message",
    error: 'git log shows "fix stuf" — you meant "fix stuff".',
    time: "2 min",
    why: "--amend replaces your most recent commit with a corrected version. For a message-only fix it is instant. If you already pushed to your own pull request branch you need one careful force-push.",
    steps: [
      { title: "Rewrite the last commit message",
        text: "No files change, only the message.",
        command: 'git commit --amend -m "fix stuff: handle empty input"' },
      { title: "Not pushed yet? You are done",
        text: "Nothing else to do." },
      { title: "Already pushed to your own branch? Update it carefully",
        command: "git push --force-with-lease origin fix-readme",
        warning: "Only on a branch that is yours alone. --force-with-lease refuses if someone else pushed meanwhile. Never do this to main." }
    ],
    done: "git log --oneline shows the corrected message.",
    tip: "Write messages in the imperative: 'add', 'fix', 'remove'."
  }
];

/* The first-pull-request checklist. 4 phases, 5 items each = 20 steps. */
const checklist = [
  {
    title: "Get ready", subtitle: "fork → clone → connect", icon: "🍴", color: "#FFB020",
    items: [
      { text: "Fork the project on GitHub (Fork button, top right)." },
      { text: "Clone YOUR fork, not the original.",
        command: "git clone https://github.com/YOUR-NAME/REPO.git\ncd REPO" },
      { text: "Add the original repo as upstream.",
        command: "git remote add upstream https://github.com/ORIGINAL-OWNER/REPO.git" },
      { text: "Check the wiring: origin = your fork, upstream = original.",
        command: "git remote -v" },
      { text: "Set your name and email (use an email listed on your GitHub account).",
        command: 'git config --global user.name "Your Name"\ngit config --global user.email "you@example.com"' }
    ]
  },
  {
    title: "Make the change", subtitle: "fresh branch, small edits", icon: "🌿", color: "#3DDC84",
    items: [
      { text: "Update main before you start.",
        command: "git switch main\ngit pull upstream main" },
      { text: "Create a branch with a clear name.",
        command: "git switch -c fix/empty-input" },
      { text: "Read CONTRIBUTING.md and the whole issue thread." },
      { text: "Keep it small: one issue, one pull request. Run the tests." },
      { text: "Commit with a clear message.",
        command: 'git add path/to/file\ngit commit -m "fix: validate empty input (#123)"' }
    ]
  },
  {
    title: "Open the pull request", subtitle: "push, describe, double-check", icon: "📬", color: "#4C9AFF",
    items: [
      { text: "Push your branch to your fork.",
        command: "git push -u origin fix/empty-input" },
      { text: "Click 'Compare & pull request'. Base = original/main." },
      { text: "Write what changed and why. Add 'Fixes #123' to link the issue." },
      { text: "Scan the Files changed tab for stray files." },
      { text: "Tick 'Allow edits by maintainers' — it speeds up merging." }
    ]
  },
  {
    title: "After the review", subtitle: "respond, update, be kind", icon: "💬", color: "#A78BFA",
    items: [
      { text: "Reply to every comment, even just 'Done ✅'." },
      { text: "Push fixes to the same branch — the PR updates itself.",
        command: 'git add .\ngit commit -m "Address review feedback"\ngit push' },
      { text: "Resolve conflicts if GitHub shows them." },
      { text: "Click 'Re-request review' when you are ready." },
      { text: "Wait kindly. One polite ping after about a week is fine." }
    ]
  }
];

/* The cheat sheet. */
const cheatSheet = [
  { title: "Look around", icon: "🔍", rows: [
    ["git status", "What changed, what is staged, which branch. Run it constantly."],
    ["git log --oneline -10", "The last 10 commits, one line each."],
    ["git diff", "Your unstaged changes, line by line."],
    ["git diff --staged", "What will go into the next commit."],
    ["git remote -v", "Which servers this repo talks to."]
  ]},
  { title: "Save your work", icon: "💾", rows: [
    ["git add .", "Stage everything that changed (check status first)."],
    ['git commit -m "message"', "Save a snapshot with a message."],
    ["git push", "Send your commits to GitHub."],
    ["git pull", "Fetch and merge the remote's new commits."],
    ["git restore --staged FILE", "Unstage a file, keep the edits."]
  ]},
  { title: "Branches", icon: "🌿", rows: [
    ["git switch main", "Move to an existing branch."],
    ["git switch -c NEW-BRANCH", "Create a branch and move to it."],
    ["git fetch upstream", "Download the original repo's newest commits."],
    ["git merge upstream/main", "Bring those commits into your branch."],
    ["git stash", "Pocket your edits. Bring them back with git stash pop."]
  ]},
  { title: "Fix mistakes", icon: "⏪", rows: [
    ["git restore FILE", "Throw away unstaged edits in one file (careful!)."],
    ["git reset --soft HEAD~1", "Undo the last commit, keep the changes staged."],
    ["git revert HEAD", "Safely undo a pushed commit by adding its opposite."],
    ['git commit --amend -m "new message"', "Rewrite the last commit message."],
    ["git merge --abort", "Cancel a merge and go back to before it."]
  ]}
];


/* ---------- 2. SMALL HELPERS -------------------------------------- */

// Shortcut so we can write $("id") instead of document.getElementById("id")
function $(id) { return document.getElementById(id); }

// Turns < and > into safe characters so commands display correctly on the page
function safe(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Find one category or one problem by its id
function getCategory(id) { return categories.find(c => c.id === id); }
function getProblem(id) { return problems.find(p => p.id === id); }

// --- Saving progress in the browser ---
let saved = { checklist: [], steps: {} };
try {
  const stored = localStorage.getItem("gitHelperProgress");
  if (stored) saved = JSON.parse(stored);
} catch (e) { /* if storage is blocked we simply start fresh */ }

function saveProgress() {
  try { localStorage.setItem("gitHelperProgress", JSON.stringify(saved)); } catch (e) {}
}

// --- The little popup message at the bottom ---
let toastTimer;
function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

// --- Builds one black command box with a Copy button ---
function commandBox(command, label) {
  const needsNames = /[A-Z]{3,}|<.*>/.test(command); // does it contain placeholders?
  return `
    <div class="command-block">
      <div class="command-head">
        <span class="command-label">${label || "terminal"}</span>
        <button class="copy-button" type="button">⧉ Copy</button>
      </div>
      <code>${safe(command)}</code>
      ${needsNames ? '<div class="command-hint">Replace the CAPITAL words with your own names.</div>' : ""}
    </div>`;
}

// --- Gives every Copy button on the page its behaviour ---
// We use "onclick =" (not addEventListener) so calling this again never doubles up.
function activateCopyButtons() {
  document.querySelectorAll(".copy-button, .mini-copy").forEach(button => {
    button.onclick = function () {
      // Read the command text straight from the box next to this button
      const box = button.closest(".command-block") || button.closest(".cheat-row");
      const text = box.querySelector("code").innerText;

      copyToClipboard(text).then(ok => {
        if (!ok) { showToast("Copy failed — please select the text manually."); return; }
        const original = button.innerHTML;
        button.classList.add("copied");
        button.innerHTML = button.classList.contains("mini-copy") ? "✓" : "✓ Copied!";
        showToast("Command copied to your clipboard ✓");
        setTimeout(() => { button.classList.remove("copied"); button.innerHTML = original; }, 1600);
      });
    };
  });
}

// Modern clipboard, with an older fallback for browsers that block it
function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => oldCopy(text));
  }
  return Promise.resolve(oldCopy(text));
}
function oldCopy(text) {
  const area = document.createElement("textarea");
  area.value = text;
  area.style.position = "fixed";
  area.style.left = "-9999px";
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
  area.remove();
  return ok;
}


/* ---------- 3. PROBLEM CARDS, SEARCH AND FILTERS ------------------- */

let activeCategory = "all";
let searchText = "";

// Draw the row of category buttons
function showFilters() {
  $("filters").innerHTML = categories.map(category => {
    const count = category.id === "all"
      ? problems.length
      : problems.filter(p => p.category === category.id).length;
    const active = category.id === activeCategory ? " active" : "";
    return `<button class="filter${active}" data-category="${category.id}" style="color:${category.color}">
              ${category.icon} ${category.name} <span class="count">${count}</span>
            </button>`;
  }).join("");

  // Clicking a filter redraws the cards
  document.querySelectorAll(".filter").forEach(button => {
    button.onclick = function () {
      activeCategory = button.dataset.category;
      showFilters();
      showCards();
    };
  });
}

// How many steps of a problem has the user ticked?
function stepsDone(problemId) {
  return (saved.steps[problemId] || []).length;
}

// Draw the grid of problem cards
function showCards() {
  const words = searchText.toLowerCase().trim().split(/\s+/).filter(Boolean);

  const matching = problems.filter(problem => {
    if (activeCategory !== "all" && problem.category !== activeCategory) return false;
    const haystack = (problem.title + " " + problem.error + " " + problem.why).toLowerCase();
    return words.every(word => haystack.includes(word));
  });

  $("cardGrid").innerHTML = matching.map(problem => {
    const category = getCategory(problem.category);
    const done = stepsDone(problem.id);
    let status = "";
    if (done === problem.steps.length) status = '<span class="card-status solved">✓ Solved</span>';
    else if (done > 0) status = `<span class="card-status">${done}/${problem.steps.length} done</span>`;

    return `
      <button class="card" data-id="${problem.id}" style="--accent:${category.color}">
        <div class="card-top">
          <span class="card-icon">${category.icon}</span>
          <span class="card-category">${category.name}</span>
          <span class="card-time">${problem.time}</span>
        </div>
        <h3>${problem.title}</h3>
        <div class="card-error">${safe(problem.error)}</div>
        <div class="card-bottom">
          <span class="card-steps">${problem.steps.length} steps</span>
          ${status}
          <span class="card-open">Fix it →</span>
        </div>
      </button>`;
  }).join("");

  // Clicking a card opens the side panel
  document.querySelectorAll(".card").forEach(card => {
    card.onclick = () => openProblem(card.dataset.id);
  });

  // Result text and the "nothing found" box
  $("resultCount").innerHTML = `Showing <b>${matching.length}</b> of ${problems.length} fixes`;
  $("emptyState").hidden = matching.length > 0;

  // Hint under the hero search box
  $("searchHint").textContent = searchText
    ? `${matching.length} fix${matching.length === 1 ? "" : "es"} match — see them below ↓`
    : "";
}

// Both search boxes stay in sync and filter the same list
function useSearch(value) {
  searchText = value;
  $("heroSearch").value = value;
  $("librarySearch").value = value;
  showCards();
}


/* ---------- 4. THE SIDE PANEL (step-by-step instructions) ---------- */

let openProblemId = null;

function openProblem(id) {
  const problem = getProblem(id);
  const category = getCategory(problem.category);
  openProblemId = id;

  const stepsHTML = problem.steps.map((step, index) => {
    const isDone = (saved.steps[id] || []).includes(index);
    return `
      <li class="step${isDone ? " done" : ""}">
        <input type="checkbox" class="step-check" data-index="${index}" ${isDone ? "checked" : ""}
               aria-label="Mark step ${index + 1} as done">
        <span class="step-number">${isDone ? "✓" : index + 1}</span>
        <div class="step-content">
          <h4>${step.title}</h4>
          ${step.text ? `<p>${step.text}</p>` : ""}
          ${step.command ? commandBox(step.command) : ""}
          ${step.example ? `<pre class="example">${safe(step.example)}</pre>` : ""}
          ${step.warning ? `<div class="warning"><span>⚠️</span><span>${step.warning}</span></div>` : ""}
        </div>
      </li>`;
  }).join("");

  $("panel").style.setProperty("--accent", category.color);
  $("panel").innerHTML = `
    <div class="panel-head">
      <div class="panel-head-top">
        <span class="panel-category">${category.icon} ${category.name}</span>
        <button class="close-button" id="closePanel" aria-label="Close">✕</button>
      </div>
      <h2>${problem.title}</h2>
      <div class="panel-error">${safe(problem.error)}</div>
      <div class="panel-progress">
        <div class="track"><i id="panelFill"></i></div>
        <span id="panelCount"></span>
        <button class="reset-link" id="resetSteps">reset</button>
      </div>
    </div>
    <div class="panel-body">
      <div class="info-box why"><h4>💡 Why this happens</h4>${problem.why}</div>
      <ol class="steps">${stepsHTML}</ol>
      <div class="info-box done"><h4>✅ How you know it worked</h4>${problem.done}</div>
      <div class="info-box tip"><h4>🛡️ Avoid it next time</h4>${problem.tip}</div>
    </div>`;

  // Wire up the panel's controls
  $("closePanel").onclick = closePanel;
  $("resetSteps").onclick = function () {
    saved.steps[id] = [];
    saveProgress();
    openProblem(id);      // redraw the panel
    showCards();          // update the card badge
    showToast("Step progress reset for this fix.");
  };
  document.querySelectorAll(".step-check").forEach(box => {
    box.onchange = function () {
      const index = Number(box.dataset.index);
      let list = saved.steps[id] || [];
      if (box.checked) { if (!list.includes(index)) list.push(index); }
      else { list = list.filter(i => i !== index); }
      saved.steps[id] = list;
      saveProgress();

      // Update this step's look
      const li = box.closest(".step");
      li.classList.toggle("done", box.checked);
      li.querySelector(".step-number").textContent = box.checked ? "✓" : index + 1;

      updatePanelProgress();
      showCards();
      if (list.length === problem.steps.length) showToast("All steps done — problem solved 🎉");
    };
  });

  activateCopyButtons();
  updatePanelProgress();

  // Show the panel and stop the page behind it from scrolling
  $("panel").classList.add("open");
  $("backdrop").classList.add("show");
  document.body.classList.add("no-scroll");
  $("panel").scrollTop = 0;
  $("closePanel").focus();
}

function updatePanelProgress() {
  const problem = getProblem(openProblemId);
  if (!problem) return;
  const done = stepsDone(openProblemId);
  const percent = (done / problem.steps.length) * 100;
  const fill = $("panelFill");
  fill.style.width = percent + "%";
  fill.classList.toggle("full", percent === 100);
  $("panelCount").textContent = done + "/" + problem.steps.length + " steps";
}

function closePanel() {
  $("panel").classList.remove("open");
  $("backdrop").classList.remove("show");
  document.body.classList.remove("no-scroll");
  openProblemId = null;
}


/* ---------- 5. THE CHECKLIST --------------------------------------- */

// Each item gets an id like "0-2" (phase 0, item 2)
function showChecklist() {
  $("phases").innerHTML = checklist.map((phase, phaseIndex) => {
    const items = phase.items.map((item, itemIndex) => {
      const id = phaseIndex + "-" + itemIndex;
      const isDone = saved.checklist.includes(id);
      return `
        <div class="check-item${isDone ? " done" : ""}">
          <label class="check-label">
            <input type="checkbox" data-id="${id}" ${isDone ? "checked" : ""}>
            <span class="box">✓</span>
            <span class="check-text">${item.text}</span>
          </label>
          ${item.command ? commandBox(item.command) : ""}
        </div>`;
    }).join("");

    return `
      <div class="phase" style="--accent:${phase.color}">
        <div class="phase-head">
          <span class="phase-icon">${phase.icon}</span>
          <div><h3>${phase.title}</h3><p>${phase.subtitle}</p></div>
          <span class="phase-count" id="phaseCount${phaseIndex}"></span>
        </div>
        ${items}
      </div>`;
  }).join("");

  document.querySelectorAll(".check-item input").forEach(box => {
    box.onchange = function () {
      const id = box.dataset.id;
      if (box.checked) { if (!saved.checklist.includes(id)) saved.checklist.push(id); }
      else { saved.checklist = saved.checklist.filter(x => x !== id); }
      saveProgress();
      box.closest(".check-item").classList.toggle("done", box.checked);
      updateChecklistProgress();
    };
  });

  activateCopyButtons();
  updateChecklistProgress();
}

function updateChecklistProgress() {
  const total = checklist.reduce((sum, phase) => sum + phase.items.length, 0);
  const done = saved.checklist.length;
  const percent = Math.round((done / total) * 100);

  $("progressPercent").textContent = percent + "%";
  $("progressFill").style.width = percent + "%";
  $("progressDone").textContent = done;
  $("navProgressFill").style.width = percent + "%";
  $("navProgressText").textContent = done + "/" + total;

  // A different encouraging message at each stage
  let message = "Fork it. You've got this. 🌱";
  if (percent >= 25) message = "Nice — your branch is alive. 🌿";
  if (percent >= 50) message = "Halfway. Your change is real now. ⚡";
  if (percent >= 75) message = "Your PR is out in the world. 📬";
  if (percent === 100) message = "You did the whole thing. Welcome to open source! 🎉";
  $("progressMessage").textContent = message;

  // Per-phase counters, e.g. "3/5"
  checklist.forEach((phase, phaseIndex) => {
    const doneHere = phase.items.filter((item, itemIndex) =>
      saved.checklist.includes(phaseIndex + "-" + itemIndex)).length;
    $("phaseCount" + phaseIndex).textContent = doneHere + "/" + phase.items.length;
  });
}


/* ---------- 6. THE CHEAT SHEET ------------------------------------- */

function showCheatSheet() {
  $("cheatGrid").innerHTML = cheatSheet.map(group => `
    <div class="cheat-card">
      <h3>${group.icon} ${group.title}</h3>
      ${group.rows.map(row => `
        <div class="cheat-row">
          <div><code>${safe(row[0])}</code><p>${row[1]}</p></div>
          <button class="mini-copy" type="button" aria-label="Copy command">⧉</button>
        </div>`).join("")}
    </div>`).join("");

  activateCopyButtons();
}


/* ---------- 7. MENU, SCROLL EFFECTS AND START-UP ------------------- */

// Mobile menu open/close
$("menuButton").onclick = function () {
  $("navLinks").classList.toggle("open");
};
document.querySelectorAll(".nav-link").forEach(link => {
  link.onclick = () => $("navLinks").classList.remove("open");
});

// Closing things: backdrop click and the Escape key
$("backdrop").onclick = closePanel;
document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closePanel();
    $("navLinks").classList.remove("open");
  }
  // Press "/" anywhere to jump to the search box
  if (event.key === "/" && document.activeElement.tagName !== "INPUT") {
    event.preventDefault();
    $("heroSearch").focus();
  }
});

// Both search boxes
$("heroSearch").oninput = event => useSearch(event.target.value);
$("librarySearch").oninput = event => useSearch(event.target.value);
$("clearSearchButton").onclick = function () {
  activeCategory = "all";
  useSearch("");
  showFilters();
};

// Reset the whole checklist
$("resetChecklist").onclick = function () {
  saved.checklist = [];
  saveProgress();
  showChecklist();
  showToast("Checklist reset. Fresh start!");
};

// Highlight the nav link of the section you are looking at
const sectionWatcher = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.toggle("active", link.getAttribute("href") === "#" + entry.target.id);
      });
    }
  });
}, { rootMargin: "-40% 0px -55% 0px" });

/* --- Start everything --- */
showFilters();
showCards();
showChecklist();
showCheatSheet();

// Fill in the hero numbers from the real data
$("statProblems").textContent = problems.length;
let commandCount = 0;
problems.forEach(p => p.steps.forEach(s => { if (s.command) commandCount += s.command.split("\n").length; }));
$("statCommands").textContent = commandCount;

document.querySelectorAll(".section").forEach(section => sectionWatcher.observe(section));