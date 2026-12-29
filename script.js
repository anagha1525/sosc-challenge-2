/* ===================== script.js =====================
   1. Content: problems, follow-up answers, checklist, cheat sheet
   2. Small helpers (save, toast, copy, command boxes)
   3. Problem cards, search, filters
   4. Side panel: steps + "still stuck" helper
   5. Checklist + submit-for-review report
   6. Cheat sheet
   7. Menu, keys, start-up
====================================================== */


/* ---------- 1. CONTENT ------------------------------------------- */

const categories = [
  { id: "all",       name: "All problems",    icon: "🧰", color: "#FF9558" },
  { id: "conflicts", name: "Merge conflicts", icon: "🔀", color: "#FF6B35" },
  { id: "pr",        name: "Pull requests",   icon: "📬", color: "#4C9AFF" },
  { id: "push",      name: "Push problems",   icon: "📤", color: "#FFB020" },
  { id: "fork",      name: "Forks & remotes", icon: "🍴", color: "#FF6FB5" },
  { id: "branch",    name: "Branches",        icon: "🌿", color: "#3DDC84" },
  { id: "commit",    name: "Commits",         icon: "✏️", color: "#A78BFA" }
];

/* Each problem also has "chips": short things a beginner might say
   when the fix doesn't work. Clicking one feeds it to the helper. */
