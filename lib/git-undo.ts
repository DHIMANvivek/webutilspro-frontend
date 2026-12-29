// Fixes for common Git accidents. Every recipe is run against a real repository in the tests.

export type Slot = 'branch' | 'new' | 'commit' | 'file' | 'count' | 'message';

export const SLOTS: Record<Slot, { label: string; value: string }> = {
    branch: { label: 'Branch', value: 'main' },
    new: { label: 'New or other branch', value: 'my-work' },
    commit: { label: 'Commit ID', value: 'a1b2c3d' },
    file: { label: 'File', value: 'src/app.js' },
    count: { label: 'How many commits', value: '3' },
    message: { label: 'Commit message', value: 'Fix the login form' },
};

export interface Recipe {
    id: string;
    group: 'Commits' | 'Branches' | 'Files' | 'Merging and pulling';
    /** What went wrong, in the reader's words. */
    problem: string;
    /** Extra words people search with. */
    words: string;
    /** {slots} are replaced with the reader's own names. */
    steps: [command: string, why: string][];
    risk: 'safe' | 'rewrites' | 'deletes';
    note: string;
    /** What to do instead once the work has been pushed. */
    pushed?: { steps: [string, string][]; note: string; risk: Recipe['risk'] };
}

export const RECIPES: Recipe[] = [
    {
        id: 'wrong-branch-new', group: 'Commits', problem: 'I committed to {branch}, but it should be on a new branch', words: 'wrong branch master move commit',
        steps: [
            ['git branch {new}', 'Makes a new branch that already contains your commit.'],
            ['git reset --keep HEAD~1', 'Takes the commit off {branch}. For more than one commit, change the number.'],
            ['git switch {new}', 'Moves you to the new branch, where your work is.'],
        ],
        risk: 'safe', note: 'Your commit stays on {new}. --keep stops instead of overwriting files you have changed but not committed.',
        pushed: {
            steps: [
                ['git branch {new}', 'Keeps your commit on a new branch.'],
                ['git revert --no-edit HEAD', "Adds a commit to {branch} that undoes it, so nobody else's copy breaks."],
                ['git push', 'Publishes the undo.'],
            ],
            risk: 'safe', note: 'When you later merge {new} into {branch}, Git thinks that work is already there. Revert the revert first.',
        },
    },
    {
        id: 'wrong-branch-existing', group: 'Commits', problem: 'I committed to {branch}, but it belongs on {new}, which exists', words: 'wrong branch cherry-pick move commit',
        steps: [
            ['git switch {new}', 'Goes to the right branch.'],
            ['git cherry-pick {branch}', 'Copies the newest commit of {branch} here.'],
            ['git switch {branch}', 'Goes back to the wrong branch.'],
            ['git reset --keep HEAD~1', 'Removes the commit there.'],
        ],
        risk: 'safe', note: 'The copy gets a new commit ID. If cherry-pick reports a conflict, fix the files, then run git cherry-pick --continue.',
    },
    {
        id: 'undo-keep', group: 'Commits', problem: 'I want to undo my last commit but keep the changes', words: 'uncommit soft reset undo last commit',
        steps: [['git reset --soft HEAD~1', 'Removes the commit. Your changes go back to being staged, ready to commit again.']],
        risk: 'safe', note: 'No file changes at all. Only the commit disappears.',
        pushed: {
            steps: [['git revert --no-edit HEAD', 'Adds a new commit that undoes the last one.'], ['git push', 'Publishes it.']],
            risk: 'safe', note: 'Others may already have the commit, so undo it with a new one instead of removing it.',
        },
    },
    {
        id: 'undo-drop', group: 'Commits', problem: 'I want to delete my last commit and everything in it', words: 'hard reset throw away discard remove commit',
        steps: [['git reset --hard HEAD~1', 'Removes the commit and puts your files back to how they were before it.']],
        risk: 'deletes', note: 'Changes you never committed are gone for good. The commit itself can still be rescued with git reflog for about 30 days.',
        pushed: {
            steps: [['git revert --no-edit HEAD', 'Adds a new commit that undoes the last one.'], ['git push', 'Publishes it.']],
            risk: 'safe', note: 'The old commit stays visible in the history. If it contains a password, treat that password as leaked.',
        },
    },
    {
        id: 'message', group: 'Commits', problem: 'My last commit message is wrong', words: 'amend reword typo change commit message',
        steps: [['git commit --amend -m "{message}"', 'Replaces the message of the newest commit.']],
        risk: 'safe', note: 'Files you have staged are added to the commit too, so check git status first.',
        pushed: {
            steps: [['git commit --amend -m "{message}"', 'Replaces the message.'], ['git push --force-with-lease', 'Replaces the commit on the server, but only if nobody pushed in between.']],
            risk: 'rewrites', note: 'Anyone who already pulled the old commit has to fix their copy. On a shared branch, leave the typo.',
        },
    },
    {
        id: 'forgot-file', group: 'Commits', problem: 'I forgot to add a file to my last commit', words: 'missing file amend no-edit',
        steps: [['git add {file}', 'Stages the forgotten file.'], ['git commit --amend --no-edit', 'Puts it into the last commit and keeps the message.']],
        risk: 'safe', note: 'The commit gets a new ID.',
        pushed: {
            steps: [['git add {file}', 'Stages the forgotten file.'], ['git commit -m "Add {file}"', 'Makes a small follow-up commit.'], ['git push', 'Publishes it.']],
            risk: 'safe', note: 'A second commit is better than changing one that others may have.',
        },
    },
    {
        id: 'older-message', group: 'Commits', problem: 'I want to change the message of an older commit', words: 'rebase interactive reword older commit message',
        steps: [
            ['git rebase -i {commit}~1', 'Opens a list of commits, starting with the one you want.'],
            ['# change "pick" to "reword" on its line, then save and close', 'Git then opens an editor for the new message.'],
        ],
        risk: 'rewrites', note: "That commit and all newer ones get new IDs. Don't do this to commits that others already have.",
    },
    {
        id: 'squash', group: 'Commits', problem: 'I want to turn my last {count} commits into one', words: 'squash combine merge commits into one',
        steps: [['git reset --soft HEAD~{count}', 'Removes the last {count} commits and keeps all their changes staged.'], ['git commit -m "{message}"', 'Commits everything as one.']],
        risk: 'rewrites', note: 'If the old commits were already pushed, finish with git push --force-with-lease, and only on a branch that is yours alone.',
    },
    {
        id: 'secret', group: 'Commits', problem: 'I committed a password or an API key', words: 'secret leaked env credentials remove sensitive data filter-repo',
        steps: [
            ['git rm --cached {file}', 'Takes the file out of Git and leaves it on your disk.'],
            ['echo "{file}" >> .gitignore', 'Stops it from being added again.'],
            ['git add .gitignore', 'Stages the new rule.'],
            ['git commit --amend --no-edit', 'Rewrites the last commit without the file.'],
        ],
        risk: 'safe', note: 'This is enough only if the commit never left your computer.',
        pushed: {
            steps: [
                ['# 1. Replace the password or key now, wherever it is used', 'Bots scan public repositories all the time. Removing the commit does not make the key safe again.'],
                ['git filter-repo --invert-paths --path {file}', 'Removes the file from every commit. Install git-filter-repo first, and run it in a fresh clone.'],
                ['git push --force --all', 'Replaces the history on the server.'],
            ],
            risk: 'rewrites', note: 'Everyone else has to clone again. filter-repo also removes the "origin" address, so add it back before you push.',
        },
    },
    {
        id: 'lost-commit', group: 'Commits', problem: 'I ran git reset --hard and lost my commits', words: 'reflog recover lost commits rescue undo reset hard',
        steps: [
            ['git reflog', 'Lists every place your branch has pointed to. The line below your reset is usually the one you want.'],
            ['git branch rescue HEAD@{1}', 'Puts a branch on the state from one step ago. Use the number you saw in the list.'],
        ],
        risk: 'safe', note: 'This works for anything that was committed. Git keeps unreachable commits for at least 30 days.',
    },
    {
        id: 'deleted-branch', group: 'Branches', problem: 'I deleted a branch and want it back', words: 'restore deleted branch recover reflog',
        steps: [
            ['git reflog', 'Find the last commit you made on that branch and copy its ID.'],
            ['git branch {new} {commit}', 'Creates the branch again at that commit.'],
        ],
        risk: 'safe', note: 'When you delete a branch, Git prints its last commit ID: "Deleted branch my-work (was a1b2c3d)". If that is still on your screen, skip the first step.',
    },
    {
        id: 'rename-branch', group: 'Branches', problem: 'I gave my branch the wrong name', words: 'rename branch',
        steps: [['git branch -m {new}', 'Renames the branch you are on.']],
        risk: 'safe', note: 'Only your own copy changes.',
        pushed: {
            steps: [
                ['git branch -m {new}', 'Renames the branch you are on.'],
                ['git push -u origin {new}', 'Publishes it under the new name.'],
                ['git push origin --delete {branch}', 'Removes the old name from the server.'],
            ],
            risk: 'safe', note: 'An open pull request does not follow the new name. Rename the branch on GitHub itself if you have one open.',
        },
    },
    {
        id: 'detached', group: 'Branches', problem: 'Git says "detached HEAD" and I made commits', words: 'detached head state save commits',
        steps: [['git switch -c {new}', "Puts a branch on the commit you are at, so your work has a name and can't get lost."]],
        risk: 'safe', note: 'You get into this state by checking out a commit or a tag instead of a branch. If you made no commits, just run git switch {branch}.',
    },
    {
        id: 'discard-file', group: 'Files', problem: 'I want to throw away my changes to a file', words: 'discard changes restore checkout file revert file',
        steps: [['git restore {file}', 'Puts the file back to how it was when you last staged or committed it.']],
        risk: 'deletes', note: "Git has no copy of changes you never committed. Your editor's own history (Local History in VS Code) is the only way back.",
    },
    {
        id: 'unstage', group: 'Files', problem: 'I ran git add on the wrong file', words: 'unstage remove from staging area git add undo',
        steps: [['git restore --staged {file}', 'Takes the file out of the next commit. Your changes stay in it.']],
        risk: 'safe', note: 'To unstage everything, use a dot instead of the file name.',
    },
    {
        id: 'old-version', group: 'Files', problem: 'I want one file back the way it was in an older commit', words: 'restore file from commit old version checkout',
        steps: [['git log --oneline -- {file}', 'Lists the commits that changed this file.'], ['git restore --source={commit} {file}', 'Brings back that version. Nothing is committed yet.']],
        risk: 'deletes', note: "It overwrites changes to that file that you haven't committed.",
    },
    {
        id: 'deleted-file', group: 'Files', problem: 'I deleted a file and committed that', words: 'restore deleted file recover',
        steps: [
            ['git log --diff-filter=D --oneline -- {file}', 'Shows the commit that deleted it.'],
            ['git restore --source={commit}~1 {file}', 'Brings the file back from just before that commit. Mind the ~1.'],
        ],
        risk: 'safe', note: "If the deletion isn't committed yet, git restore {file} is enough.",
    },
    {
        id: 'ignored', group: 'Files', problem: 'A file is in .gitignore, but Git still tracks it', words: 'gitignore not working stop tracking untrack',
        steps: [['git rm --cached {file}', 'Stops tracking the file and leaves it on your disk. Add -r for a folder.'], ['git commit -m "Stop tracking {file}"', 'Records that.']],
        risk: 'safe', note: ".gitignore only affects files Git doesn't know yet. When others pull this commit, the file is deleted from their copy.",
    },
    {
        id: 'clean', group: 'Files', problem: "I want to remove files Git doesn't know", words: 'clean untracked files delete',
        steps: [['git clean -nd', 'Only lists what would be deleted.'], ['git clean -fd', 'Deletes those files and folders.']],
        risk: 'deletes', note: 'There is no way back, so read the first list. Ignored files such as .env are left alone unless you add -x.',
    },
    {
        id: 'stash', group: 'Files', problem: 'I dropped a stash by accident', words: 'recover dropped stash pop clear',
        steps: [
            ['git fsck --no-reflogs --unreachable | grep commit', 'Lists commits nothing points to. A dropped stash is one of them.'],
            ['git show {commit}', 'Look at them one by one until you find "WIP on".'],
            ['git stash apply {commit}', 'Brings the changes back.'],
        ],
        risk: 'safe', note: 'Do it soon. Git cleans up unreachable commits after about two weeks.',
    },
    {
        id: 'abort', group: 'Merging and pulling', problem: "I'm stuck in a merge or rebase full of conflicts", words: 'abort merge conflict cancel rebase',
        steps: [['git merge --abort', 'Goes back to before the merge.'], ['git rebase --abort', 'Use this one if you were rebasing. git status tells you which it is.']],
        risk: 'safe', note: 'Only the conflict fixes you made since then are lost.',
    },
    {
        id: 'undo-merge', group: 'Merging and pulling', problem: 'I merged a branch and want to undo it', words: 'revert merge commit undo merge',
        steps: [['git reset --merge ORIG_HEAD', 'Goes back to where you were before the merge.']],
        risk: 'safe', note: 'ORIG_HEAD is the state before your last merge, rebase or reset. If you did one of those since, look it up in git reflog.',
        pushed: {
            steps: [['git revert -m 1 {commit}', 'Undoes the merge commit and keeps the branch you merged into.'], ['git push', 'Publishes it.']],
            risk: 'safe', note: 'To merge that branch again later, revert this revert first. Otherwise Git leaves the old commits out.',
        },
    },
    {
        id: 'match-remote', group: 'Merging and pulling', problem: 'I want my branch to be exactly like the one on the server', words: 'reset to origin overwrite local with remote',
        steps: [['git fetch origin', 'Gets the newest state from the server.'], ['git reset --hard origin/{branch}', 'Makes your branch and your files identical to it.']],
        risk: 'deletes', note: 'Your own commits and changes on this branch disappear. Run git branch backup first if you might want them.',
    },
    {
        id: 'rejected', group: 'Merging and pulling', problem: 'Git rejected my push ("fetch first" or "non-fast-forward")', words: 'push rejected non-fast-forward diverged pull rebase',
        steps: [['git pull --rebase', 'Gets the new commits from the server and puts yours on top.'], ['git push', 'Now it goes through.']],
        risk: 'safe', note: "Someone else pushed before you. Don't use --force here, it would delete their work.",
    },
];

export const fill = (text: string, values: Record<Slot, string>) =>
    text.replace(/\{(branch|new|commit|file|count|message)\}/g, (_, slot: Slot) => values[slot].trim() || SLOTS[slot].value);

/** The names a recipe asks for. */
export function slotsOf(steps: Recipe['steps'], problem: string): Slot[] {
    const text = [problem, ...steps.flat()].join(' ');
    return (Object.keys(SLOTS) as Slot[]).filter((slot) => text.includes(`{${slot}}`));
}
