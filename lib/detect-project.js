const fs = require('fs');
const path = require('path');

/**
 * Detects project structure and type
 * Returns: { type, hasBackend, hasFrontend, languages, packageManagers }
 */
function detectProject(rootDir = '.') {
  const detection = {
    type: 'unknown',
    hasBackend: false,
    hasFrontend: false,
    hasTests: false,
    languages: [],
    packageManagers: [],
    backendFramework: null,
    frontendFramework: null,
    details: {},
  };

  // Check for Python backend
  const pyFiles = findFiles(rootDir, /\.py$/, ['venv', '__pycache__', '.venv']);
  if (pyFiles.length > 5) {
    detection.hasBackend = true;
    detection.languages.push('python');

    // Detect Python framework
    if (fileContains(rootDir, 'requirements.txt', ['fastapi', 'flask', 'django'])) {
      if (fileContains(rootDir, 'requirements.txt', 'fastapi')) {
        detection.backendFramework = 'fastapi';
      } else if (fileContains(rootDir, 'requirements.txt', 'django')) {
        detection.backendFramework = 'django';
      } else if (fileContains(rootDir, 'requirements.txt', 'flask')) {
        detection.backendFramework = 'flask';
      }
    }
  }

  // Check for Node/React frontend
  const jsFiles = findFiles(rootDir, /\.(jsx?|tsx?)$/, ['node_modules', 'dist', 'build']);
  if (jsFiles.length > 5) {
    detection.hasFrontend = true;
    if (!detection.languages.includes('javascript')) {
      detection.languages.push('javascript');
    }

    // Detect frontend framework
    if (fs.existsSync(path.join(rootDir, 'frontend', 'package.json'))) {
      const pkgContent = JSON.parse(
        fs.readFileSync(path.join(rootDir, 'frontend', 'package.json'), 'utf8')
      );
      if (pkgContent.dependencies?.react) {
        detection.frontendFramework = 'react';
      } else if (pkgContent.dependencies?.vue) {
        detection.frontendFramework = 'vue';
      } else if (pkgContent.dependencies?.svelte) {
        detection.frontendFramework = 'svelte';
      } else if (pkgContent.dependencies?.next) {
        detection.frontendFramework = 'nextjs';
      }
    }
  }

  // Check for tests
  if (fs.existsSync(path.join(rootDir, 'tests')) ||
      fs.existsSync(path.join(rootDir, 'backend', 'tests')) ||
      fs.existsSync(path.join(rootDir, 'frontend', '__tests__'))) {
    detection.hasTests = true;
  }

  // Detect package managers
  if (fs.existsSync(path.join(rootDir, 'package.json'))) {
    detection.packageManagers.push('npm');
  }
  if (fs.existsSync(path.join(rootDir, 'pyproject.toml')) ||
      fs.existsSync(path.join(rootDir, 'requirements.txt'))) {
    detection.packageManagers.push('pip');
  }

  // Determine project type
  if (detection.hasBackend && detection.hasFrontend) {
    detection.type = 'monorepo'; // Backend + Frontend
  } else if (detection.hasBackend) {
    detection.type = 'backend';
  } else if (detection.hasFrontend) {
    detection.type = 'frontend';
  }

  detection.details = {
    pythonFiles: pyFiles.length,
    javascriptFiles: jsFiles.length,
    hasDocker: fs.existsSync(path.join(rootDir, 'docker-compose.yml')),
    hasGit: fs.existsSync(path.join(rootDir, '.git')),
  };

  return detection;
}

/**
 * Find files matching pattern, excluding certain directories
 */
function findFiles(dir, pattern, exclude = []) {
  const results = [];

  function walk(currentPath) {
    if (!fs.existsSync(currentPath)) return;

    const files = fs.readdirSync(currentPath);

    files.forEach(file => {
      const fullPath = path.join(currentPath, file);

      // Skip excluded dirs
      if (exclude.some(ex => fullPath.includes(ex))) {
        return;
      }

      try {
        const stat = fs.statSync(fullPath);
        if (stat.isDirectory()) {
          walk(fullPath);
        } else if (pattern.test(file)) {
          results.push(fullPath);
        }
      } catch (e) {
        // Skip files we can't read
      }
    });
  }

  walk(dir);
  return results;
}

/**
 * Check if any file in directory contains keywords
 */
function fileContains(dir, filename, keywords) {
  const filePath = path.join(dir, filename);
  if (!fs.existsSync(filePath)) return false;

  const content = fs.readFileSync(filePath, 'utf8');
  const keywordArray = Array.isArray(keywords) ? keywords : [keywords];

  return keywordArray.some(keyword => content.includes(keyword));
}

module.exports = {
  detectProject,
  findFiles,
  fileContains,
};