const problems = [
  {
    id: "pr-conflict", category: "conflicts", time: "10 min",
    title: "GitHub says my pull request has conflicts",
    error: "This branch has conflicts that must be resolved.",
    chips: ["I don't have upstream", "I'm stuck in an editor", "The markers are still there"],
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
    id: "pull-conflict", category: "conflicts", time: "8 min",
    title: "git pull stopped with CONFLICT",
    error: "CONFLICT (content): Merge conflict in app.js\nAutomatic merge failed; fix conflicts and then commit.",
    chips: ["local changes would be overwritten", "I'm stuck in an editor", "I want to undo everything"],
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
      { title: "Mark the file as resolved", command: "git add app.js" },
      { title: "Commit the finished merge", command: 'git commit -m "Resolve merge conflict in app.js"' }
    ],
    done: "git status says 'nothing to commit, working tree clean' and no marker lines are left in the file.",
    tip: "Pull before you start working each day. Conflicts shrink when changes are small."
  },
  {
    id: "abort-merge", category: "conflicts", time: "2 min",
    title: "I'm lost in a merge — take me back",
    error: "error: you need to resolve your current index first",
    chips: ["Nothing happened", "I lost my commits", "not a git repository"],
    why: "Git keeps a 'before' snapshot whenever a merge or rebase starts, and one command rewinds to it. Aborting is not failure — it is the undo button.",
    steps: [
      { title: "Check what is paused",
        text: "'You have unmerged paths' means a merge. 'rebase in progress' means a rebase.",
        command: "git status" },
      { title: "If it is a merge, abort it", command: "git merge --abort" },
      { title: "If it is a rebase, abort that instead", command: "git rebase --abort" },
      { title: "Confirm you are back to normal", command: "git status" }
    ],
    done: "No 'merging' or 'rebasing' in git status. Your work is exactly where it was before.",
    tip: "Before anything risky, make a spare branch: git branch backup. It is a free save point."
  },
  {
    id: "update-pr", category: "pr", time: "4 min",
    title: "A reviewer asked for changes",
    error: '✗ Changes requested — "Could you also handle the empty input case?"',
    chips: ["My PR is not updated", "It still says rejected", "pre-commit hook failed"],
    why: "A pull request is not a snapshot, it is a live view of your branch. Every new commit you push to that same branch shows up in the pull request automatically. Never close it and open a new one just to address feedback.",
    steps: [
      { title: "Switch to the same branch", command: "git switch fix-readme" },
      { title: "Make the edits in your editor", text: "Same files, same branch. Just fix what the reviewer asked for." },
      { title: "Stage and commit the fixes",
        command: 'git add .\ngit commit -m "Handle empty input (review feedback)"' },
      { title: "Push to the same branch", command: "git push origin fix-readme" },
      { title: "Reply on GitHub",
        text: "Answer each comment ('Done in the latest commit ✅') and click 'Re-request review' next to the reviewer's name." }
    ],
    done: "Your new commit appears in the Commits tab and the diff updates automatically.",
    tip: "Push unfinished work as a Draft pull request if you want early feedback."
  },
  {
    id: "wrong-files", category: "pr", time: "8 min",
    title: "My pull request contains files I never meant to change",
    error: "Files changed: 27 — node_modules/, .DS_Store, debug.log…",
    chips: ["nothing to commit", "pathspec did not match", "I deleted the wrong file"],
    why: "git add . stages everything that changed, including editor junk, logs and dependencies. Those files rode along into your commit. The fix is to stop tracking them (while keeping them on your disk) and tell Git to ignore them forever.",
    steps: [
      { title: "Switch to your pull request branch", command: "git switch fix-readme" },
      { title: "Stop tracking the junk files",
        text: "--cached means 'stop tracking, keep the file on my computer'. Use -r for a whole folder.",
        command: "git rm --cached debug.log\ngit rm -r --cached node_modules",
        warning: "Only untrack files that should never be in the repo. Never untrack your real source files." },
      { title: "Add them to .gitignore",
        text: "One pattern per line. This stops them coming back.",
        command: 'echo "node_modules/" >> .gitignore\necho "debug.log" >> .gitignore\necho ".DS_Store" >> .gitignore' },
      { title: "Commit the cleanup",
        command: 'git add .gitignore\ngit commit -m "Remove accidental files and update .gitignore"' },
      { title: "Push and check the Files changed tab", command: "git push origin fix-readme" }
    ],
    done: "The Files changed tab lists only the files you meant to edit.",
    tip: "Run git status before every commit, and add a .gitignore at the start of the project."
  },
  {
    id: "out-of-date", category: "pr", time: "5 min",
    title: "My branch is out of date with the base branch",
    error: "This branch is out-of-date with the base branch. [Update branch]",
    chips: ["already up to date", "I don't have upstream", "need to specify how to reconcile"],
    why: "Main moved forward after you created your branch. Your work still applies, but maintainers like to see it tested against the newest code. Updating just means bringing main's new commits into your branch.",
    steps: [
      { title: "Switch to your branch", command: "git switch fix-readme" },
      { title: "Fetch the newest main", text: "Forked project → upstream. Direct clone → origin.", command: "git fetch upstream" },
      { title: "Merge it into your branch", command: "git merge upstream/main",
        warning: "If a conflict appears, follow the 'pull request has conflicts' fix, then come back." },
      { title: "Push the update", command: "git push origin fix-readme" }
    ],
    done: "The out-of-date banner disappears and the tests run again against the newest main.",
    tip: "If there are no conflicts, GitHub's 'Update branch' button does all of this for you."
  },
  {
    id: "push-rejected", category: "push", time: "5 min",
    title: "Push rejected — remote contains work I don't have",
    error: "! [rejected] main -> main (fetch first)\nerror: failed to push some refs",
    chips: ["It still says rejected", "need to specify how to reconcile", "local changes would be overwritten"],
    why: "Someone (or you from another machine, or an edit made on the GitHub website) added commits after your last sync. Git refuses to overwrite them. The remedy is: combine first, then push.",
    steps: [
      { title: "Pull the remote's new commits",
        text: "This downloads their work and merges it with yours. Use your branch name if you are not on main.",
        command: "git pull origin main" },
      { title: "If an editor opens, save and close it",
        text: "Git wants a merge message; the default is fine.",
        warning: "Stuck in Vim? Press Esc, type :wq and press Enter. Everyone gets trapped once." },
      { title: "Resolve conflicts if any appear", text: "See the 'git pull stopped with CONFLICT' fix, then continue here." },
      { title: "Push again", command: "git push origin main" }
    ],
    done: "The push prints 'main -> main' with no 'rejected' line.",
    tip: "Run git pull before you start working and before you push."
  },
  {
    id: "auth-failed", category: "push", time: "10 min",
    title: "GitHub says password authentication was removed",
    error: "remote: Support for password authentication was removed.\nfatal: Authentication failed",
    chips: ["authentication failed", "Permission denied (publickey)", "denied to my username"],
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
      { title: "Push again to confirm", command: "git push" }
    ],
    done: "Push works without a password prompt, and future pushes just work.",
    tip: "Tokens are passwords. Never paste one into your code or a commit."
  },
  {
    id: "large-file", category: "push", time: "10 min",
    title: "Push rejected — file is bigger than 100 MB",
    error: "remote: error: File data/big.csv is 156 MB; exceeds GitHub's limit of 100 MB",
    chips: ["It still says rejected", "I lost my commits", "nothing to commit"],
    why: "GitHub blocks files over 100 MB. Deleting the file in a new commit is not enough, because it still lives inside the older commit you are pushing. You have to remove it from the commit itself.",
    steps: [
      { title: "Check the big file is only in your last commit", command: "git log --oneline -5",
        warning: "If the file was added several commits ago, this simple fix is not enough — ask a maintainer about git filter-repo." },
      { title: "Undo the last commit but keep all your files",
        text: "--soft keeps every change staged. Nothing on your disk is touched.",
        command: "git reset --soft HEAD~1" },
      { title: "Take the big file out of the staging area", command: "git restore --staged data/big.csv" },
      { title: "Ignore it so it cannot come back", command: 'echo "data/big.csv" >> .gitignore\ngit add .gitignore' },
      { title: "Commit your real work and push", command: 'git commit -m "Add analysis script"\ngit push origin main' }
    ],
    done: "The push completes. The big file is still on your computer, just not inside Git.",
    tip: "Need to share big data? Ask the project about Git LFS or release attachments."
  },
  {
    id: "permission-denied", category: "fork", time: "8 min",
    title: "Permission denied pushing to a repo I don't own",
    error: "remote: Permission to someorg/project.git denied to yourname.\nfatal: ... error: 403",
    chips: ["denied to my username", "Permission denied (publickey)", "src refspec does not match"],
    why: "You cloned the project directly, but you cannot push to someone else's repository. The open-source way is: fork it, push to your own copy, then send a pull request from there.",
    steps: [
      { title: "Fork the repo on GitHub", text: "Open the project page and click Fork (top right). Now you own yourname/project." },
      { title: "Point origin at your fork",
        text: "Your commits and branches stay exactly as they are — only the address changes.",
        command: "git remote set-url origin https://github.com/YOUR-NAME/project.git" },
      { title: "Keep the original connected as upstream",
        command: "git remote add upstream https://github.com/ORIGINAL-OWNER/project.git" },
      { title: "Push to your fork", command: "git push -u origin fix-readme" },
      { title: "Open the pull request",
        text: "GitHub shows a 'Compare & pull request' banner. Base = the original's main, compare = your branch." }
    ],
    done: "The push succeeds to your fork and the pull request appears on the original repo.",
    tip: "For projects you don't maintain: fork first, then clone your fork."
  },
  {
    id: "sync-fork", category: "fork", time: "6 min",
    title: "My fork is behind the original repository",
    error: "This branch is 23 commits behind original:main",
    chips: ["upstream does not appear to be a git repository", "already up to date", "refusing to merge unrelated histories"],
    why: "A fork is a photo taken on the day you forked it — it does not update itself. You connect the original repo as a second remote called upstream, pull its new commits, and push them to your fork.",
    steps: [
      { title: "Check which remotes you have", text: "origin = your fork. If upstream is missing, add it in the next step.", command: "git remote -v" },
      { title: "One time only: register the original repo", command: "git remote add upstream https://github.com/ORIGINAL-OWNER/REPO.git" },
      { title: "Download its newest work", command: "git fetch upstream" },
      { title: "Update your local main", command: "git switch main\ngit merge upstream/main" },
      { title: "Push the freshness to your fork", command: "git push origin main" }
    ],
    done: "Your fork now says it is even with original:main.",
    tip: "GitHub's 'Sync fork' button does this on the server. Afterwards run git pull locally."
  },
  {
    id: "remote-exists", category: "fork", time: "3 min",
    title: "error: remote origin already exists",
    error: "error: remote origin already exists",
    chips: ["not a git repository", "authentication failed", "src refspec does not match"],
    why: "You ran git remote add origin in a repo that already has one — common when following two tutorials at once. You don't need to add it, just point the existing one at the right address.",
    steps: [
      { title: "See where origin points right now", text: "If the address is already correct, you are done.", command: "git remote -v" },
      { title: "Change the address instead of adding", command: "git remote set-url origin https://github.com/YOUR-NAME/REPO.git" },
      { title: "Check it worked", command: "git remote -v" }
    ],
    done: "Both lines show the repository you actually want.",
    tip: "Remember the trio: remote add (create), remote set-url (change), remote -v (look)."
  },
  {
    id: "wrong-branch", category: "branch", time: "5 min",
    title: "I made my changes on the wrong branch",
    error: "git status on main shows edits that belong on a feature branch",
    chips: ["local changes would be overwritten", "I lost my commits", "pathspec did not match"],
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
      { title: "Push the correct branch", command: "git push -u origin fix-readme" }
    ],
    done: "main matches the server, and your work lives on the feature branch.",
    tip: "Make 'git switch -c my-fix' a habit before touching any file. Branch first, edit second."
  },
  {
    id: "detached-head", category: "branch", time: "3 min",
    title: "Git says I'm in 'detached HEAD' state",
    error: "You are in 'detached HEAD' state… commits here will be orphaned.",
    chips: ["I lost my commits", "src refspec does not match", "nothing to commit"],
    why: "You checked out a commit or a tag directly, so you are standing on a snapshot instead of a branch. It sounds scary but it is harmless — give your position a branch name and you are home.",
    steps: [
      { title: "Made commits you want to keep? Name them",
        text: "This creates a branch exactly where you stand, so nothing is orphaned.",
        command: "git switch -c save-my-work" },
      { title: "Just looking around? Go back to a real branch", command: "git switch main" },
      { title: "Confirm you are on a branch", command: "git status" }
    ],
    done: "git status starts with 'On branch …' instead of 'HEAD detached'.",
    tip: "To explore old code safely: git switch -c look-around a1b2c3d."
  },
  {
    id: "undo-commit", category: "commit", time: "3 min",
    title: "Undo my last commit but keep the changes",
    error: "You committed too early — but the code itself is fine.",
    chips: ["I lost my commits", "It still says rejected", "Please tell me who you are"],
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
    id: "commit-message", category: "commit", time: "2 min",
    title: "Fix a typo in my last commit message",
    error: 'git log shows "fix stuf" — you meant "fix stuff".',
    chips: ["It still says rejected", "force push", "Please tell me who you are"],
    why: "--amend replaces your most recent commit with a corrected version. For a message-only fix it is instant. If you already pushed to your own pull request branch you need one careful force-push.",
    steps: [
      { title: "Rewrite the last commit message", text: "No files change, only the message.",
        command: 'git commit --amend -m "fix stuff: handle empty input"' },
      { title: "Not pushed yet? You are done", text: "Nothing else to do." },
      { title: "Already pushed to your own branch? Update it carefully",
        command: "git push --force-with-lease origin fix-readme",
        warning: "Only on a branch that is yours alone. --force-with-lease refuses if someone else pushed meanwhile. Never do this to main." }
    ],
    done: "git log --oneline shows the corrected message.",
    tip: "Write messages in the imperative: 'add', 'fix', 'remove'."
  }
];

