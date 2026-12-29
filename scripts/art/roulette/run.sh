# Paints every special's pictures: bash scripts/art/roulette/run.sh [names]
export PYTHONPATH=scripts/art/roulette; python3 -B scripts/art/roulette/beasts.py; python3 -B scripts/art/roulette/things.py "$@"
