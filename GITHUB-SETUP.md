# Sharing via GitHub: Setup Guide

This guide shows how to make `code-review-setup` available to your organization via GitHub.

---

## Option 1: Public GitHub Repository (Recommended)

Allows anyone to use it. Great for open-source adoption or sharing with teams.

### Step 1: Create GitHub Repository

```bash
cd /home/ai/Documents/ai_architecture/code-review-setup

# Initialize git (if not already)
git init

# Add all files
git add -A

# Create initial commit
git commit -m "Initial commit: code-review-setup auto-configuration package"
```

### Step 2: Create Repo on GitHub

Go to [github.com/new](https://github.com/new) and create:
- **Repository name:** `code-review-setup`
- **Description:** "Auto-configure Semble + Code-Review-Graph for any codebase. 85-95% token reduction for Claude Code."
- **Visibility:** Public
- **Add .gitignore:** Node
- **Add README:** (we have one)
- **License:** MIT

### Step 3: Push to GitHub

```bash
git remote add origin https://github.com/YOUR-ORG/code-review-setup.git
git branch -M main
git push -u origin main
```

### Step 4: Usage Instructions

Now anyone can use it:

```bash
# Clone the repo
git clone https://github.com/YOUR-ORG/code-review-setup.git

# In your project
cd /path/to/new-project
node ../code-review-setup/scripts/cli.js init
```

---

## Option 2: NPM Package on GitHub Registry (Better)

Allows installation via npm without cloning. More professional distribution.

### Step 1: Update package.json

```json
{
  "name": "@your-org/code-review-setup",
  "version": "1.0.0",
  "description": "Auto-configure Semble + Code-Review-Graph for any codebase",
  "main": "lib/index.js",
  "bin": {
    "code-review-setup": "scripts/cli.js"
  },
  "repository": {
    "type": "git",
    "url": "https://github.com/YOUR-ORG/code-review-setup.git"
  },
  "publishConfig": {
    "registry": "https://npm.pkg.github.com"
  }
}
```

### Step 2: Create .npmrc (for publishing)

```bash
cat > ~/.npmrc << 'EOF'
@your-org:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=YOUR_GITHUB_TOKEN
EOF
```

Get GitHub token:
1. Go to [github.com/settings/tokens](https://github.com/settings/tokens)
2. Generate new token → `repo`, `write:packages`, `read:packages`
3. Copy token and paste in `~/.npmrc`

### Step 3: Publish to GitHub Registry

```bash
npm publish
```

### Step 4: Usage Instructions

Team members can install globally:

```bash
# Configure npm to use GitHub registry
npm config set @your-org:registry https://npm.pkg.github.com

# Install globally
npm install -g @your-org/code-review-setup

# Use in any project
cd /path/to/project
code-review-setup init
```

Or without global install:

```bash
cd /path/to/project
npx @your-org/code-review-setup init
```

---

## Option 3: Git Submodule (For Internal Teams)

Embed the package directly in your organization's repo. Good for tight version control.

### In Your Organization's Main Repo

```bash
cd /path/to/organization-main-repo

# Add as submodule
git submodule add https://github.com/YOUR-ORG/code-review-setup.git tools/code-review-setup

# Commit
git commit -m "Add code-review-setup as submodule"
git push
```

### For Team Members

```bash
# Clone with submodules
git clone --recurse-submodules https://github.com/YOUR-ORG/main-repo.git

# Or update existing clone
git submodule update --init --recursive
```

### Usage

```bash
cd /path/to/new-project
node ../../tools/code-review-setup/scripts/cli.js init
```

---

## Option 4: Hybrid (Recommended for Organizations)

Maintain on GitHub + Publish to NPM Registry → best of both worlds.

### Setup Flow

```
┌─ GitHub Public Repo (source)
│  └─ code-review-setup/
│     ├── package.json
│     ├── lib/
│     ├── scripts/
│     └── mcp-servers/
│
├─ Push to GitHub
│  └─ git push origin main
│
├─ Publish to NPM Registry
│  └─ npm publish
│
└─ Usage
   ├─ npm install -g @your-org/code-review-setup
   └─ code-review-setup init
```

### Implementation

```bash
# 1. Push to GitHub
git remote add origin https://github.com/YOUR-ORG/code-review-setup.git
git push -u origin main

# 2. Publish to NPM
npm publish

# 3. Tag version
git tag -a v1.0.0 -m "Release version 1.0.0"
git push origin v1.0.0
```

---

## Recommended: Option 2 (NPM Package on GitHub Registry)

**Why this approach?**
- ✅ Easy to install: `npm install -g @your-org/code-review-setup`
- ✅ Easy to use: `code-review-setup init` (CLI available)
- ✅ Professional distribution
- ✅ Version control (can pin to specific version)
- ✅ Works globally without cloning
- ✅ Can be used via `npx` without installation

---

## Complete Setup Instructions (Option 2)

### For Package Owner (You)

#### 1. Prepare Package

```bash
cd /home/ai/Documents/ai_architecture/code-review-setup

# Update package.json
nano package.json
# Change "name": "@your-org/code-review-setup"
# Add publishConfig section (see above)
```

#### 2. Setup GitHub Token

```bash
# Create GitHub token at https://github.com/settings/tokens/new
# Scopes: repo, write:packages, read:packages

# Add to ~/.npmrc
cat >> ~/.npmrc << 'EOF'
@your-org:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=YOUR_GITHUB_TOKEN_HERE
EOF
```

#### 3. Create GitHub Repo

```bash
# Initialize git
git init
git add -A
git commit -m "Initial commit: code-review-setup auto-configuration package"

# Add remote
git remote add origin https://github.com/YOUR-ORG/code-review-setup.git
git branch -M main
git push -u origin main
```

#### 4. Publish to NPM Registry

```bash
npm publish
```

#### 5. Create Release

```bash
# Tag version
git tag -a v1.0.0 -m "Release v1.0.0"
git push origin v1.0.0

# Create GitHub release (go to Releases tab)
# Title: v1.0.0
# Description: Initial release with auto-detection for Python/Node/Monorepo projects
```

### For Team Members

#### Install Globally

```bash
# One-time: Configure npm for GitHub registry
npm config set @your-org:registry https://npm.pkg.github.com

# Install
npm install -g @your-org/code-review-setup

# Verify
code-review-setup --help
```

#### Use in Projects

```bash
cd /path/to/project
code-review-setup init
npm install -g @anthropic-ai/code-review-graph semble
code-review-graph index ...
semble index ...
```

---

## GitHub Actions for Continuous Integration (Optional)

Automatically run tests and publish on new versions.

### `.github/workflows/publish.yml`

```yaml
name: Publish to NPM

on:
  push:
    tags:
      - 'v*'

jobs:
  publish:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v3
      
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
          registry-url: 'https://npm.pkg.github.com'
      
      - run: npm install
      
      - run: npm publish
        env:
          NODE_AUTH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

Then publishing is automatic:
```bash
git tag -a v1.0.1 -m "Bug fix"
git push origin v1.0.1
# GitHub Actions automatically publishes to NPM!
```

---

## Documentation for Users

Add to your GitHub README:

```markdown
## Installation

### Option 1: Global (Recommended)

```bash
npm install -g @your-org/code-review-setup
cd /your/project
code-review-setup init
```

### Option 2: Local

```bash
git clone https://github.com/YOUR-ORG/code-review-setup.git
cd /your/project
node ../code-review-setup/scripts/cli.js init
```

### Option 3: NPX (No Installation)

```bash
cd /your/project
npx @your-org/code-review-setup init
```

## Usage

```bash
# Auto-detect and configure your project
code-review-setup init

# Install the tools
npm install -g @anthropic-ai/code-review-graph semble

# Build indexes
code-review-graph index backend/ --config=.code-review-graph-backend.config.js
semble index frontend/src --index-dir=.semble-index-frontend

# Keep indexes fresh
bash scripts/index-code.sh
```

See [DEPLOYMENT-GUIDE.md](DEPLOYMENT-GUIDE.md) for details.
```

---

## Summary: Quick Decision Matrix

| Approach | Effort | Access | Distribution | Best For |
|----------|--------|--------|--------------|----------|
| **Option 1: Public GitHub** | Low | Clone repo | Manual cloning | Open source, sharing externally |
| **Option 2: NPM Registry** | Medium | `npm install` | Automatic updates | Internal teams, professional use |
| **Option 3: Git Submodule** | Medium | In repo | Submodule update | Single large org repo |
| **Option 4: Hybrid** | Medium | Both | Best coverage | Growing organizations |

**RECOMMENDATION:** Use **Option 2** (NPM on GitHub Registry) for your organization. It's the most professional and easiest for team members to use.

---

## Next Steps

Which option would you like to set up?

1. **Public GitHub Repo** — Anyone can clone and use
2. **GitHub NPM Registry** — Team members `npm install`
3. **Both** — Maximum flexibility

Let me know and I'll help you set it up!
