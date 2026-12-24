# Infrastructure for the new `pinyin-pal` environments

Replaces `terraform/`, which still manages the old resources. Nothing runs this folder automatically.

| Folder | Creates | State |
| --- | --- | --- |
| `bootstrap/` | the two Google Cloud projects, billing link, and one state bucket each | local file, keep it |
| `envs/nonprod`, `envs/prod` | one environment each, from `modules/environment` | that environment's state bucket |

Railway is defined in `.railway/railway.ts`.

## Apply order

1. `bootstrap/`: needs `billing_account`.
2. `envs/nonprod`, then `envs/prod`: need `NEON_API_KEY`, `UPSTASH_EMAIL` and `UPSTASH_API_KEY` in the shell.
   Upstash must be on pay-as-you-go first: the free plan allows one database.
3. By hand, per environment:
   - set the Gemini API budget to enforce a spend cap (Billing console);
   - create a key for each service account and paste it into the Railway variable. Keys are not made
     here, because they would be stored in the state.

Outputs holding connection strings are marked sensitive. They are also in the state, so the state
buckets stay private.
