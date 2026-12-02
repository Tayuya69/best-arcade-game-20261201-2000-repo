# Starshell Harvest

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Tayuya69/best-arcade-game-20261201-2000-repo/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Tayuya69/best-arcade-game-20261201-2000-repo/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for the [best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

## The game

Night on the lagoon. You steer a little skiff under a lantern mast and
catch the star-shells that fall from the sky — each one a glowing pearl
worth points, and catching them in a row builds a combo up to x8. But the
lagoon is not kind: drift mines fall with the shells, and from wave 2 the
storm eels sweep across the water, bright-eyed and fast. A mine that
grazes past your hull pays a near-miss bonus; a shield pickup blocks one
hit; a lodestone pulls shells toward you.

- **Steer:** Arrow keys / A D, or move the mouse — the skiff follows it.
- **Dash:** Space or Shift — a burst of speed to escape an eel or lunge for a shell (1.3s cooldown, gauge top-left).
- **Golden sun-shells:** rare, fast, worth 50 x combo — the prize to chase.
- **Shell showers:** from wave 2, bursts of shells rain down at once.
- **Pause:** P or Esc. **Restart:** Enter or click.
- **Score:** top centre. **Lives:** lanterns, top-left corner. **Wave:** top-right.
- **Game over** shows the final score, the wave reached, shells caught and
  best combo, then one keypress sails again.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Static files only — no build step, no network requests, no libraries.
The screenshots in `screenshots/` are real renders of this code, staged
with `?shot=start|play|wave|end&seed=7`.

## License

MIT — see [LICENSE](LICENSE).
