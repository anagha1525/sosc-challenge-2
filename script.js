// script.js

const problems = [
    {
        id: 1,
        title: "I committed to the wrong branch!",
        description: "Don't panic! We can easily move your commit to the correct branch without losing your work.",
        steps: [
            "Make sure you are currently on the wrong branch where you made the commit.",
            "Create a new branch with your current changes.",
            "Switch back to the correct branch (e.g., main).",
            "Merge your new branch into the correct branch."
        ],
        commands: [
            "git branch my-temp-branch",
            "git checkout main",
            "git reset --hard HEAD~1",
            "git checkout my-temp-branch",
            "git checkout -b correct-branch-name",
            "git checkout main",
            "git merge correct-branch-name"
        ]
    },
    {
        id: 2,
        title: "My fork is behind the original repository",
        description: "The original project got updated, and your fork is missing those new changes. Let's sync them up.",
        steps: [
            "Add the original repository as a 'remote' (we'll call it 'upstream').",
            "Fetch the latest changes from the original repository.",
            "Merge those changes into your local main branch.",
            "Push the updated main branch to your GitHub fork."
        ],
        commands: [
            "git remote add upstream https://github.com/ORIGINAL_OWNER/ORIGINAL_REPO.git",
            "git fetch upstream",
            "git checkout main",
            "git merge upstream/main",
            "git push origin main"
        ]
    },
    {
        id: 3,
        title: "I have a Merge Conflict in my Pull Request",
        description: "GitHub says your branch conflicts with the main branch. We will fix this locally.",
        steps: [
            "Pull the latest changes from the main branch into your current branch.",
            "Open your code editor to see the conflict markers (<<<<<<<).",
            "Edit the file to keep the correct code and remove the markers.",
            "Add the resolved file and commit the fix.",
            "Push the changes to update your Pull Request."
        ],
        commands: [
            "git pull origin main",
            "# (Fix the files in your code editor)",
            "git add .",
            "git commit -m 'Resolve merge conflicts'",
            "git push origin your-branch-name"
        ]
    }
];

// Function to render the list of problems on the left sidebar
function renderProblemList() {
    const container = document.getElementById('problems-container');
    
    problems.forEach(problem => {
        const button = document.createElement('button');
        button.className = 'problem-btn';
        button.textContent = problem.title;
        
        // When clicked, show the solution
        button.onclick = () => showSolution(problem.id);
        
        container.appendChild(button);
    });
}

// Function to display the solution when a problem is clicked
function showSolution(id) {
    const problem = problems.find(p => p.id === id);
    if (!problem) return;

    // Hide welcome message, show solution
    document.getElementById('welcome-message').style.display = 'none';
    const content = document.getElementById('solution-content');
    content.style.display = 'block';

    // Build the HTML for the solution
    let stepsHtml = '<h3>📝 Steps to fix:</h3><ul class="checklist">';
    problem.steps.forEach(step => {
        stepsHtml += `<li><input type="checkbox" id="step-${step}"> <label for="step-${step}">${step}</label></li>`;
    });
    stepsHtml += '</ul>';

    let commandsHtml = '<h3>💻 Commands to run:</h3><div class="commands-list">';
    problem.commands.forEach(cmd => {
        // If it's a comment/instruction, don't make it copyable
        if (cmd.startsWith('#')) {
            commandsHtml += `<div class="command-item note">${cmd}</div>`;
        } else {
            commandsHtml += `
                <div class="command-item">
                    <code>${cmd}</code>
                    <button class="copy-btn" onclick="copyCommand(this, '${cmd}')">Copy</button>
                </div>`;
        }
    });
    commandsHtml += '</div>';

    // Inject into the page
    content.innerHTML = `
        <h2>${problem.title}</h2>
        <p class="description">${problem.description}</p>
        ${stepsHtml}
        ${commandsHtml}
    `;
}

// Function to copy text to clipboard
function copyCommand(button, text) {
    // Use the modern Clipboard API
    navigator.clipboard.writeText(text).then(() => {
        // Change button text to show success
        const originalText = button.textContent;
        button.textContent = 'Copied!';
        button.style.background = 'var(--success-color)';
        
        // Revert button text after 2 seconds
        setTimeout(() => {
            button.textContent = originalText;
            button.style.background = 'var(--primary-color)';
        }, 2000);
    }).catch(err => {
        console.error('Failed to copy text: ', err);
    });
}

// Start the app when the page loads
document.addEventListener('DOMContentLoaded', renderProblemList);