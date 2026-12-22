#!/bin/sh
set -eu
cd "$(dirname "$0")"
root=$(pwd -P)
port=${PORT:-9341}

if [ ! -f dist/index.html ]; then
  echo 'Missing dist/index.html. Run npm run build first.' >&2
  exit 1
fi

# Only replace the dedicated server pane in this checkout.
if tmux has-session -t '=zeppelins' 2>/dev/null; then
  pane=$(tmux list-panes -s -t '=zeppelins' -F '#{pane_id}|#{pane_current_path}|#{pane_start_command}')
  id=${pane%%|*}
  if [ "$pane" != "$id|$root|\"python3 server.py\"" ]; then
    echo 'The zeppelins session does not match the server in this checkout. Leaving it untouched.' >&2
    exit 1
  fi
  tmux respawn-pane -k -t "$id" -c "$root" -e "PORT=$port" -e FOREST_CAPTURE=1 'python3 server.py'
else
  id=$(tmux new-session -d -P -F '#{pane_id}' -s zeppelins -c "$root" -e "PORT=$port" -e FOREST_CAPTURE=1 'python3 server.py')
fi
# server.py prints the URL only after binding its listening socket.
for attempt in 1 2 3 4 5; do
  sleep 1
  output=$(tmux capture-pane -p -t "$id" 2>/dev/null) || break
  case "$output" in
    *"Zeppelin is available at "*) printf '%s\n' "$output" | sed '/^$/d'; exit 0 ;;
  esac
done
echo "Could not confirm server startup. Check port $port and try python3 server.py for diagnostics." >&2
exit 1
