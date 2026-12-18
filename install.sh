#!/usr/bin/env bash
set -euo pipefail

REPO_OWNER="rodaddy"
REPO_NAME="rTech-themes"
REPO_REF="${RTECH_THEMES_REF:-main}"
RAW_BASE="https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/${REPO_REF}/themes"
THEMES_DIR="${T3_THEMES_DIR:-${HOME}/.t3/userdata/themes}"

ALL_THEMES=(
  rtech-light
  rtech-space-teal
  rtech-space-violet
  rtech-space-amber
  rtech-space-rose
  rtech-magma
  rtech-bioluminescence
  rtech-noir
  rtech-abyssal-bio
  rtech-neon-noir
  rtech-city-rain
  rtech-diwali
  rtech-fall
  rtech-halloween
  rtech-thanksgiving
  rtech-christmas
  rtech-winter
  rtech-ufo-abduction
  rtech-ufo-area51
  rtech-ufo-mothership
  rtech-ufo-roswell
  rtech-genesis
  rtech-prairie
  rtech-obsidian
)

usage() {
  cat <<EOF
Install rTech themes for T3 Code.

Usage:
  install.sh [options]

Options:
  --theme <id>   Install or uninstall a specific pack theme (repeatable).
                 Defaults to all 24 pack themes if omitted.
  --dir <path>   Target T3 themes directory (default: ~/.t3/userdata/themes)
  --list         List available theme IDs
  --uninstall    Remove the installed rTech pack theme(s) from the target directory
  -h, --help     Show this help
EOF
}

is_known_theme() {
  local needle="$1"
  local item
  for item in "${ALL_THEMES[@]}"; do
    if [[ "$item" == "$needle" ]]; then
      return 0
    fi
  done
  return 1
}

SELECTED=()
LIST_ONLY=0
UNINSTALL=0
DIR_SET=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --theme)
      if [[ $# -lt 2 || -z "$2" || "$2" == -* ]]; then
        echo "Error: --theme requires a theme ID (run --list to see valid IDs)" >&2
        exit 1
      fi
      SELECTED+=("$2")
      shift 2
      ;;
    --dir)
      if [[ $# -lt 2 || -z "$2" ]]; then
        echo "Error: --dir requires a directory path" >&2
        exit 1
      fi
      case "$2" in
        --theme|--dir|--list|--uninstall|-h|--help)
          echo "Error: --dir requires a directory path, got flag '$2'" >&2
          exit 1
          ;;
      esac
      THEMES_DIR="$2"
      DIR_SET=1
      shift 2
      ;;
    --list)
      LIST_ONLY=1
      shift
      ;;
    --uninstall)
      UNINSTALL=1
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 1
      ;;
  esac
done

if [[ "$LIST_ONLY" -eq 1 ]]; then
  if [[ "$UNINSTALL" -eq 1 || ${#SELECTED[@]} -gt 0 || "$DIR_SET" -eq 1 ]]; then
    echo "Error: --list cannot be combined with --uninstall, --theme, or --dir" >&2
    exit 1
  fi
  printf '%s\n' "${ALL_THEMES[@]}"
  exit 0
fi

# Validate every requested theme ID against the pack allowlist before touching disk
if [[ ${#SELECTED[@]} -gt 0 ]]; then
  for id in "${SELECTED[@]}"; do
    if ! is_known_theme "$id"; then
      echo "Error: unknown theme ID '${id}'. Run with --list to see valid IDs." >&2
      exit 1
    fi
  done
else
  SELECTED=("${ALL_THEMES[@]}")
fi

# Normalize leading-dash directory paths so utilities never parse them as flags
if [[ "$THEMES_DIR" == -* ]]; then
  THEMES_DIR="./${THEMES_DIR}"
fi

if [[ "$UNINSTALL" -eq 1 ]]; then
  removed=0
  for id in "${SELECTED[@]}"; do
    target="${THEMES_DIR}/${id}.json"
    if [[ -d "$target" && ! -L "$target" ]]; then
      echo "Error: refusing to remove directory '${target}'" >&2
      exit 1
    fi
    if [[ -f "$target" || -L "$target" ]]; then
      rm -- "$target"
      removed=$((removed + 1))
    fi
  done
  echo "Removed ${removed} rTech theme(s) from ${THEMES_DIR}."
  exit 0
fi

if [[ -e "$THEMES_DIR" && ! -d "$THEMES_DIR" ]]; then
  echo "Error: target path '${THEMES_DIR}' exists and is not a directory" >&2
  exit 1
fi
mkdir -p -- "$THEMES_DIR"

SCRIPT_DIR=""
if [[ -n "${BASH_SOURCE[0]:-}" && -f "${BASH_SOURCE[0]}" ]]; then
  SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
fi

TMP_FILE=""
cleanup_tmp() {
  if [[ -n "$TMP_FILE" && -f "$TMP_FILE" ]]; then
    rm -- "$TMP_FILE"
  fi
}
trap cleanup_tmp EXIT

installed=0
for id in "${SELECTED[@]}"; do
  dest="${THEMES_DIR}/${id}.json"
  if [[ -d "$dest" && ! -L "$dest" ]]; then
    echo "Error: destination '${dest}' is a directory; cannot overwrite" >&2
    exit 1
  fi

  TMP_FILE="$(mktemp "${THEMES_DIR}/.${id}.json.XXXXXX")"
  if [[ -n "$SCRIPT_DIR" && -f "${SCRIPT_DIR}/themes/${id}.json" ]]; then
    cp -- "${SCRIPT_DIR}/themes/${id}.json" "$TMP_FILE"
  else
    curl -fsSL "${RAW_BASE}/${id}.json" -o "$TMP_FILE"
  fi

  if [[ ! -s "$TMP_FILE" ]]; then
    echo "Error: downloaded/copied theme '${id}' is empty" >&2
    exit 1
  fi

  # Remove an existing symlink before moving so mv never moves into a symlinked directory
  if [[ -L "$dest" ]]; then
    rm -- "$dest"
  fi
  mv -f -- "$TMP_FILE" "$dest"
  TMP_FILE=""
  installed=$((installed + 1))
done

total_json=$(find "$THEMES_DIR" -maxdepth 1 -name '*.json' 2>/dev/null | wc -l | tr -d ' ')
echo "Installed ${installed} rTech theme(s) into ${THEMES_DIR}."
if [[ "$total_json" -gt 32 ]]; then
  echo "Note: ${THEMES_DIR} has ${total_json} theme files; T3 Code loads up to 32." >&2
fi
echo "Select a theme in T3 Code (Settings -> Appearance) or run:"
echo "  t3 theme set rtech-obsidian"
