#!/usr/bin/env bash
# Build the signed TWA AAB (android/app-release-bundle.aab).
# Requires bubblewrap (npm i -g @bubblewrap/cli) and a configured JDK 17 + Android SDK.
# Keystore password is read from ~/.config/intelflow/keystore-password (or
# INTELFLOW_KEYSTORE_PASSWORD_FILE). Never commit the keystore or password.
set -euo pipefail
cd "$(dirname "$0")/../android"
PW_FILE="${INTELFLOW_KEYSTORE_PASSWORD_FILE:-$HOME/.config/intelflow/keystore-password}"
if [ ! -f "$PW_FILE" ]; then
  echo "Missing keystore password file: $PW_FILE" >&2
  exit 1
fi
export BUBBLEWRAP_KEYSTORE_PASSWORD="$(cat "$PW_FILE")"
export BUBBLEWRAP_KEY_PASSWORD="$BUBBLEWRAP_KEYSTORE_PASSWORD"
bubblewrap build --skipPwaValidation "$@"
