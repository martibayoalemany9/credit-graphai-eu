# credit-ratings.graphai.eu

EU map of private ACCIS-style credit bureaus and public central registers.

The studio is behind a **GCP OAuth** login wall (Google account from project `poetic-sentinel-402405`). After Google signs the user in, the email must be on `CREDIT_ALLOWED_EMAILS`.

Peer search studio: [credit-search.graphai.eu](https://credit-search.graphai.eu) (Clerk). This host uses GCP OAuth, not Clerk.

## Auth env

See `.env.example`. Redirect URI on the GCP OAuth web client:

```
https://credit-ratings.graphai.eu/api/auth/callback
https://credit.graphai.eu/api/auth/callback
https://credit-graphai-eu.vercel.app/api/auth/callback
```

Catalog: [SITES.md](https://github.com/martibayoalemany9/graphai/blob/main/SITES.md).
