const fs = require('fs');
const path = require('path');

/**
 * Generate Code-Review-Graph config based on project detection
 */
function generateCodeReviewConfig(detection, projectRoot = '.') {
  if (detection.type === 'monorepo') {
    // Separate configs for backend and frontend
    return {
      backend: generateBackendConfig(detection, projectRoot),
      frontend: generateFrontendConfig(detection, projectRoot),
    };
  } else if (detection.type === 'backend') {
    return {
      backend: generateBackendConfig(detection, projectRoot),
    };
  } else if (detection.type === 'frontend') {
    return {
      frontend: generateFrontendConfig(detection, projectRoot),
    };
  }

  return {};
}

function generateBackendConfig(detection, projectRoot) {
  const isMonorepo = detection.hasBackend && detection.hasFrontend;
  const sourceDir = isMonorepo ? './backend' : '.';

  const config = {
    sourceDir,
    entryPoints: [],
    excludePatterns: [
      '**/__pycache__/**',
      '**/.pytest_cache/**',
      '**/.ruff_cache/**',
      '**/alembic/**',
      '**/migrations/**',
      '**/.venv/**',
      '**/venv/**',
      '**/tests/**',
    ],
    fileExtensions: ['.py'],
    analysisDepth: 2,
    outputFormat: 'json',
    enableCache: true,
    cacheDir: './.code-review-graph-cache-backend',
    cacheTTL: 3600,
  };

  // Add framework-specific entry points
  if (detection.backendFramework === 'fastapi') {
    config.entryPoints = [
      `${sourceDir}/main.py`,
      `${sourceDir}/app.py`,
      `${sourceDir}/routes.py`,
      `${sourceDir}/routers/**.py`,
    ];
  } else if (detection.backendFramework === 'django') {
    config.entryPoints = [
      `${sourceDir}/manage.py`,
      `${sourceDir}/urls.py`,
      `${sourceDir}/settings.py`,
    ];
  } else if (detection.backendFramework === 'flask') {
    config.entryPoints = [
      `${sourceDir}/app.py`,
      `${sourceDir}/main.py`,
      `${sourceDir}/routes.py`,
    ];
  }

  return config;
}

function generateFrontendConfig(detection, projectRoot) {
  const isMonorepo = detection.hasBackend && detection.hasFrontend;
  const sourceDir = isMonorepo ? './frontend/src' : './src';

  const config = {
    sourceDir,
    entryPoints: [
      `${sourceDir}/main.jsx`,
      `${sourceDir}/App.jsx`,
      `${sourceDir}/index.jsx`,
    ],
    excludePatterns: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/.next/**',
      '**/*.test.{js,jsx,ts,tsx}',
      '**/__tests__/**',
      '**/.venv/**',
    ],
    fileExtensions: ['.jsx', '.js', '.ts', '.tsx'],
    analysisDepth: 2,
    outputFormat: 'json',
    enableCache: true,
    cacheDir: './.code-review-graph-cache-frontend',
    cacheTTL: 3600,
  };

  return config;
}

/**
 * Generate .sembleignore content
 */
function generateSembleIgnore(detection) {
  const commonIgnores = `# Build artifacts & dependencies
node_modules
__pycache__
.pytest_cache
.ruff_cache
.venv
venv
dist
build
.next
.egg-info

# Environment & secrets
.env
.env.*
!.env.example
.env.local
.env.*.local

# IDE & system
.DS_Store
.vscode
.idea
.vim
*.swp
*.swo
*~

# Project-specific
backups
.cache
.tmp
*.log

# Documentation
docs
*.md
*.html
*.pdf

# Test artifacts
tests/__pycache__
**/tests/__pycache__
**/__tests__/__pycache__
*.test.js
*.test.jsx
*.test.ts
*.test.tsx
`;

  const additionalIgnores = [];

  // Add language/framework-specific ignores
  if (detection.languages.includes('python')) {
    additionalIgnores.push(`# Python-specific
alembic
migrations
.mypy_cache
.ruff_cache
*.pyc`);
  }

  if (detection.languages.includes('javascript')) {
    additionalIgnores.push(`# Node/JS-specific
node_modules
npm-debug.log
yarn-error.log
pnpm-debug.log
.npm
.yarn`);
  }

  if (detection.details.hasDocker) {
    additionalIgnores.push(`# Docker
minio_data
pgdata
mongodb_data
redis_data`);
  }

  return commonIgnores + '\n\n' + additionalIgnores.join('\n\n');
}

/**
 * Generate setup instructions based on detection
 */
function generateSetupInstructions(detection, projectRoot = '.') {
  const instructions = [];

  instructions.push('## Setup Instructions\n');

  if (detection.type === 'monorepo') {
    instructions.push('Your project is a **monorepo** (backend + frontend).');
    instructions.push('I\'ve created separate indexes for cleaner analysis.\n');
    instructions.push('### Step 1: Install tools');
    instructions.push('```bash');
    instructions.push('npm install -g @anthropic-ai/code-review-graph semble');
    instructions.push('```\n');

    instructions.push('### Step 2: Build indexes');
    instructions.push('```bash');
    instructions.push('# Backend (Python analysis)');
    instructions.push('code-review-graph index backend/ --config=.code-review-graph-backend.config.js\n');
    instructions.push('# Frontend (React/TS analysis)');
    instructions.push('semble index frontend/src --index-dir=.semble-index-frontend');
    instructions.push('```\n');

    instructions.push('### Step 3: Update via script');
    instructions.push('```bash');
    instructions.push('bash scripts/index-code.sh  # Keeps both indexes fresh');
    instructions.push('```\n');
  } else if (detection.type === 'backend') {
    instructions.push(`Your project is **backend-only** (${detection.backendFramework || 'Python'}).`);
    instructions.push('```bash');
    instructions.push('npm install -g @anthropic-ai/code-review-graph semble');
    instructions.push('code-review-graph index . --config=.code-review-graph.config.js');
    instructions.push('semble index . --index-dir=.semble-index');
    instructions.push('```\n');
  } else if (detection.type === 'frontend') {
    instructions.push(`Your project is **frontend-only** (${detection.frontendFramework || 'JavaScript'}).`);
    instructions.push('```bash');
    instructions.push('npm install -g semble');
    instructions.push('semble index src --index-dir=.semble-index');
    instructions.push('```\n');
  }

  return instructions.join('\n');
}

module.exports = {
  generateCodeReviewConfig,
  generateBackendConfig,
  generateFrontendConfig,
  generateSembleIgnore,
  generateSetupInstructions,
};
