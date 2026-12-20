Use this station to catch the failures that live between the parts. A mock answers the way its author expects, so a test can pass while the real query fails.

The station runs each dependency the team controls, such as a database or a queue, as a real service. It runs inside the [agent sandbox](2-head-of-the-line.md#z2-agent-sandbox) or the [check runner](#z3-check-runner), never on a shared host.

A service the team does not control gets a stub or the provider's test mode. A real call there would cost money, be slow and reach past the [egress allowlist](2-head-of-the-line.md#z2-egress-allowlist).

Each test seeds its own data and depends on no other test. A test that passes only after another one ran fails once the order changes.

The post [Testing for coding agents](https://x.com/addyosmani/status/2133821323004760171) asks for real services, test modes for outside services and isolated data. [Agent Baseline](https://github.com/agentbaseline/agentbaseline/blob/d842a1bb34a42e9d7c0d54a1b12ead9e0e59e283/software-factory/software-factory.md#sandbox) runs such tests inside the sandbox's own isolation.
