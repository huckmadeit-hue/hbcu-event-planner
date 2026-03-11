#!/bin/bash
cd "$(dirname "$0")"
echo ""
echo "  ⚾  HBCU Week Trip Planner"
echo "  ──────────────────────────────"
echo "  Starting server..."
echo ""

if [ -z "$ANTHROPIC_API_KEY" ]; then
  if [ -f .env ]; then
    export $(cat .env | xargs)
  else
    echo "  ⚠️  No ANTHROPIC_API_KEY found."
    echo "  Create a .env file with: ANTHROPIC_API_KEY=sk-..."
    echo ""
  fi
fi

echo "  ✓  Open http://localhost:8000 in your browser"
echo ""
python -m uvicorn server.app:app --reload --host 0.0.0.0 --port 8000
