Trace fails in three cases. A commit has no requirement reference, a requirement has no test, or an exported function has no requirement.

The [checks post](https://www.paulmduvall.com/automated-checks-in-agentic-factories/#tests-the-agent-cant-fake) gives the example of a login fix that also exports every user record. No requirement authorizes that export, so trace fails and nothing deploys.