/* FOLLOW-UP ANSWERS.
   When someone is still stuck inside a fix, we read what they typed and
   look for these words. Longer phrases score higher, so the most specific
   answer wins. "steps" is a list of {text, command}. */
const stuckAnswers = [
  {
    id: "not-a-repo",
    words: ["not a git repository", "not a git repo"],
    title: "Your terminal isn't inside the project folder",
    happening: "Git looks for a hidden .git folder in the directory your terminal is sitting in. This message means it isn't there — usually you opened a new terminal (which starts in your home folder) or you are one folder above the project.",
    steps: [
      { text: "See which folder you are in.", command: "pwd" },
      { text: "Move into the project folder you cloned.", command: "cd REPO" },
      { text: "Check Git is happy here now.", command: "git status" }
    ],
    warning: "On Windows, use cd on its own to print the folder. If there is no .git folder anywhere, you cloned into a different place — clone again somewhere you can find."
  },
  {
    id: "no-upstream",
    words: ["upstream does not appear to be a git repository", "don't have upstream", "no upstream", "no such remote", "unknown revision", "upstream"],
    title: "The nickname 'upstream' doesn't exist in your clone yet",
    happening: "Git only creates one remote nickname for you: origin, pointing at whatever you cloned. 'upstream' is a nickname you add once by hand. Until you add it, every command mentioning upstream fails.",
    steps: [
      { text: "Look at the nicknames you actually have.", command: "git remote -v" },
      { text: "Add the original project as upstream (one time only).", command: "git remote add upstream https://github.com/ORIGINAL-OWNER/REPO.git" },
      { text: "Now the fetch will work.", command: "git fetch upstream" }
    ],
    warning: "If you cloned the original repo directly (no fork), there is no upstream — just use origin everywhere the guide says upstream."
  },
  {
    id: "editor-stuck",
    words: ["stuck in an editor", "stuck in", "vim", ":wq", "can't type", "editor opened", "nano", "merge message"],
    title: "Git opened a text editor and is waiting for you",
    happening: "Git wants a message for the merge or commit, so it opened your default editor inside the terminal. If that editor is Vim, typing does nothing until you switch modes — that is why it feels frozen.",
    steps: [
      { text: "To accept the message: press Esc, type :wq and press Enter. (In nano: Ctrl+O, Enter, then Ctrl+X.)" },
      { text: "To cancel instead: press Esc, type :q! and press Enter. Git aborts the commit." },
      { text: "Make Git use a friendly editor from now on.", command: 'git config --global core.editor "code --wait"' }
    ],
    warning: "That last line assumes VS Code is installed. Use nano instead of code --wait if you prefer a simple terminal editor."
  },
  {
    id: "local-changes",
    words: ["local changes would be overwritten", "commit your changes or stash", "please commit or stash", "would be overwritten by merge"],
    title: "Uncommitted edits are in the way",
    happening: "You have edits you haven't committed, and the pull or merge needs to change those same files. Git refuses rather than silently destroying your work. Park the edits, do the update, then bring them back.",
    steps: [
      { text: "See which files have uncommitted edits.", command: "git status" },
      { text: "Put those edits in a pocket.", command: 'git stash push -m "before updating"' },
      { text: "Do the update that was blocked.", command: "git pull" },
      { text: "Take your edits back out.", command: "git stash pop" }
    ],
    warning: "If stash pop reports a conflict, resolve it like any other conflict: edit the file, git add it, then commit."
  },
  {
    id: "divergent",
    words: ["need to specify how to reconcile", "divergent branches", "pull.rebase", "fatal: need to specify"],
    title: "Git is asking how you like to combine histories",
    happening: "Both your branch and the remote have new commits. Newer Git versions refuse to guess whether you want a merge or a rebase. It is a one-time preference question, not a problem with your work.",
    steps: [
      { text: "Choose merge — the safest option for beginners.", command: "git config --global pull.rebase false" },
      { text: "Run the pull again.", command: "git pull" }
    ],
    warning: "If a merge message editor opens, save and close it. If conflicts appear, resolve them and commit."
  },
  {
    id: "unrelated-histories",
    words: ["refusing to merge unrelated histories", "unrelated histories"],
    title: "The two repositories share no common starting point",
    happening: "This happens when GitHub created the repo with a README, and you separately ran git init on your own folder. Both have history, but neither descends from the other, so Git stops.",
    steps: [
      { text: "Allow the two histories to join.", command: "git pull origin main --allow-unrelated-histories" },
      { text: "Resolve any conflicts, then commit.", command: 'git add .\ngit commit -m "Join local and remote history"' },
      { text: "Push and link the branch.", command: "git push -u origin main" }
    ],
    warning: "Only use that flag when you are sure both sides really are the same project."
  },
  {
    id: "src-refspec",
    words: ["src refspec", "does not match any"],
    title: "Git can't find a branch with that name",
    happening: "Either the branch name is spelled differently, or you haven't made your first commit yet. A branch does not really exist until it has at least one commit, so there is nothing to push.",
    steps: [
      { text: "Check the exact branch name you are on.", command: "git branch --show-current" },
      { text: "If it says nothing, make your first commit.", command: 'git add .\ngit commit -m "First commit"' },
      { text: "Push using the real branch name.", command: "git push -u origin BRANCH" }
    ]
  },
  {
    id: "pathspec",
    words: ["pathspec", "did not match any file"],
    title: "That file or branch name doesn't exist from where you stand",
    happening: "Git paths are relative to your current folder, and names are case-sensitive. This error means Git looked and found nothing matching what you typed.",
    steps: [
      { text: "See the real file names and their paths.", command: "git status" },
      { text: "See the real branch names, including remote ones.", command: "git branch -a" },
      { text: "Copy the exact name from that output instead of typing it from memory." }
    ],
    warning: "If the branch only exists on the server, fetch first: git fetch, then switch to it."
  },
  {
    id: "who-are-you",
    words: ["please tell me who you are", "user.email", "identity unknown", "empty ident"],
    title: "Git doesn't know who to credit the commit to",
    happening: "Every commit stores a name and an email. This is local configuration, not a login — Git just needs the label to stamp on your work.",
    steps: [
      { text: "Set your name and the email you use on GitHub.", command: 'git config --global user.name "Your Name"\ngit config --global user.email "you@example.com"' },
      { text: "Run the commit again.", command: 'git commit -m "Your message"' }
    ],
    warning: "Use an email that is listed in GitHub → Settings → Emails, otherwise your commits won't link to your profile."
  },
  {
    id: "nothing-to-commit",
    words: ["nothing to commit", "working tree clean", "nothing happened", "no changes added"],
    title: "Git sees no new changes to save",
    happening: "Three usual reasons: your edits are already committed, you edited files in a different folder than the one your terminal is in, or the file is being ignored by .gitignore.",
    steps: [
      { text: "Check the folder and the state.", command: "git status" },
      { text: "Check whether your work is already saved.", command: "git log --oneline -3" },
      { text: "Check whether the file is being ignored.", command: "git check-ignore -v FILE" }
    ],
    warning: "If check-ignore prints a line, that .gitignore rule is why the file never appears. Remove the rule if the file belongs in the repo."
  },
  {
    id: "auth-failed",
    words: ["authentication failed", "support for password authentication", "password", "token", "401"],
    title: "GitHub rejected your credentials",
    happening: "Over HTTPS, GitHub no longer accepts your account password. It wants a personal access token, or a login stored by the GitHub CLI. An old, wrong password saved in your keychain will keep failing until you replace it.",
    steps: [
      { text: "Log in once with the GitHub CLI (from cli.github.com).", command: "gh auth login" },
      { text: "Or clear the saved wrong password, then push and paste a token as the password.", command: "git credential reject" },
      { text: "Try the push again.", command: "git push" }
    ],
    warning: "Create a token at GitHub → Settings → Developer settings → Personal access tokens, with the repo scope."
  },
  {
    id: "ssh-key",
    words: ["permission denied (publickey)", "publickey", "host key verification", "ssh"],
    title: "You're using an SSH address without a registered key",
    happening: "Your remote URL starts with git@github.com, which requires an SSH key that GitHub recognises. Your machine either has no key or never uploaded it. Switching to HTTPS is the quickest way out.",
    steps: [
      { text: "Confirm the address really is SSH.", command: "git remote -v" },
      { text: "Switch to the HTTPS address instead.", command: "git remote set-url origin https://github.com/YOUR-NAME/REPO.git" },
      { text: "Push again (use a token as the password).", command: "git push" }
    ],
    warning: "Prefer SSH long-term? Run ssh-keygen -t ed25519 -C \"you@example.com\", then paste the .pub file contents into GitHub → Settings → SSH keys."
  },
  {
    id: "permission-403",
    words: ["denied to", "permission to", "403", "permission denied"],
    title: "You're pushing to a repository you don't own",
    happening: "A 403 with your username in it means GitHub knows who you are but you have no write access. You need your own fork, then a pull request from it.",
    steps: [
      { text: "Click Fork on the original project page first." },
      { text: "Point origin at your fork.", command: "git remote set-url origin https://github.com/YOUR-NAME/REPO.git" },
      { text: "Push to your own copy.", command: "git push -u origin BRANCH" }
    ]
  },
  {
    id: "markers-left",
    words: ["<<<<<<<", "conflict markers", "markers are still", "markers", "unmerged", "both modified"],
    title: "The conflict isn't marked as resolved yet",
    happening: "Two things keep a conflict 'open': marker lines still sitting inside the file, or the file being edited but never added. Git counts a conflict as unresolved until you run git add on that file.",
    steps: [
      { text: "List the files Git still considers unmerged.", command: "git status" },
      { text: "Search the file for <<<<<<<, ======= and >>>>>>> and delete those lines, keeping the correct code." },
      { text: "Mark each cleaned file as resolved.", command: "git add FILE" },
      { text: "Finish the merge.", command: "git commit" }
    ],
    warning: "Leaving even one marker line behind will break the build — search the whole file, not just the first block."
  },
  {
    id: "already-up-to-date",
    words: ["already up to date", "already up-to-date"],
    title: "You pulled from a place that has nothing new",
    happening: "'Already up to date' means the branch you merged from has no commits you're missing. Most often you pulled from your own fork (origin), which is behind, instead of the original project (upstream).",
    steps: [
      { text: "Check which repos your nicknames point at.", command: "git remote -v" },
      { text: "Fetch from the original project instead.", command: "git fetch upstream" },
      { text: "Merge that into your branch.", command: "git merge upstream/main" }
    ]
  },
  {
    id: "pr-not-updated",
    words: ["pr is not updated", "not updated", "everything up-to-date", "not showing my commit", "still shows old"],
    title: "Your commit went somewhere the pull request isn't watching",
    happening: "A pull request follows one specific branch on one specific fork. If you committed on a different branch, or pushed to a different remote, the PR won't change. 'Everything up-to-date' means Git had nothing new to send from this branch.",
    steps: [
      { text: "Check which branch you are actually on.", command: "git branch --show-current" },
      { text: "Check your commit exists here.", command: "git log --oneline -3" },
      { text: "Push that exact branch to your fork.", command: "git push origin BRANCH" },
      { text: "On the PR page, confirm the branch name next to 'wants to merge' matches." }
    ]
  },
  {
    id: "lost-work",
    words: ["undo everything", "lost", "deleted", "gone", "disappeared", "reflog", "scared", "panic", "ruined"],
    title: "Breathe — your commits are almost certainly still there",
    happening: "Git keeps a private diary of everywhere your branch pointer has been, called the reflog, for about 90 days. Reset, rebase and even deleted branches leave entries behind. You can point a new branch at any of them.",
    steps: [
      { text: "Open the diary. Each line shows a position and what happened.", command: "git reflog" },
      { text: "Find the line from before things went wrong, then create a branch there.", command: "git branch rescue HEAD@{2}" },
      { text: "Look at your recovered work.", command: "git switch rescue\ngit log --oneline -5" }
    ],
    warning: "Uncommitted edits that were never staged are the one thing Git can't recover. Check your editor's local history / undo before anything else."
  },
  {
    id: "index-lock",
    words: ["index.lock", "unable to create", "file exists"],
    title: "A leftover lock file is blocking Git",
    happening: "Git creates .git/index.lock while it writes, and deletes it afterwards. If a command crashed, or an editor or antivirus is holding it, the file stays behind and every new command refuses to start.",
    steps: [
      { text: "Close any other terminal, Git GUI or editor that might be running Git." },
      { text: "Delete the stale lock file (macOS / Linux).", command: "rm .git/index.lock" },
      { text: "On Windows, use this instead.", command: "del .git\\index.lock" },
      { text: "Check Git works again.", command: "git status" }
    ],
    warning: "Only delete this file when no Git command is running. Deleting it mid-operation can corrupt the index."
  },
  {
    id: "hook-failed",
    words: ["pre-commit", "husky", "hook", "lint", "eslint", "prettier"],
    title: "The project's automatic checks blocked your commit",
    happening: "Many projects run a script before every commit (formatting, linting, tests). The commit was refused because a check failed. The useful information is in the lines above the word 'hook'.",
    steps: [
      { text: "Run the project's checks yourself to see the full report.", command: "npm run lint" },
      { text: "Fix what it lists, then stage and commit again.", command: 'git add .\ngit commit -m "Your message"' }
    ],
    warning: "Don't reach for --no-verify to skip the checks. The same checks run in CI, so the pull request will fail anyway."
  },
  {
    id: "rejected-again",
    words: ["rejected", "fetch first", "non-fast-forward", "failed to push"],
    title: "The remote branch moved again — or you pulled a different branch",
    happening: "If a pull didn't fix the rejection, you probably pulled one branch and pushed another. The pull must target the exact branch you are pushing, on the exact remote you are pushing to.",
    steps: [
      { text: "Check the branch you are on.", command: "git branch --show-current" },
      { text: "Pull that same branch from the same remote.", command: "git pull origin BRANCH" },
      { text: "Push it again.", command: "git push origin BRANCH" }
    ],
    warning: "If you rebased or amended a commit that was already pushed, the rejection is expected — see the force-push answer below."
  },
  {
    id: "force-push",
    words: ["force push", "force-with-lease", "--force", "afraid to force", "force"],
    title: "You rewrote a commit that was already on the server",
    happening: "After amend, reset or rebase, your history no longer matches the remote, so a normal push is refused. On a branch that only you use — your own pull request branch — a careful force-push is the correct move.",
    steps: [
      { text: "Confirm this branch is yours alone (not main, not shared).", command: "git branch --show-current" },
      { text: "Push with the safety belt.", command: "git push --force-with-lease origin BRANCH" }
    ],
    warning: "--force-with-lease refuses if someone else pushed since your last fetch. Never force-push to main or to a branch other people are working on."
  }
];

