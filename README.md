# hD Medical Platform MVP

MVP de plateforme médicale suisse pour gérer les dossiers patients, les documents médicaux, les rôles professionnels, les rendez-vous, les consentements, l’audit et les bases d’interopérabilité FHIR/HL7/DICOM.

Cette version est un socle de développement sans dépendances externes pour pouvoir être lancé rapidement. Elle prépare l’évolution vers Next.js, NestJS/FastAPI, PostgreSQL, Object Storage suisse, OpenSearch, SwissID et connecteurs médicaux.

## Lancement local

```powershell
node apps/api/server.js
```

Puis ouvrir :

```text
http://localhost:4000
```

## Modules inclus

- API backend Node.js
- portail web MVP
- rôles : patient, médecin, infirmière, imagerie, laboratoire, administrateur
- patients
- consultations / notes médicales
- soins infirmiers
- documents médicaux
- rendez-vous
- consentements
- audit d’accès
- endpoints FHIR de démonstration
- schéma PostgreSQL cible
- OpenAPI MVP
- Docker Compose cible

## Important sécurité

Ce code est un MVP de base. Pour production médicale suisse : SwissID réel, MFA, chiffrement AES-256, TLS, RBAC strict, audit immuable, consentements vérifiables, sauvegardes chiffrées, tests de sécurité et conformité nLPD sont obligatoires.
