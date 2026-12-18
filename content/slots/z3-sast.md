SAST scans source without running it and fails on findings above a set severity. The [checks post](https://www.paulmduvall.com/automated-checks-in-agentic-factories/#code) notes that it works by pattern. It can miss business-logic flaws such as broken authorization.

That gap is why the [agent reviewer](#z3-agent-reviewer) exists. The spine post keeps SAST and adds the reviewer.
