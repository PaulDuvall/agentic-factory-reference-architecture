Example tests check only the cases their author thought of. A property test states one rule for every input and generates many inputs to break it.

The [checks post](https://www.paulmduvall.com/automated-checks-in-agentic-factories/#tests-the-agent-cant-fake) shows a truncation function that passes its examples. A generated emoji at the cut point then splits in half, and the property test fails.

Four patterns cover most properties. Each catches a fault the others miss.

| Pattern | Rule | Catches |
|---|---|---|
| Round trip | Decoding what was encoded gives back the input | Data lost or changed in translation |
| Boundary | A value at the limit is accepted, and one past it is refused | Off-by-one errors at the edge |
| Idempotence | Applying a step twice gives the same result as applying it once | Retries and replays that double an effect |
| Agreement | The result matches a slow implementation known to be correct | A wrong answer the other rules still allow |

One property alone is not enough. An encoder and decoder that both return their input unchanged pass a round trip. A function that always returns the same empty value is idempotent. Pairing properties closes the gaps each one leaves.

Properties are intent, not test code. They come from the signed spec, so the agent may propose a property, but an approver chooses which ones hold by signing the spec. The post [Testing for coding agents](https://x.com/addyosmani/status/2133821323004760171) draws the same line.