/* Checklist. "must" steps block a PR; the others are strongly recommended.
   "why" is shown in the review report. "fix" links to a problem id. */
const checklist = [
  {
    title: "Get ready", subtitle: "fork → clone → connect", icon: "🍴", color: "#FFB020",
    items: [
      { text: "Fork the project on GitHub (Fork button, top right).", must: true, fix: "permission-denied",
        why: "Without your own copy you have nowhere to push — you can't write to someone else's repo." },
      { text: "Clone YOUR fork, not the original.", must: true, fix: "permission-denied",
        command: "git clone https://github.com/YOUR-NAME/REPO.git\ncd REPO",
        why: "Cloning the original leaves origin pointing at a repo you can't push to, which causes a 403 later." },
      { text: "Add the original repo as upstream.", fix: "sync-fork",
        command: "git remote add upstream https://github.com/ORIGINAL-OWNER/REPO.git",
        why: "Without upstream you can't pull the original's newest commits, so your branch drifts out of date." },
      { text: "Check the wiring: origin = your fork, upstream = original.", fix: "remote-exists",
        command: "git remote -v",
        why: "Ten seconds of checking prevents pushing your work to the wrong place." },
      { text: "Set your name and email (use an email listed on your GitHub account).", must: true,
        command: 'git config --global user.name "Your Name"\ngit config --global user.email "you@example.com"',
        why: "Commits with an unrecognised email don't link to your profile or count as contributions." }
    ]
  },
  {
    title: "Make the change", subtitle: "fresh branch, small edits", icon: "🌿", color: "#3DDC84",
    items: [
      { text: "Update main before you start.", must: true, fix: "out-of-date",
        command: "git switch main\ngit pull upstream main",
        why: "Branching from stale main is the number one cause of conflicts and stray commits in a PR." },
      { text: "Create a branch with a clear name.", must: true, fix: "wrong-branch",
        command: "git switch -c fix/empty-input",
        why: "Commits made on main can't become a clean pull request." },
      { text: "Read CONTRIBUTING.md and the whole issue thread.",
        why: "Projects close PRs that skip their setup, style or commit-message rules." },
      { text: "Keep it small: one issue, one pull request. Run the tests.", must: true,
        why: "A PR that breaks tests or mixes unrelated changes gets sent back for rework." },
      { text: "Commit with a clear message.", must: true,
        command: 'git add path/to/file\ngit commit -m "fix: validate empty input (#123)"',
        why: "Nothing can be pushed until it exists as a commit." }
    ]
  },
  {
    title: "Open the pull request", subtitle: "push, describe, double-check", icon: "📬", color: "#4C9AFF",
    items: [
      { text: "Push your branch to your fork.", must: true, fix: "push-rejected",
        command: "git push -u origin fix/empty-input",
        why: "GitHub can only see commits that have been pushed." },
      { text: "Click 'Compare & pull request'. Base = original/main.", must: true,
        why: "The wrong base fills your PR with other people's commits and an unreviewable diff." },
      { text: "Write what changed and why. Add 'Fixes #123' to link the issue.",
        why: "Reviewers can't approve what they don't understand, and 'Fixes #123' closes the issue automatically." },
      { text: "Scan the Files changed tab for stray files.", must: true, fix: "wrong-files",
        why: "node_modules, .env and editor junk are the most common beginner PR mistake." },
      { text: "Tick 'Allow edits by maintainers'.",
        why: "Maintainers can push small fixes to your branch instead of asking you for another round." }
    ]
  },
  {
    title: "After the review", subtitle: "respond, update, be kind", icon: "💬", color: "#A78BFA",
    items: [
      { text: "Reply to every comment, even just 'Done ✅'.", fix: "update-pr",
        why: "Silence looks like abandonment; a one-line reply keeps the review moving." },
      { text: "Push fixes to the same branch — the PR updates itself.", must: true, fix: "update-pr",
        command: 'git add .\ngit commit -m "Address review feedback"\ngit push',
        why: "Feedback isn't addressed until a new commit lands on the branch the PR watches." },
      { text: "Resolve conflicts if GitHub shows them.", must: true, fix: "pr-conflict",
        why: "GitHub cannot merge a conflicted PR, no matter how good the code is." },
      { text: "Click 'Re-request review' when you are ready.",
        why: "A push alone doesn't notify the reviewer that you're done." },
      { text: "Wait kindly. One polite ping after about a week is fine.",
        why: "Maintainers are volunteers; a single friendly nudge is the accepted norm." }
    ]
  }
];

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
    ["git reflog", "The diary of everywhere your branch has been. Your safety net."]
  ]}
];

