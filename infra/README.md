# Infrastructure for the new `pinyin-pal` environments

Replaces `terraform/`, which still manages the old resources. Nothing runs this folder automatically.

| Folder                      | Creates                                                                | State                           |
| --------------------------- | ---------------------------------------------------------------------- | ------------------------------- |
| `bootstrap/`                | the two Google Cloud projects, billing link, and one state bucket each | local file, keep it             |
| `envs/nonprod`, `envs/prod` | one environment each, from `modules/environment`                       | that environment's state bucket |

Railway is set up by hand, not from this folder: `.railway/railway.ts` describes the old, stopped project.

Redis is not managed here. `pinyin-pal-nonprod` and `pinyin-pal-prod` were made once in Upstash (Singapore,
pay-as-you-go, TLS, eviction on, $20 monthly cap each); change them in the Upstash console. Put each
database's `rediss://` address in that environment's `REDIS_URL`.

## Apply order

1. `bootstrap/`: needs `billing_account`.
2. `envs/nonprod`, then `envs/prod`: need `NEON_API_KEY` in the shell.
3. By hand, per environment:
   - set the Gemini API budget to enforce a spend cap (Billing console);
   - create a key for each service account and paste it into the Railway variable. Keys are not made
     here, because they would be stored in the state.

Outputs holding connection strings are marked sensitive. They are also in the state, so the state
buckets stay private.
