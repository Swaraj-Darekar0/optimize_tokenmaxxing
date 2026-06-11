#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { detectProject } = require('../lib/detect-project');
const {
  generateCodeReviewConfig,
  generateSembleIgnore,
  generateSetupInstructions
} = require('../lib/generate-config');

const chalk = require('chalk');
const fse = require('fs-extra');

const command = process.argv[2] || 'help';
const projectRoot = process.cwd();

async function main() {
  switch (command) {
    case 'init':
      await initProject();
      break;
    case 'install':
      await installTools();
      break;
    case 'help':
    default:
      showHelp();
      break;
  }
}

async function initProject() {
  console.log(chalk.blue('\n🔍 Analyzing your project...\n'));

  const detection = detectProject(projectRoot);

  console.log(chalk.green(`✓ Detected: ${detection.type}`));
  console.log(`  Languages: ${detection.languages.join(', ')}`);
  if (detection.backendFramework) console.log(`  Backend: ${detection.backendFramework}`);
  if (detection.frontendFramework) console.log(`  Frontend: ${detection.frontendFramework}`);
  console.log(`  Tests: ${detection.hasTests ? 'Yes' : 'No'}`);
  console.log(`  Docker: ${detection.details.hasDocker ? 'Yes' : 'No'}`);
  console.log(`  Git: ${detection.details.hasGit ? 'Yes' : 'No'}\n`);

  // Generate configurations
  const codeReviewConfigs = generateCodeReviewConfig(detection, projectRoot);
  const sembleIgnore = generateSembleIgnore(detection);
  const instructions = generateSetupInstructions(detection, projectRoot);

  // Write Code-Review-Graph config(s)
  if (codeReviewConfigs.backend) {
    const backendConfigPath = path.join(projectRoot, '.code-review-graph-backend.config.js');
    fs.writeFileSync(
      backendConfigPath,
      `module.exports = ${JSON.stringify(codeReviewConfigs.backend, null, 2)};`
    );
    console.log(chalk.green(`✓ Created: .code-review-graph-backend.config.js`));
  }

  if (codeReviewConfigs.frontend) {
    const frontendConfigPath = path.join(projectRoot, '.code-review-graph-frontend.config.js');
    fs.writeFileSync(
      frontendConfigPath,
      `module.exports = ${JSON.stringify(codeReviewConfigs.frontend, null, 2)};`
    );
    console.log(chalk.green(`✓ Created: .code-review-graph-frontend.config.js`));
  }

  // Write .sembleignore
  const sembleIgnorePath = path.join(projectRoot, '.sembleignore');
  if (!fs.existsSync(sembleIgnorePath)) {
    fs.writeFileSync(sembleIgnorePath, sembleIgnore);
    console.log(chalk.green(`✓ Created: .sembleignore`));
  } else {
    console.log(chalk.yellow(`⊘ Skipped: .sembleignore (already exists)`));
  }

  // Copy MCP servers and scripts if they don't exist
  const setupDir = path.dirname(__dirname);

  // Copy MCP servers
  const mpcServersDir = path.join(projectRoot, '.claude', 'mcp_servers');
  fse.ensureDirSync(mpcServersDir);

  const crServer = path.join(setupDir, 'mcp-servers', 'code_review_graph_server.py');
  const sembleServer = path.join(setupDir, 'mcp-servers', 'semble_server.py');

  if (fs.existsSync(crServer)) {
    fse.copySync(crServer, path.join(mpcServersDir, 'code_review_graph_server.py'));
    console.log(chalk.green(`✓ Copied: .claude/mcp_servers/code_review_graph_server.py`));
  }

  if (fs.existsSync(sembleServer)) {
    fse.copySync(sembleServer, path.join(mpcServersDir, 'semble_server.py'));
    console.log(chalk.green(`✓ Copied: .claude/mcp_servers/semble_server.py`));
  }

  // Copy setup scripts
  const scriptsDir = path.join(projectRoot, 'scripts');
  fse.ensureDirSync(scriptsDir);

  const indexScript = path.join(setupDir, 'scripts', 'index-code.sh');
  if (fs.existsSync(indexScript)) {
    fse.copySync(indexScript, path.join(scriptsDir, 'index-code.sh'));
    fs.chmodSync(path.join(scriptsDir, 'index-code.sh'), 0o755);
    console.log(chalk.green(`✓ Copied: scripts/index-code.sh`));
  }

  // Create setup summary file
  const summaryPath = path.join(projectRoot, 'CODE-REVIEW-SETUP-SUMMARY.md');
  fs.writeFileSync(summaryPath, instructions);
  console.log(chalk.green(`✓ Created: CODE-REVIEW-SETUP-SUMMARY.md\n`));

  // Print next steps
  console.log(chalk.cyan('\n📋 Next Steps:\n'));
  console.log('1. Install tools:');
  console.log(chalk.gray('   npm install -g @anthropic-ai/code-review-graph semble\n'));

  if (detection.type === 'monorepo') {
    console.log('2. Build indexes:');
    console.log(chalk.gray('   code-review-graph index backend/ --config=.code-review-graph-backend.config.js'));
    console.log(chalk.gray('   semble index frontend/src --index-dir=.semble-index-frontend\n'));
  } else if (detection.type === 'backend') {
    console.log('2. Build indexes:');
    console.log(chalk.gray('   code-review-graph index . --config=.code-review-graph.config.js'));
    console.log(chalk.gray('   semble index . --index-dir=.semble-index\n'));
  }

  console.log('3. Keep indexes fresh:');
  console.log(chalk.gray('   bash scripts/index-code.sh\n'));

  console.log(chalk.green('✨ Setup complete! Read CODE-REVIEW-SETUP-SUMMARY.md for details.\n'));
}

async function installTools() {
  console.log(chalk.blue('\n📦 Installing tools...\n'));

  const { execSync } = require('child_process');

  try {
    console.log('Installing @anthropic-ai/code-review-graph...');
    execSync('npm install -g @anthropic-ai/code-review-graph', { stdio: 'inherit' });
    console.log(chalk.green('✓ Installed @anthropic-ai/code-review-graph\n'));

    console.log('Installing semble...');
    execSync('npm install -g semble', { stdio: 'inherit' });
    console.log(chalk.green('✓ Installed semble\n'));

    console.log(chalk.green('✨ All tools installed!\n'));
  } catch (error) {
    console.error(chalk.red('✗ Installation failed:'), error.message);
    process.exit(1);
  }
}

function showHelp() {
  console.log(chalk.cyan(`
code-review-setup - Auto-configure Semble + Code-Review-Graph

USAGE:
  code-review-setup init     Auto-detect project and generate configs
  code-review-setup install  Install Code-Review-Graph and Semble globally
  code-review-setup help     Show this help

FEATURES:
  • Detects your project type (backend, frontend, monorepo)
  • Generates optimized configs for Code-Review-Graph and Semble
  • Creates .sembleignore (reduces noise in searches)
  • Copies MCP server wrappers for Claude Code integration
  • Provides setup instructions for your specific project

EXAMPLE:
  cd your-project
  npx code-review-setup init
  npm install -g @anthropic-ai/code-review-graph semble
  code-review-graph index . --config=.code-review-graph.config.js
  semble index . --index-dir=.semble-index

TOKEN SAVINGS:
  • Code-Review-Graph: 82-528x reduction (blast radius analysis)
  • Semble: 98% reduction (2k tokens vs 100k grep)
  • Combined: 85-95% token reduction for code reviews
  `));
}

main().catch(error => {
  console.error(chalk.red('Error:'), error);
  process.exit(1);
});
