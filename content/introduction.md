## The argument {#argument}

Agents write code at a speed and volume that people cannot fully review. This architecture takes the position of its sources. The agent authors without authority. The pipeline holds the keys. The receipt, not a reviewer, decides what ships.

People make their judgments once, upstream. They sign the specs that state intent, and they approve the factory itself: its pipeline, checks, deploy policy and agent inputs. Every change after that earns its way to production through evidence. The [receipt post](https://www.paulmduvall.com/no-receipt-no-deploy/#6-sign-once-deploy-continuously) calls this sign once, deploy continuously.

## How to use it {#how-to-use}

1. Pick a [profile](profiles.md). The tracer profile is one thin slot per zone. Baseline adds every MUST slot. Full adds the SHOULD slots.
2. Read the [zone pages](#zones). Each slot states its invariants, the evidence it emits and who may change it.
3. Copy the [conformance template](implementations/template.md) and record, for each slot, the tool and path that fills it.
4. Compare your file with the [coverage matrix](coverage.md) for the reference implementation.

## Layers {#layers}

| Layer | What it is | Where it lives |
|---|---|---|
| Reference architecture | Slots, invariants and evidence. No tools, no code. | This repository |
| Reference implementation | One factory that fills the slots, pinned by SHA | [FACTORY](implementations/factory.md) |
| Reference tenant | One team's repository that runs on that factory | [TENANT](implementations/factory-tenant-export.md) |
| Customer implementation | Your own factory, described by a conformance file | Your repository |

The architecture links to an implementation only through its conformance file. It never depends on one. Tool names appear only as examples, introduced as "include but are not limited to", and are not endorsements.

## Words used here {#words}

| Word | Means |
|---|---|
| Zone | One of the seven places a control sits on the line |
| Plane | Who holds a control: policy, execution, verification or admission |
| Slot | One control a factory needs, independent of any tool |
| Check | An automated test of a change |
| Station | One automated check on the line |
| Gate | A human approval, and only that |
| Stage | A pipeline stage |
| Receipt | The signed record that binds intent, checks and the artifact |
