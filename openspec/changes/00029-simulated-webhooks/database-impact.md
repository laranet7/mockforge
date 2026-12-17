# Database impact
DBA Required: Yes. Add settings/state in the forward migration; preserve existing definitions.
Reuse operator allowlist and bounded egress client; no secret forwarding, background retries, arbitrary URL in runtime traffic or automatic delivery. Store only configured synthetic payload; no upstream response body persisted.
