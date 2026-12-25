---
purpose: "Where Terraform state lives for infra/ and how to recover it"
status: active
last-verified: 2026-12-25
type: guide
---

# Terraform State Recovery

`infra/` is applied by hand; see [its README](../../../infra/README.md).

| Folder         | State                                                |
| -------------- | ---------------------------------------------------- |
| `bootstrap/`   | local file in that folder (not in git): back it up   |
| `envs/nonprod` | `gs://pinyin-pal-nonprod-tfstate`, `terraform/state` |
| `envs/prod`    | `gs://pinyin-pal-prod-tfstate`, `terraform/state`    |

## Recover

1. If a remote state object was damaged, restore an earlier version of it from the bucket.
2. If state is lost, import each resource in `infra/modules/environment` into a fresh state.
3. Run `terraform plan` and read it. Never apply a plan that creates something that already exists, or
   destroys the database.

The old `terraform/` folder manages the stopped setup, in `gs://pinyin-pal-tfstate`. Do not apply it.
