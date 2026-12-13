# Domain Zero Directory -- Helpdesk

![banner](banner.jpeg)

**Difficulty: Beginner tier.** The second box of **Domain Zero
Directory**, a new 8-tier red-team game -- a separate ladder from
[The Halcyon Protocol](https://github.com/A3lxq?tab=repositories&q=synnefo-)
series, telling one escalating on-prem corporate red-team engagement
against the fictional "Meridian Systems" enterprise.

This box: a real, dependency-free Node.js app with a genuine
prototype-pollution authentication bypass (a naive recursive merge
with no `__proto__`/`constructor`/`prototype` key filtering -- the same
bug class as several real npm-package CVEs, not a contrived stand-in),
leaking a second credential, SSH foothold, and a sudo/GTFOBins (`vi`)
privilege escalation. 10 real flags, no decoys.

> "GHOST-0 was never closed. Whoever opened that ticket thought it was
> one account. It wasn't." — see [`STORY.md`](STORY.md) for the full
> case file.

## Running it

This box is built and provisioned per-team by
[ctf-orchestrator](https://github.com/A3lxq/CTF-orchestrator) (Docker
or Kubernetes backend) -- this repo holds the box's own source
(`docker/Dockerfile`, `docker/app.js`, the per-team `CTF_SECRET`/HMAC
flag scheme) which the orchestrator pulls in as a git submodule under
its own `boxes-src/domainzero-beginner-helpdesk/`.

To build and run it standalone for testing:
```bash
cd docker
docker build -t ctf-boxes/domainzero-beginner-helpdesk:latest .
docker run -d -e CTF_SECRET=<any-string> -p 22:22 -p 5000:5000 \
    ctf-boxes/domainzero-beginner-helpdesk:latest
```

## More

- [`STORY.md`](STORY.md) — the in-universe case file
