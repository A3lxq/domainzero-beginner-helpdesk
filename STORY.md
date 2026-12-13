# Case File 2: Helpdesk

Case File 1's SSH foothold led one hop further: a credential belonging
to a Meridian helpdesk account, found sitting in a config nobody
thought to scrub. The ticketing portal it unlocks is small, in-house,
and clearly never had a security review.

It doesn't need one to be broken. Its login merges whatever JSON a
client sends straight into its own session object, with no filtering
on the keys that actually matter. That's not a bug Odalys goes looking
for — it's a bug visible from the outside the moment you know to
check.

What falls out of it is a second real credential, deeper in the
helpdesk's own backend. GHOST-0 is starting to look less like one
lapsed account and more like a pattern Meridian never caught.