/* Shown when the user marks every step of a fix as done. */
const prTemplate =
`## What this PR does
One sentence about the change.

## Why
Fixes #ISSUE-NUMBER

## How I tested
- ran the project's tests locally
- checked the behaviour by hand

## Notes for the reviewer
Anything you are unsure about.`;


/* ---------- 2. SMALL HELPERS -------------------------------------- */

function $(id) { return document.getElementById(id); }

// Make text safe to put inside HTML
function safe(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function getCategory(id) { return categories.find(c => c.id === id); }
function getProblem(id) { return problems.find(p => p.id === id); }

// --- Progress saved in this browser ---
let saved = { checklist: [], steps: {} };
try {
  const stored = localStorage.getItem("gitHelperProgress");
  if (stored) saved = JSON.parse(stored);
} catch (e) { /* storage blocked: start fresh */ }
if (!saved.checklist) saved.checklist = [];
if (!saved.steps) saved.steps = {};

function saveProgress() {
  try { localStorage.setItem("gitHelperProgress", JSON.stringify(saved)); } catch (e) {}
}

// --- Popup message ---
let toastTimer;
function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

// --- One black command box with a Copy button ---
function commandBox(command, label, compact) {
  const needsNames = /[A-Z]{3,}|<.*>/.test(command);
  return `
    <div class="command-block${compact ? " compact" : ""}">
      <div class="command-head">
        <span class="command-label">${label || "terminal"}</span>
        <button class="copy-button" type="button">⧉ Copy</button>
      </div>
      <code>${safe(command)}</code>
      ${needsNames ? '<div class="command-hint">Replace the CAPITAL words with your own names.</div>' : ""}
    </div>`;
}

// Give every Copy button its behaviour. Using onclick (not addEventListener)
// means calling this again after adding new HTML never doubles anything up.
function activateCopyButtons() {
  document.querySelectorAll(".copy-button, .mini-copy").forEach(button => {
    button.onclick = function () {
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

// Only one thing should lock the page scroll at a time
function updateScrollLock() {
  const locked = $("panel").classList.contains("open") || $("reportModal").classList.contains("open");
  document.body.classList.toggle("no-scroll", locked);
}


/* ---------- 3. PROBLEM CARDS, SEARCH, FILTERS ---------------------- */

let activeCategory = "all";
let searchText = "";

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

  document.querySelectorAll(".filter").forEach(button => {
    button.onclick = function () {
      activeCategory = button.dataset.category;
      showFilters();
      showCards();
    };
  });
}

function stepsDone(problemId) { return (saved.steps[problemId] || []).length; }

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

  document.querySelectorAll(".card").forEach(card => {
    card.onclick = () => openProblem(card.dataset.id);
  });

  $("resultCount").innerHTML = `Showing <b>${matching.length}</b> of ${problems.length} fixes`;
  $("emptyState").hidden = matching.length > 0;
  $("searchHint").textContent = searchText
    ? `${matching.length} fix${matching.length === 1 ? "" : "es"} match — see them below ↓`
    : "";
}

function useSearch(value) {
  searchText = value;
  $("heroSearch").value = value;
  $("librarySearch").value = value;
  showCards();
}


/* ---------- 4. SIDE PANEL: steps + "still stuck" helper ------------ */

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

      <div class="stuck-zone">
        <h3>🩺 Still stuck? Tell me what you see.</h3>
        <p>Paste the exact line Git printed, or describe it in your own words. I'll read it and explain what's happening and what to do next.</p>
        <textarea class="stuck-input" id="stuckInput"
          placeholder="e.g. it says upstream does not appear to be a git repository"></textarea>
        <div class="stuck-chips" id="stuckChips"></div>
        <div class="stuck-actions">
          <button class="button primary small" id="stuckAsk">Explain what's happening</button>
          <span class="stuck-key">or press Ctrl + Enter</span>
          <button class="reset-link" id="stuckClear" hidden>Clear conversation</button>
        </div>
        <div class="thread" id="stuckThread" aria-live="polite"></div>
      </div>
    </div>`;

  // Quick phrases: clicking one asks the question for you
  $("stuckChips").innerHTML = problem.chips
    .map(chip => `<button class="stuck-chip" type="button">${chip}</button>`).join("");
  document.querySelectorAll(".stuck-chip").forEach(chip => {
    chip.onclick = function () {
      $("stuckInput").value = chip.textContent;
      askForHelp();
    };
  });

  $("closePanel").onclick = closePanel;
  $("stuckAsk").onclick = askForHelp;
  $("stuckInput").onkeydown = function (event) {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) askForHelp();
  };
  $("stuckClear").onclick = function () {
    $("stuckThread").innerHTML = "";
    $("stuckClear").hidden = true;
    $("stuckInput").value = "";
    $("stuckInput").focus();
  };
  $("resetSteps").onclick = function () {
    saved.steps[id] = [];
    saveProgress();
    openProblem(id);
    showCards();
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

  $("panel").classList.add("open");
  $("backdrop").classList.add("show");
  updateScrollLock();
  $("panel").scrollTop = 0;
  $("closePanel").focus();
}

function updatePanelProgress() {
  const problem = getProblem(openProblemId);
  if (!problem || !$("panelFill")) return;
  const done = stepsDone(openProblemId);
  const percent = (done / problem.steps.length) * 100;
  $("panelFill").style.width = percent + "%";
  $("panelFill").classList.toggle("full", percent === 100);
  $("panelCount").textContent = done + "/" + problem.steps.length + " steps";
}

function closePanel() {
  $("panel").classList.remove("open");
  $("backdrop").classList.remove("show");
  openProblemId = null;
  updateScrollLock();
}

/* --- Reading what the user typed --- */

// Tidy the text so matching is forgiving
function tidy(text) {
  return text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
}

// Find the answer whose words appear in the user's text.
// A whole phrase counts more than a single word, so specific answers win.
function findAnswer(text) {
  const clean = tidy(text);
  let best = null;
  let bestScore = 0;
  let bestWords = [];

  stuckAnswers.forEach(answer => {
    let score = 0;
    const found = [];
    answer.words.forEach(word => {
      if (clean.includes(word)) {
        score += word.includes(" ") ? 3 : 1;
        found.push(word);
      }
    });
    if (score > bestScore) { best = answer; bestScore = score; bestWords = found; }
  });

  return best ? { answer: best, matched: bestWords } : null;
}

// When nothing matches, we still help: gather facts and point somewhere useful.
function fallbackAnswer(problem) {
  const related = problems.filter(p => p.category === problem.category && p.id !== problem.id).slice(0, 3);
  return {
    title: "I don't recognise that wording yet — let's find out together",
    happening: "I couldn't match your description to a known situation, so let's collect the three facts that explain almost every Git problem: where you are, what you've done, and which servers you're talking to. Paste the output back here and I'll read it.",
    fallback: true,
    steps: [
      { text: "Which branch, which files, is a merge paused?", command: "git status" },
      { text: "What are your most recent commits?", command: "git log --oneline -5" },
      { text: "Which repositories do origin and upstream point at?", command: "git remote -v" }
    ],
    warning: "Copy the exact error line rather than paraphrasing it — the wording is what identifies the problem. And remember: commits are recoverable with git reflog.",
    related: related
  };
}

function askForHelp() {
  const input = $("stuckInput");
  const text = input.value.trim();
  if (!text) {
    showToast("Type or paste what you're seeing first.");
    input.focus();
    return;
  }
  const problem = getProblem(openProblemId);
  const result = findAnswer(text);
  const answer = result ? result.answer : fallbackAnswer(problem);
  const matched = result ? result.matched : [];

  appendAnswer(text, answer, matched, problem);
  input.value = "";
  $("stuckClear").hidden = false;
}

function appendAnswer(userText, answer, matched, problem) {
  const stepsHTML = answer.steps.map((step, i) => `
    <li>
      <span class="num">${i + 1}</span>
      <div>
        <p>${step.text}</p>
        ${step.command ? commandBox(step.command, "terminal", true) : ""}
      </div>
    </li>`).join("");

  const relatedHTML = answer.related && answer.related.length
    ? `<div class="related-row">${answer.related.map(p =>
        `<button class="related-button" type="button" data-open="${p.id}">📂 ${p.title}</button>`).join("")}</div>`
    : "";

  const item = document.createElement("div");
  item.className = "thread-item";
  item.innerHTML = `
    <div class="you-said">
      <span class="you-tag">You said</span>
      <p>${safe(userText)}</p>
    </div>
    <div class="answer${answer.fallback ? " fallback" : ""}">
      <div class="answer-head">
        <span class="answer-icon">${answer.fallback ? "🧭" : "🩺"}</span>
        <div>
          <h4>${answer.title}</h4>
          <p class="answer-context">while working on: ${problem.title}</p>
        </div>
      </div>
      ${matched.length ? `<p class="clues">Clues I used from your words: ${matched.map(w => `<code>${safe(w)}</code>`).join("")}</p>` : ""}
      <p class="happening">${answer.happening}</p>
      <ol class="answer-steps">${stepsHTML}</ol>
      ${answer.warning ? `<div class="warning"><span>⚠️</span><span>${answer.warning}</span></div>` : ""}
      ${relatedHTML}
      <div class="feedback">
        <span class="feedback-label">Did that sort it?</span>
        <button class="button green small" type="button" data-yes>✅ That fixed it</button>
        <button class="button ghost small" type="button" data-no>🔁 Still stuck</button>
      </div>
    </div>`;

  $("stuckThread").appendChild(item);
  activateCopyButtons();

  item.querySelectorAll("[data-open]").forEach(button => {
    button.onclick = () => openProblem(button.dataset.open);
  });

  const feedback = item.querySelector(".feedback");

  feedback.querySelector("[data-yes]").onclick = function () {
    const problemNow = getProblem(openProblemId);
    const allDone = stepsDone(problemNow.id) === problemNow.steps.length;
    feedback.innerHTML = `
      <div class="feedback-success">
        <span>🎉 Great — that's another Git mystery solved.</span>
        ${allDone ? "" : '<button class="button green small" type="button" data-mark>Mark all steps done</button>'}
      </div>`;
    const mark = feedback.querySelector("[data-mark]");
    if (mark) {
      mark.onclick = function () {
        saved.steps[problemNow.id] = problemNow.steps.map((s, i) => i);
        saveProgress();
        openProblem(problemNow.id);
        showCards();
        showToast("Marked as solved ✓");
      };
    }
    showToast("Nice work. Keep going 🌱");
  };

  feedback.querySelector("[data-no]").onclick = function () {
    feedback.innerHTML = '<span class="feedback-label">Okay — let\'s dig one level deeper below.</span>';
    const problemNow = getProblem(openProblemId);
    appendAnswer("Still stuck after trying that.", fallbackAnswer(problemNow), [], problemNow);
  };

  item.scrollIntoView({ block: "nearest" });
}


/* ---------- 5. CHECKLIST + SUBMIT FOR REVIEW ----------------------- */

let reviewActive = false;   // have they submitted at least once?
let reportOpen = false;
let focusBeforeReport = null;

function showChecklist() {
  $("phases").innerHTML = checklist.map((phase, phaseIndex) => {
    const items = phase.items.map((item, itemIndex) => {
      const id = phaseIndex + "-" + itemIndex;
      const isDone = saved.checklist.includes(id);
      return `
        <div class="check-item${isDone ? " done" : ""}" id="check-${id}">
          <label class="check-label">
            <input type="checkbox" data-id="${id}" ${isDone ? "checked" : ""}>
            <span class="box">✓</span>
            <span class="check-text">${item.text}${item.must ? '<span class="must-tag">must do</span>' : ""}</span>
          </label>
          ${item.command ? commandBox(item.command, "terminal", true) : ""}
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
      box.closest(".check-item").classList.remove("missing");
      updateChecklistProgress();
      if (reviewActive) refreshReviewBar();
      if (reportOpen) renderReport();   // the report stays live while you tick
    };
  });

  activateCopyButtons();
  updateChecklistProgress();
}

