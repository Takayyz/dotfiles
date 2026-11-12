#!/bin/bash
# Open Google Calendar with terminal-browser in a new herdr tab.
# A tiled tab is used instead of a popup because popup panes lack kitty graphics.
set -euo pipefail

HERDR="${HERDR_BIN_PATH:-herdr}"

workspace_args=()
if [[ -n "${HERDR_ACTIVE_WORKSPACE_ID:-}" ]]; then
  workspace_args=(--workspace "$HERDR_ACTIVE_WORKSPACE_ID")
fi

pane_id=$("$HERDR" tab create "${workspace_args[@]}" --label calendar --focus |
  jq -r '.result.root_pane.pane_id')

"$HERDR" pane run "$pane_id" "terminal-browser open calendar.google.com"
