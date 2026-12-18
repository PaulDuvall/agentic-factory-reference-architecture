Lint looks at the current file. An integrity check compares the tests with the trunk.

Only an integrity check catches deleted tests, rewritten snapshots, weakened assertions, falling test counts and lint rules turned off in config. The [checks post](https://www.paulmduvall.com/automated-checks-in-agentic-factories/#tests-the-agent-cant-fake) gives the case of one focused test that silently skips the rest of a file.