// Work out exactly which steps are still unticked
function findMissingSteps() {
  const missing = [];
  checklist.forEach((phase, phaseIndex) => {
    phase.items.forEach((item, itemIndex) => {
      const id = phaseIndex + "-" + itemIndex;
      if (!saved.checklist.includes(id)) {
        missing.push({ id, phaseIndex, item, phase });
      }
    });
  });
  return missing;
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

  let message = "Fork it. You've got this. 🌱";
  if (percent >= 25) message = "Nice — your branch is alive. 🌿";
  if (percent >= 50) message = "Halfway. Your change is real now. ⚡";
  if (percent >= 75) message = "Your PR is out in the world. 📬";
  if (percent === 100) message = "All checked. Submit it for a final review 🎉";
  $("progressMessage").textContent = message;

  checklist.forEach((phase, phaseIndex) => {
    const doneHere = phase.items.filter((item, itemIndex) =>
      saved.checklist.includes(phaseIndex + "-" + itemIndex)).length;
    $("phaseCount" + phaseIndex).textContent = doneHere + "/" + phase.items.length;
  });
}

// Highlight the unfinished steps on the page itself
function markMissingOnPage(missing) {
  document.querySelectorAll(".check-item").forEach(el => el.classList.remove("missing"));
  missing.forEach(entry => {
    const el = $("check-" + entry.id);
    if (el) el.classList.add("missing");
  });
}

