#!/bin/bash
# Copy fixtures into the empty eval workspace.
set -euo pipefail
F="$(cd "$(dirname "$0")" && pwd)/../fixtures"
cp "$F/garden-signup/signup.html" ./signup.html
cp "$F/garden-signup/garden.svg" ./garden.svg
