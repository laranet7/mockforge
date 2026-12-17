# Database impact
DBA Required: Yes. Reuse existing project, environment, mock endpoint, collection and record tables; no schema change or migration. One transaction creates demo data with validated definitions and reset snapshot, rolling back on failure. Each creation is isolated; normal collection reset remains explicit.
