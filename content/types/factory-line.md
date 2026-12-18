A factory line changes the factory itself: check code, floors, the receipt schema, releases and the pipeline for the pipeline. It lives in [Plant security](../zones/7-plant-security.md) and in the policy plane.

[Decision 0011](https://github.com/PaulDuvall/factory/blob/80df81396252cb65f92acc922827a9aea63b5a96/docs/decisions/0011-factory-and-tenants.md#repositories) puts the factory in its own repository. Tenants pin it by SHA. Changes to it are high risk, so they get their own pipeline and risk-based approval.

Whether zone 7 detection needs its own plane is an open question in [OPEN-QUESTIONS.md](https://github.com/PaulDuvall/agentic-factory-reference-architecture/blob/main/OPEN-QUESTIONS.md).
