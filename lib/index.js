/**
 * Main entry point for code-review-setup module
 */

module.exports = {
  detectProject: require('./detect-project').detectProject,
  generateCodeReviewConfig: require('./generate-config').generateCodeReviewConfig,
  generateSembleIgnore: require('./generate-config').generateSembleIgnore,
  generateSetupInstructions: require('./generate-config').generateSetupInstructions,
};