function refreshReviewBar() {
  const missing = findMissingSteps();
  const mustCount = missing.filter(m => m.item.must).length;
  const bar = $("reviewBar");
  bar.hidden = false;
  bar.classList.toggle("pass", missing.length === 0);
  $("reviewBarText").innerHTML = missing.length === 0
    ? "✅ <strong>Review passed.</strong> Every step is checked — you're ready to open the pull request."
    : `🔎 <strong>${missing.length} step${missing.length === 1 ? "" : "s"} still missing</strong> — ${mustCount} must-do, ${missing.length - mustCount} recommended. They're highlighted below.`;
  markMissingOnPage(missing);
}

function submitChecklist() {
  reviewActive = true;
  refreshReviewBar();
  openReport();
}

function openReport() {
  focusBeforeReport = document.activeElement;
  reportOpen = true;
  renderReport();
  $("reportModal").classList.add("open");
  $("reportBackdrop").classList.add("show");
  updateScrollLock();
  const firstButton = $("reportModal").querySelector(".close-button");
  if (firstButton) firstButton.focus();
}

function closeReport() {
  reportOpen = false;
  $("reportModal").classList.remove("open");
  $("reportBackdrop").classList.remove("show");
  updateScrollLock();
  if (focusBeforeReport && document.contains(focusBeforeReport)) focusBeforeReport.focus();
}

