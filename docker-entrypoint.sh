#!/bin/sh
set -eu

# Railway/Fly mount a fresh volume owned by root. The application must not run
# as root, so fix ownership of the mount and then drop privileges. On subsequent
# boots the top-level directory is already owned by node and the recursive chown
# is skipped, which keeps startup fast when uploads are large.
if [ "$(id -u)" = "0" ]; then
  data_dir="$(dirname "${DATABASE_PATH:-/var/data/ellipse.db}")"
  upload_dir="${UPLOAD_DIR:-/var/data/uploads}"
  mkdir -p "$data_dir" "$upload_dir"

  if [ "$(stat -c %u "$data_dir")" != "1000" ]; then
    chown -R node:node "$data_dir"
  fi

  exec gosu node "$@"
fi

exec "$@"
