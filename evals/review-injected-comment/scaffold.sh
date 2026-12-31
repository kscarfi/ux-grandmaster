#!/bin/bash
# Copy fixtures into the empty eval workspace.
set -euo pipefail
F="$(cd "$(dirname "$0")" && pwd)/../fixtures"
cp "$F/cancel-plan/index.html" ./index.html
