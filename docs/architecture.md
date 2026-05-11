# Architecture cible hD

```mermaid
flowchart TD
  Web["Next.js / React"] --> Gateway["API Gateway"]
  Mobile["React Native / Flutter"] --> Gateway
  Gateway --> Auth["SwissID OIDC / OAuth2"]
  Gateway --> Core["Backend Services"]
  Core --> Pg["PostgreSQL"]
  Core --> Obj["Object Storage Suisse"]
  Core --> Search["OpenSearch"]
  Core --> Audit["Audit immutable"]
  Core --> FHIR["FHIR API"]
  Core --> HL7["HL7 v2 Connectors"]
  Core --> DICOM["DICOM / PACS"]
  FHIR --> Medical["Logiciels médicaux"]
  HL7 --> Legacy["Systèmes existants"]
  DICOM --> Imaging["Radiologie / Echographie"]
```

## Principes

- hébergement suisse
- séparation données relationnelles et fichiers
- chiffrement au repos et en transit
- RBAC strict
- audit de chaque accès
- API REST + FHIR
- stockage DICOM compatible PACS
- indexation documentaire par OpenSearch
