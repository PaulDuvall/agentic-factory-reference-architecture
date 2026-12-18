Context and settings files steer the agent before it writes anything. Hidden Unicode characters in them can carry instructions people cannot see.

The [checks post](https://www.paulmduvall.com/automated-checks-in-agentic-factories/#guardrails-the-agent-cant-loosen) asks for a check that fails on those characters. It also fails on settings that turn off hooks or auto-approve tool servers. Managed settings cover local configuration the pipeline never sees.
