# Software Factory Principles

1. **Verification Is Critical Infrastructure**: Spend the majority of tokens proving the real user path works, not generating code blindly.
2. **Supervisor Never Codes**: Matcha orchestrates, routes, and enforces quality gates; specialists execute single responsibilities so accountability is unambiguous.
3. **One Bug, One PR**: Small, isolated PRs make video review fast, failures localized, and rollbacks trivial.
4. **No Video, No Merge**: "It compiles" or "unit tests pass" is necessary but never sufficient for runtime/UI changes.
5. **Make Every Mistake Only Once**: Fix the defect -> scrub all copied bad examples across the repo -> add a hard Lint/CI rule -> record only un-automatable nuance in `brain/lessons/`.
6. **Hard Rules Beat Soft Rules**: Prompts and markdown rules drift under context pressure; compilers, linters, CODEOWNERS, and CI gates do not.
7. **Human Owns High-Blast-Radius Boundaries**: Auth, permissions, billing, payments, secrets, and factory policies always pause at `Needs You`.
