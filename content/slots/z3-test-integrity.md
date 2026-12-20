Lint looks at the current file. An integrity check compares the tests with the trunk.

Only an integrity check catches deleted tests, rewritten snapshots, weakened assertions, falling test counts and lint rules turned off in config. The [checks post](https://www.paulmduvall.com/automated-checks-in-agentic-factories/#tests-the-agent-cant-fake) gives the case of one focused test that silently skips the rest of a file.

A test that passes before the change proves nothing about the change. So the station runs each added test at the parent commit, and fails the change if the test passes there. The post [Testing for coding agents](https://x.com/addyosmani/status/2133821323004760171) asks the agent for the same habit: watch each new test fail first, and reproduce a bug before fixing it.

Refactors and characterization tests pass at the parent by design. Only the signed task card can mark a task as one of these. The agent cannot exempt its own tests, so the receipt still decides.
