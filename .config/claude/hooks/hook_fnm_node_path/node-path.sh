# Claude Code の Bash ツールは対話シェルの fnm フックを持ち越さないため、
# CLAUDE_ENV_FILE 経由でコマンドごとに source され、カレントディレクトリに合う Node を PATH の先頭に置く。
# fnm を都度起動すると fnm_multishells にシンボリックリンクが溜まるので、fnm は呼ばずにインストール先を直接参照する。

# カレントディレクトリから親へ .node-version / .nvmrc を探し、記載バージョンの fnm インストール先を PATH の先頭に置く。
# 完全なバージョン指定 (24.22.1 / v24.22.1) のみ解決し、見つからない・未インストールなら fnm の PATH を外すだけにする。
_claude_fnm_node_path() {
  local dir="$PWD" file="" version="" bin="" rest="$PATH:" entry="" cleaned=""

  while [ -z "$file" ]; do
    if [ -f "$dir/.node-version" ]; then
      file="$dir/.node-version"
    elif [ -f "$dir/.nvmrc" ]; then
      file="$dir/.nvmrc"
    elif [ "$dir" = "/" ] || [ -z "$dir" ]; then
      break
    else
      dir="${dir%/*}"
      [ -z "$dir" ] && dir="/"
    fi
  done

  if [ -n "$file" ]; then
    IFS= read -r version < "$file"
    version="${version//[[:space:]]/}"
    version="${version#v}"
    bin="${FNM_DIR:-$HOME/.local/share/fnm}/node-versions/v$version/installation/bin"
  fi

  while [ -n "$rest" ]; do
    entry="${rest%%:*}"
    rest="${rest#*:}"
    case "$entry" in
      */fnm/node-versions/*|*/fnm_multishells/*) ;;
      *) cleaned="${cleaned:+$cleaned:}$entry" ;;
    esac
  done

  if [ -n "$version" ] && [ -x "$bin/node" ]; then
    PATH="$bin:$cleaned"
  else
    PATH="$cleaned"
  fi
  export PATH
  hash -r
}

_claude_fnm_node_path

if [ -n "$ZSH_VERSION" ]; then
  autoload -Uz add-zsh-hook
  add-zsh-hook chpwd _claude_fnm_node_path
fi
