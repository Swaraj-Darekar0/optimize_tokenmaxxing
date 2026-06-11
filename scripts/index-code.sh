#!/bin/bash
# Maintains Code-Review-Graph and Semble indexes.
# Run this before starting a developer session OR after major commits.
# Usage: bash scripts/index-code.sh

set -e

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

# Color output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}[Index] Updating code indexes...${NC}\n"

# Check if code-review-graph is installed
if ! command -v code-review-graph &> /dev/null; then
    echo -e "${RED}[Error] code-review-graph not found. Install with:${NC}"
    echo "npm install -g @anthropic-ai/code-review-graph"
    exit 1
fi

# Check if semble is installed
if ! command -v semble &> /dev/null; then
    echo -e "${RED}[Error] semble not found. Install with:${NC}"
    echo "npm install -g semble"
    exit 1
fi

# Update Code-Review-Graph (backend) if config exists
if [ -f ".code-review-graph-backend.config.js" ]; then
    echo -e "${BLUE}[Index] Updating Code-Review-Graph (backend)...${NC}"
    if code-review-graph update \
        --config=.code-review-graph-backend.config.js \
        --since=last_index 2>&1 | tee /tmp/crg-update.log | grep -E "(ERROR|WARNING|done)" || true; then
        echo -e "${GREEN}✓ Code-Review-Graph backend updated${NC}\n"
    else
        echo -e "${YELLOW}⊘ Code-Review-Graph update (may need full rebuild)${NC}\n"
    fi
else
    echo -e "${YELLOW}⊘ No .code-review-graph-backend.config.js found${NC}\n"
fi

# Update Code-Review-Graph (frontend) if config exists
if [ -f ".code-review-graph-frontend.config.js" ]; then
    echo -e "${BLUE}[Index] Updating Code-Review-Graph (frontend)...${NC}"
    if code-review-graph update \
        --config=.code-review-graph-frontend.config.js \
        --since=last_index 2>&1 | tee /tmp/crg-fe-update.log | grep -E "(ERROR|WARNING|done)" || true; then
        echo -e "${GREEN}✓ Code-Review-Graph frontend updated${NC}\n"
    else
        echo -e "${YELLOW}⊘ Code-Review-Graph frontend update (may need full rebuild)${NC}\n"
    fi
fi

# Update Semble (frontend) if index exists
if [ -d "frontend/src" ]; then
    echo -e "${BLUE}[Index] Updating Semble (frontend)...${NC}"
    if semble index frontend/src \
        --index-dir=.semble-index-frontend \
        --incremental 2>&1 | tee /tmp/semble-update.log | grep -E "(indexed|ERROR)" || true; then
        echo -e "${GREEN}✓ Semble frontend updated${NC}\n"
    else
        echo -e "${YELLOW}⊘ Semble update (may need full rebuild)${NC}\n"
    fi
elif [ -d "src" ]; then
    echo -e "${BLUE}[Index] Updating Semble (frontend)...${NC}"
    if semble index src \
        --index-dir=.semble-index \
        --incremental 2>&1 | tee /tmp/semble-update.log | grep -E "(indexed|ERROR)" || true; then
        echo -e "${GREEN}✓ Semble frontend updated${NC}\n"
    else
        echo -e "${YELLOW}⊘ Semble update (may need full rebuild)${NC}\n"
    fi
else
    echo -e "${YELLOW}⊘ No frontend/src or src directory found${NC}\n"
fi

# Clear expired caches
echo -e "${BLUE}[Index] Cleaning up caches...${NC}"
find . -maxdepth 2 -name ".code-review-graph-cache*" -mtime +1 -exec rm -rf {} \; 2>/dev/null || true
find . -maxdepth 2 -name ".semble-cache*" -mtime +1 -exec rm -rf {} \; 2>/dev/null || true
echo -e "${GREEN}✓ Cache cleanup complete${NC}\n"

echo -e "${GREEN}✨ All indexes updated. Ready for code review!${NC}\n"
