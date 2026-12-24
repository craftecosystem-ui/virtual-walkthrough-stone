# Sourced by every step's shell (BASH_ENV in light.yml): a question GitHub refuses is asked again, never taken for an answer. Only "there is no such thing" is an answer.
gh() {
  local n err code=1; err="$(mktemp)"
  for n in 20 40 80 160 320 0; do
    if command gh "$@" 2>"$err"; then cat "$err" >&2; rm -f "$err"; return 0; else code=$?; fi
    cat "$err" >&2
    if grep -qiE "no valid artifacts|no artifact matches|could not find|HTTP 404|HTTP 410" "$err" || [ "$n" = 0 ]; then break; fi
    echo "refused, asked again in $n s" >&2; sleep "$n"
  done
  rm -f "$err"; return "$code"
}