function renderReport() {
  const total = checklist.reduce((sum, phase) => sum + phase.items.length, 0);
  const missing = findMissingSteps();
  const done = total - missing.length;
  const percent = Math.round((done / total) * 100);
  const mustMissing = missing.filter(m => m.item.must);
  const passed = missing.length === 0;

  let verdictTitle, verdictText;
  if (passed) {
    verdictTitle = "Ready to open your pull request 🎉";
    verdictText = "Every step is checked, including all the must-do ones. Here's a description template to start your PR with.";
  } else if (mustMissing.length > 0) {
    verdictTitle = `${mustMissing.length} must-do step${mustMissing.length === 1 ? "" : "s"} still missing`;
    verdictText = "These are the ones that will actually block or break your pull request. Do them first, then submit again.";
  } else {
    verdictTitle = "All must-do steps are done — nice";
    verdictText = "Only the recommended habits are left. They're not blockers, but they make reviewers much happier.";
  }

  // Group the missing steps under their phase headings
  let listHTML = "";
  checklist.forEach((phase, phaseIndex) => {
    const here = missing.filter(m => m.phaseIndex === phaseIndex);
    if (here.length === 0) return;
    listHTML += `
      <div class="report-group">
        <h4>${phase.icon} ${phase.title} <span>${here.length} left</span></h4>
        ${here.map(entry => `
          <div class="missing-item${entry.item.must ? "" : " recommended"}">
            <div class="missing-top">
              <span class="badge${entry.item.must ? "" : " rec"}">${entry.item.must ? "must do" : "recommended"}</span>
              <div>
                <h5>${entry.item.text}</h5>
                <p class="missing-why">${entry.item.why}</p>
              </div>
            </div>
            ${entry.item.command ? commandBox(entry.item.command, "do this now", true) : ""}
            <div class="missing-actions">
              <button class="button ghost small" type="button" data-goto="${entry.id}">↧ Show me this step</button>
              ${entry.item.fix ? `<button class="button ghost small" type="button" data-fix="${entry.item.fix}">📂 Open the matching fix</button>` : ""}
            </div>
          </div>`).join("")}
      </div>`;
  });

  const successHTML = `
    <div class="info-box done">
      <h4>✅ What you've proved</h4>
      Your fork is wired correctly, your work sits on its own branch, it's pushed, and the diff contains only what you intended. That's a reviewable pull request.
    </div>
    ${commandBox(prTemplate, "pull request description")}
    <p class="report-note">Paste that into the PR description box on GitHub and fill in the blanks.</p>
    <div class="missing-actions">
      <button class="button ghost small" type="button" data-fix="update-pr">📂 What happens after the review</button>
    </div>`;

  $("reportModal").innerHTML = `
    <div class="modal-head">
      <div class="modal-head-top">
        <div>
          <h2 id="reportTitle">Checklist review</h2>
          <p class="sub">${done} of ${total} steps checked</p>
        </div>
        <button class="close-button" id="closeReport" aria-label="Close report">✕</button>
      </div>
    </div>
    <div class="modal-body">
      <div class="verdict${passed ? " pass" : ""}">
        <span class="verdict-score">${percent}%</span>
        <div>
          <h3>${verdictTitle}</h3>
          <p>${verdictText}</p>
        </div>
      </div>
      ${passed ? successHTML : listHTML}
    </div>
    <div class="modal-foot">
      ${passed
        ? '<button class="button green" id="reportDone">Close and open my PR</button>'
        : `<button class="button primary" id="reportJump">↧ Take me to the first missing step</button>
           <button class="button ghost" id="reportCopy">⧉ Copy my to-do list</button>`}
      <button class="button ghost" id="reportClose">Close</button>
    </div>`;

  activateCopyButtons();

  $("closeReport").onclick = closeReport;
  $("reportClose").onclick = closeReport;
  if ($("reportDone")) $("reportDone").onclick = closeReport;

  if ($("reportJump")) {
    $("reportJump").onclick = () => goToStep(missing[0].id);
  }
  if ($("reportCopy")) {
    $("reportCopy").onclick = function () {
      const lines = ["My Git checklist — steps still to do:", ""];
      checklist.forEach((phase, phaseIndex) => {
        const here = missing.filter(m => m.phaseIndex === phaseIndex);
        if (!here.length) return;
        lines.push(phase.title.toUpperCase());
        here.forEach(entry => lines.push(`[ ] ${entry.item.text}${entry.item.must ? "  (must do)" : ""}`));
        lines.push("");
      });
      copyToClipboard(lines.join("\n")).then(ok =>
        showToast(ok ? "To-do list copied ✓" : "Copy failed — please select the text manually."));
    };
  }

  $("reportModal").querySelectorAll("[data-goto]").forEach(button => {
    button.onclick = () => goToStep(button.dataset.goto);
  });
  $("reportModal").querySelectorAll("[data-fix]").forEach(button => {
    button.onclick = function () {
      const id = button.dataset.fix;
      closeReport();
      openProblem(id);
    };
  });
}

function goToStep(id) {
  closeReport();
  const el = $("check-" + id);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.classList.add("flash");
  setTimeout(() => el.classList.remove("flash"), 1800);
  const input = el.querySelector("input");
  if (input) input.focus({ preventScroll: true });
}


/* ---------- 6. CHEAT SHEET ----------------------------------------- */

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


/* ---------- 7. MENU, KEYS, START-UP -------------------------------- */

$("menuButton").onclick = () => $("navLinks").classList.toggle("open");
document.querySelectorAll(".nav-link").forEach(link => {
  link.onclick = () => $("navLinks").classList.remove("open");
});

$("backdrop").onclick = closePanel;
$("reportBackdrop").onclick = closeReport;

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    if (reportOpen) { closeReport(); return; }
    closePanel();
    $("navLinks").classList.remove("open");
  }
  if (event.key === "/" && document.activeElement.tagName !== "INPUT" && document.activeElement.tagName !== "TEXTAREA") {
    event.preventDefault();
    $("heroSearch").focus();
  }
});

$("heroSearch").oninput = event => useSearch(event.target.value);
$("librarySearch").oninput = event => useSearch(event.target.value);
$("clearSearchButton").onclick = function () {
  activeCategory = "all";
  useSearch("");
  showFilters();
};

$("submitChecklist").onclick = submitChecklist;
$("viewReport").onclick = openReport;
$("clearMarks").onclick = function () {
  reviewActive = false;
  $("reviewBar").hidden = true;
  document.querySelectorAll(".check-item").forEach(el => el.classList.remove("missing"));
};
$("resetChecklist").onclick = function () {
  saved.checklist = [];
  saveProgress();
  reviewActive = false;
  $("reviewBar").hidden = true;
  if (reportOpen) closeReport();
  showChecklist();
  showToast("Checklist reset. Fresh start!");
};

// Highlight the nav link for the section on screen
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

$("statProblems").textContent = problems.length;
$("statAnswers").textContent = stuckAnswers.length;
let commandCount = 0;
problems.forEach(p => p.steps.forEach(s => { if (s.command) commandCount += s.command.split("\n").length; }));
$("statCommands").textContent = commandCount;

document.querySelectorAll(".section").forEach(section => sectionWatcher.observe(section));