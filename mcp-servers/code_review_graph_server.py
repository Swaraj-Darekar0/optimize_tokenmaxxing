"""
MCP Server exposing Code-Review-Graph operations.
Allows Claude Code to analyze code impact and dependencies.

Install: npm install -g @anthropic-ai/code-review-graph
Run: python code_review_graph_server.py
"""

import subprocess
import json
import logging
import sys
from typing import Optional

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class CodeReviewGraphMCP:
    """Wrapper around code-review-graph CLI tool."""

    def __init__(self, config_path: str = '.code-review-graph-backend.config.js'):
        self.config_path = config_path
        self.check_installation()

    def check_installation(self):
        """Verify code-review-graph is installed."""
        try:
            result = subprocess.run(
                ['code-review-graph', '--version'],
                capture_output=True,
                text=True,
                timeout=5
            )
            if result.returncode != 0:
                raise RuntimeError("code-review-graph not installed")
        except Exception as e:
            logger.error(
                f"code-review-graph not found. Install with: "
                f"npm install -g @anthropic-ai/code-review-graph"
            )
            raise

    def analyze(self, file_path: str, depth: int = 2) -> dict:
        """Analyze a single file's dependencies."""
        try:
            cmd = [
                'code-review-graph',
                'analyze',
                file_path,
                f'--depth={depth}',
                f'--config={self.config_path}',
                '--format=json',
            ]
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
            if result.returncode != 0:
                return {'error': result.stderr, 'file': file_path}
            return json.loads(result.stdout)
        except json.JSONDecodeError as e:
            return {'error': f"Invalid JSON response: {str(e)}", 'file': file_path}
        except Exception as e:
            logger.error(f"analyze() failed for {file_path}: {e}")
            return {'error': str(e), 'file': file_path}

    def blast_radius(self, file_path: str) -> dict:
        """Compute all files affected by a change."""
        try:
            cmd = [
                'code-review-graph',
                'impact',
                file_path,
                f'--config={self.config_path}',
                '--format=json',
            ]
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
            if result.returncode != 0:
                return {'error': result.stderr, 'file': file_path}
            return json.loads(result.stdout)
        except Exception as e:
            logger.error(f"blast_radius() failed for {file_path}: {e}")
            return {'error': str(e), 'file': file_path}

    def trace_call(self, from_file: str, to_file: str) -> dict:
        """Find the call path from one file to another."""
        try:
            cmd = [
                'code-review-graph',
                'trace',
                from_file,
                to_file,
                f'--config={self.config_path}',
                '--format=json',
            ]
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
            if result.returncode != 0:
                return {'error': result.stderr}
            return json.loads(result.stdout)
        except Exception as e:
            logger.error(f"trace_call() failed: {e}")
            return {'error': str(e)}

    def to_mcp_tools(self) -> list:
        """Convert to MCP tool definitions."""
        return [
            {
                "name": "analyze_file_dependencies",
                "description": "Analyze dependencies for a single file (imports, calls, etc)",
                "inputSchema": {
                    "type": "object",
                    "properties": {
                        "file_path": {
                            "type": "string",
                            "description": "Path relative to repo root (e.g., backend/se/agents/loop.py)"
                        },
                        "depth": {
                            "type": "integer",
                            "description": "Analysis depth: 1=direct, 2=transitive, 3=full",
                            "default": 2
                        }
                    },
                    "required": ["file_path"]
                }
            },
            {
                "name": "compute_blast_radius",
                "description": "Compute all files affected by changing a given file",
                "inputSchema": {
                    "type": "object",
                    "properties": {
                        "file_path": {
                            "type": "string",
                            "description": "Path to changed file"
                        }
                    },
                    "required": ["file_path"]
                }
            },
            {
                "name": "trace_call_path",
                "description": "Find the call path from one file to another",
                "inputSchema": {
                    "type": "object",
                    "properties": {
                        "from_file": {
                            "type": "string",
                            "description": "Source file path"
                        },
                        "to_file": {
                            "type": "string",
                            "description": "Target file path"
                        }
                    },
                    "required": ["from_file", "to_file"]
                }
            }
        ]


# HTTP server example (optional, for serving via REST API)
if __name__ == '__main__':
    import argparse

    parser = argparse.ArgumentParser(description='Code-Review-Graph MCP Server')
    parser.add_argument('--config', default='.code-review-graph-backend.config.js',
                        help='Path to code-review-graph config')
    parser.add_argument('--port', type=int, default=9000,
                        help='HTTP server port (optional)')

    args = parser.parse_args()

    logger.info(f"Initializing Code-Review-Graph MCP with config: {args.config}")
    mcp = CodeReviewGraphMCP(config_path=args.config)
    logger.info("✓ Code-Review-Graph MCP ready")

    # Print tool definitions
    print(json.dumps(mcp.to_mcp_tools(), indent=2))
