#!/usr/bin/env bash
# Checks that every exercise fails as shipped and passes with its solution.
# Each exercise must also have a hint. CI runs this script.
# Run it from the repository root: scripts/check-exercises.sh
set -u

root=$(cd "$(dirname "$0")/.." && pwd)
current="$root/.bloodlings/current"
errors=0

# run_test FILE: test FILE alone. Put the compiler output in $output.
run_test() {
    mkdir -p "$current"
    rm -f "$current"/*.blood
    cp "$1" "$current/"
    output=$(cd "$root" && blood test 2>&1)
}

problem() {
    echo "✗ $1"
    errors=$((errors + 1))
}

blood --version
(cd "$root" && blood pkg fetch) || exit 1

for exercise in "$root"/exercises/*.blood; do
    name=$(basename "$exercise" .blood)
    solution="$root/solutions/$name.blood"
    [ -f "$root/hints/$name.txt" ] || problem "$name: hints/$name.txt is missing"
    if [ ! -f "$solution" ]; then
        problem "$name: solutions/$name.blood is missing"
        continue
    fi
    if run_test "$exercise"; then
        problem "$name: the exercise passes as shipped, but it must fail"
    fi
    if run_test "$solution"; then
        echo "✓ $name"
    else
        problem "$name: the solution does not pass"
        printf '%s\n' "$output"
    fi
done

for solution in "$root"/solutions/*.blood; do
    name=$(basename "$solution" .blood)
    [ -f "$root/exercises/$name.blood" ] || problem "$name: solution has no exercise"
done

rm -f "$current"/*.blood
if [ "$errors" -gt 0 ]; then
    echo "$errors problem(s) found."
    exit 1
fi
echo "All exercises fail as shipped and pass with their solutions."
