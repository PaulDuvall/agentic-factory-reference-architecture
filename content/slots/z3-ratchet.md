The mutation check reads whatever threshold its config holds. Lowering the threshold would therefore pass it. The ratchet fails any threshold below its historical maximum, and that maximum lives outside the agent's write access.

[Signatures](#z3-signature-verification) decide who may change the config. The [checks post](https://www.paulmduvall.com/automated-checks-in-agentic-factories/#guardrails-the-agent-cant-loosen) has the ratchet block a lower threshold even in a signed change.
