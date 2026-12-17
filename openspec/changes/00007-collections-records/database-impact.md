# Database impact

DBA Required: Yes. Add Collection and MockRecord tables, seed JSON text, unique environment/basePath and collection/recordKey; foreign keys restrict environment deletion and cascade only owned records when explicitly deleting a collection. Limit 1000 records, 16 KiB/record.
