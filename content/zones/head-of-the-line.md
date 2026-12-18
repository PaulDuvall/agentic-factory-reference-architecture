Head of the line is where the agent writes code. The team defines the sandbox, not each developer. The agent has no keys, no authority, and no write access to specs, the factory or main.

The [spine post](https://www.paulmduvall.com/the-7-stages-of-securing-the-agentic-software-factory/#2-head-of-the-line-sandboxed-agent) launches one or more agents in a cloud-based, egress allow-listed sandbox. The agents read the signed specs and acceptance criteria, and deterministic hooks help them self-correct.

These slots remove excess access. The later zones stop a bad change that is written anyway.
