Provenance records how and where the pipeline built an artifact, and from which commit. The [receipt post](https://www.paulmduvall.com/no-receipt-no-deploy/#the-receipt-in-my-factory) uses SLSA provenance as one of two signed statements about the artifact.

The attest job holds no long-lived key. A short-lived certificate names the repository, workflow, branch and commit, as the [signature section](https://www.paulmduvall.com/no-receipt-no-deploy/#why-the-signature-is-trustworthy) shows.
