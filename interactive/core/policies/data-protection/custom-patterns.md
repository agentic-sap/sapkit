# Customer-Specific PII Patterns
<!-- tier: minimal -->
<!-- action: warn -->

Customer extension tables in the `Z*`/`Y*` namespace commonly hold PII or sensitive business data. Which ones actually do must be assessed project by project; record the concrete Z-table names in `.sapkit/blocklist-extend.txt` or in this file.

This file deliberately has no blanket `Z*` / `Y*` row. The hook reads the first cell of every table row as a rule, so such a row would flag every customer table under every profile instead of the tables that actually hold PII (D-183).

| Pattern | Description | Why |
|---------|-------------|-----|
| `ZHR_*` | Typical customer HR extensions | Employee PII |
| `ZPA_*` | Typical customer HR extensions | Employee PII |
| `ZCUST_*` | Customer-master extensions | Customer PII |
| `ZKNA_*` | Customer-master extensions | Customer PII |
| `ZLFA_*` | Vendor-master extensions | Vendor PII |
| `ZVEND_*` | Vendor-master extensions | Vendor PII |

> Whenever a new Z-table appears, the developer/consultant MUST judge whether it belongs on this blocklist and append it there before anything is extracted.
