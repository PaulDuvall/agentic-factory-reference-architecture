Admission checks the signature, the signer, the artifact digest and the commit. It also checks that every spec ID traces to a signed spec and that every required check passed.

The [replayed receipt case](https://www.paulmduvall.com/no-receipt-no-deploy/#a-replayed-receipt) shows why each field is compared. A valid signature for an older commit with the same digest is still refused. Admission must also run where a package arrives, or a release that skips the pipeline goes unchecked.
