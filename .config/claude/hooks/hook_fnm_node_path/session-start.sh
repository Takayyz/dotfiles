#!/bin/bash

# CLAUDE_ENV_FILE に node-path.sh を source する行を追記する。resume / clear / compact でも再実行されるので重複は避ける。
# 他のフックが書いた行を消さないよう、上書きではなく追記にする。

[ -n "$CLAUDE_ENV_FILE" ] || exit 0

line='[ -f "$HOME/.claude/hooks/hook_fnm_node_path/node-path.sh" ] && source "$HOME/.claude/hooks/hook_fnm_node_path/node-path.sh"'

grep -qxF "$line" "$CLAUDE_ENV_FILE" 2>/dev/null || printf '%s\n' "$line" >> "$CLAUDE_ENV_FILE"
