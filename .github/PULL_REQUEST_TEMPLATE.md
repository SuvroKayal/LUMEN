## Summary
Briefly explain what this PR changes and why.

## Type of Change
- [ ] Bug fix (`fix`)
- [ ] New feature (`feat`)
- [ ] Refactor (`refactor`)
- [ ] Documentation (`docs`)
- [ ] Tests (`test`)
- [ ] CI / Repository config (`chore`)

## Verification
- [ ] `backend\.venv\Scripts\python.exe -m pytest backend\tests -v`
- [ ] `npm test`
- [ ] `npm run test:engine`
- [ ] `npm run build`
- [ ] `git diff --check`

## Safety & Quality Checklist
- [ ] No `.env`, API keys, tokens, or local `.db` files are staged.
- [ ] Deterministic circuit engines remain authoritative (AI never overrides outputs).
- [ ] Live vs. mocked verification status is described honestly.
