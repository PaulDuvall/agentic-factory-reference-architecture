A second agent on a different model writes acceptance tests from the signed spec. It also writes holdout tests the coding agent never sees, and the pipeline caps the agent's retries.

The [checks post](https://www.paulmduvall.com/automated-checks-in-agentic-factories/#how-it-goes-bad) shows why. An agent's own tests reached a 98% mutation score and still matched only its reading of the spec. The receipt records which agent and model wrote each test.
