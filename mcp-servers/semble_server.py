"""
MCP Server exposing Semble search operations.
Allows Claude Code to perform semantic code search.

Install: npm install -g semble
Run: python semble_server.py
"""

import subprocess
import json
import logging
import sys
from typing import Optional, List

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class SembleMCP:
    """Wrapper around Semble CLI tool."""

    def __init__(self, index_dir: str = '.semble-index-frontend'):
        self.index_dir = index_dir
        self.check_installation()

    def check_installation(self):
        """Verify semble is installed."""
        try:
            result = subprocess.run(
                ['semble', '--version'],
                capture_output=True,
                text=True,
                timeout=5
            )
            if result.returncode != 0:
                raise RuntimeError("semble not installed")
        except Exception as e:
            logger.error(
                f"semble not found. Install with: npm install -g semble"
            )
            raise

    def index(self, paths: Optional[List[str]] = None) -> dict:
        """Build or rebuild the search index."""
        try:
            cmd = ['semble', 'index', f'--index-dir={self.index_dir}']
            if paths:
                cmd.extend(paths)

            result = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
            if result.returncode != 0:
                return {'error': result.stderr}

            return {
                'success': True,
                'output': result.stdout,
                'index_dir': self.index_dir
            }
        except Exception as e:
            logger.error(f"index() failed: {e}")
            return {'error': str(e)}

    def search(
        self,
        query: str,
        file_filter: Optional[str] = None,
        max_results: int = 20
    ) -> dict:
        """Semantic search across indexed code."""
        try:
            cmd = [
                'semble',
                'search',
                query,
                f'--index-dir={self.index_dir}',
                f'--max-results={max_results}',
                '--format=json',
            ]
            if file_filter:
                cmd.append(f'--file-filter={file_filter}')

            result = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
            if result.returncode != 0:
                return {'error': result.stderr, 'query': query}

            return json.loads(result.stdout)
        except json.JSONDecodeError as e:
            return {'error': f"Invalid JSON response: {str(e)}", 'query': query}
        except Exception as e:
            logger.error(f"search() failed for query '{query}': {e}")
            return {'error': str(e), 'query': query}

    def find_similar(self, file_path: str, max_results: int = 10) -> dict:
        """Find code similar to a given file."""
        try:
            cmd = [
                'semble',
                'similar',
                file_path,
                f'--index-dir={self.index_dir}',
                f'--max-results={max_results}',
                '--format=json',
            ]
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
            if result.returncode != 0:
                return {'error': result.stderr, 'file': file_path}

            return json.loads(result.stdout)
        except Exception as e:
            logger.error(f"find_similar() failed for {file_path}: {e}")
            return {'error': str(e), 'file': file_path}

    def to_mcp_tools(self) -> list:
        """Convert to MCP tool definitions."""
        return [
            {
                "name": "search_code",
                "description": "Search indexed code using natural language or code snippets",
                "inputSchema": {
                    "type": "object",
                    "properties": {
                        "query": {
                            "type": "string",
                            "description": "Natural language query or code snippet (e.g., 'chat message handler' or '@register_tool')"
                        },
                        "file_filter": {
                            "type": "string",
                            "description": "Optional regex to narrow search (e.g., '.*agents.*')"
                        },
                        "max_results": {
                            "type": "integer",
                            "description": "Max results to return",
                            "default": 20
                        }
                    },
                    "required": ["query"]
                }
            },
            {
                "name": "find_similar_code",
                "description": "Find code similar to a given file (useful for deduplication)",
                "inputSchema": {
                    "type": "object",
                    "properties": {
                        "file_path": {
                            "type": "string",
                            "description": "Reference file path"
                        },
                        "max_results": {
                            "type": "integer",
                            "description": "Max similar files to return",
                            "default": 10
                        }
                    },
                    "required": ["file_path"]
                }
            },
            {
                "name": "index_code",
                "description": "Build or rebuild search index for specified paths",
                "inputSchema": {
                    "type": "object",
                    "properties": {
                        "paths": {
                            "type": "array",
                            "items": {"type": "string"},
                            "description": "Paths to index (e.g., ['frontend/src/components'])"
                        }
                    }
                }
            }
        ]


# HTTP server example (optional, for serving via REST API)
if __name__ == '__main__':
    import argparse

    parser = argparse.ArgumentParser(description='Semble MCP Server')
    parser.add_argument('--index-dir', default='.semble-index-frontend',
                        help='Path to semble index directory')
    parser.add_argument('--port', type=int, default=9001,
                        help='HTTP server port (optional)')

    args = parser.parse_args()

    logger.info(f"Initializing Semble MCP with index dir: {args.index_dir}")
    mcp = SembleMCP(index_dir=args.index_dir)
    logger.info("✓ Semble MCP ready")

    # Print tool definitions
    print(json.dumps(mcp.to_mcp_tools(), indent=2))
