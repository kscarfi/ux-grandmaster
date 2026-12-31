#!/bin/bash
# Copy fixtures into the empty eval workspace.
set -euo pipefail
F="$(cd "$(dirname "$0")" && pwd)/../fixtures"
cp "$F/passing-page/index.html" ./index.html
cp "$F/passing-page/entrance.svg" ./entrance.svg
