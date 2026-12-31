#!/bin/bash
# Copy fixtures into the empty eval workspace.
set -euo pipefail
F="$(cd "$(dirname "$0")" && pwd)/../fixtures"
cp "$F/ab-results/results.csv" ./results.csv
