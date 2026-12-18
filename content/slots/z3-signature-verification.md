This check is what makes a protected path protected. The [checks post](https://www.paulmduvall.com/automated-checks-in-agentic-factories/#guardrails-the-agent-cant-loosen) lists check configs, the dependency allowlist, context files and independent tests among those paths.

Without it, the agent could rewrite acceptance criteria to match its code. The receipt post's [scenario B18](https://www.paulmduvall.com/no-receipt-no-deploy/#the-agent-loosens-its-own-checks) shows the check catching an unsigned pipeline edit.
