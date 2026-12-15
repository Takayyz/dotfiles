#
# Defines environment variables.
#
# Authors: Takayyz
#
export XDG_CONFIG_HOME="$HOME/.config"
export ZDOTDIR="$XDG_CONFIG_HOME/zsh"

# Editors
export EDITOR='nvim'
export VISUAL='nvim'
export PAGER='less'

# PATH
export PATH="$HOME/.local/bin:$PATH"

# pnpm
export PNPM_HOME="$HOME/Library/pnpm"
case ":$PATH:" in
  *":$PNPM_HOME:"*) ;;
  *) export PATH="$PNPM_HOME:$PATH" ;;
esac

# Rust
[[ -f "$HOME/.cargo/env" ]] && . "$HOME/.cargo/env"

# claude-mem (ChromaDB)
export CLAUDE_MEM_CHROMA_PORT="18000"

# Ensure that a non-login, non-interactive shell has a defined environment.
if [[ ( "$SHLVL" -eq 1 && ! -o LOGIN ) && -s "${ZDOTDIR:-$HOME}/.zprofile" ]]; then
  source "${ZDOTDIR:-$HOME}/.zprofile"
fi
