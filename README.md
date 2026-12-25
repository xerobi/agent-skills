# Xerobi Labs Agent Skills

Skills for AI coding agents, maintained by [Xerobi Labs](https://xerobi.com). They follow the [Agent Skills](https://agentskills.io/) format.

## Skills

| Skill                           | Use it for                                                           |
| ------------------------------- | -------------------------------------------------------------------- |
| `xerobi-react-best-practices`   | Writing, reviewing and refactoring React and Next.js for performance |
| `xerobi-composition-patterns`   | Component APIs, compound components, boolean prop sprawl             |
| `xerobi-react-view-transitions` | Page, route and shared element animations                            |
| `xerobi-react-native`           | React Native and Expo performance, UI and structure                  |
| `xerobi-web-design-guidelines`  | UI, accessibility and UX reviews                                     |
| `xerobi-writing-guidelines`     | Documentation and prose reviews                                      |

## Install

```bash
# From xerobi.com
npx skills add https://xerobi.com

# From GitHub
npx skills add xerobi/agent-skills

# One skill
npx skills add xerobi/agent-skills --skill xerobi-react-best-practices
```

## Develop

Requires Node 22 or later.

```bash
npm ci
npm run new -- my-skill "Group"   # scaffold skills/xerobi-my-skill
npm run reference                 # regenerate REFERENCE.md files
npm run validate                  # check all skills
npm run preview                   # serve the discovery index locally
```

## Publishing

A push to `main` builds `dist/` and deploys it as a Cloudflare Worker with static assets on the routes in `wrangler.jsonc`.

| URL                                                       | Content                                                              |
| --------------------------------------------------------- | -------------------------------------------------------------------- |
| `https://www.xerobi.com/agent-skills/<skill-name>/<file>` | Any file of a skill, such as `SKILL.md` or `rules/async-parallel.md` |
| `https://www.xerobi.com/agent-skills/<skill-name>.tar.gz` | The whole skill, for skills with more than one file                  |
| `https://xerobi.com/.well-known/agent-skills/index.json`  | Discovery index used by `npx skills add`                             |

Deploying needs:

- `xerobi.com` as a zone in your Cloudflare account, with proxied DNS records for the apex and `www`
- Any apex-to-`www` redirect rule must leave `/.well-known/` alone
- The repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`

## License

[MIT](LICENSE). Some skills include third-party work: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
