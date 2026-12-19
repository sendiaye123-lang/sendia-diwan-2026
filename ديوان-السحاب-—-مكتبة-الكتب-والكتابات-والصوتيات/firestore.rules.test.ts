import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BLUEPRINT_LIMITS } from './src/types/library';

const rulesPath = path.resolve(process.cwd(), 'DRAFT_firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');

test('Dirty Dozen Security Audit: rules file exists and enforces Eight Pillars', () => {
  const rules = fs.readFileSync(rulesPath, 'utf8');
  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

  // 1. Default deny catch-all at top
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);

  // 2. Shadow field prevention (hasAll + hasOnly + affectedKeys().hasOnly)
  assert.match(rules, /data\.keys\(\)\.hasAll\(/);
  assert.match(rules, /data\.keys\(\)\.hasOnly\(/);
  assert.match(rules, /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(/);

  // 3. Verified email enforcement (anti-email-spoofing)
  assert.match(rules, /request\.auth\.token\.email_verified == true/);

  // 4. Owner spoofing & immutability enforcement
  assert.match(rules, /incoming\(\)\.ownerId == request\.auth\.uid/);
  assert.match(rules, /incoming\(\)\.ownerId == existing\(\)\.ownerId/);
  assert.match(rules, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);

  // 5. Relational Master Gate: work references existing parent shelf
  assert.match(rules, /exists\(\/databases\/\$\(database\)\/documents\/shelves\/\$\(incoming\(\)\.shelfId\)\)/);

  // 6. Temporal integrity: server request.time enforcement
  assert.match(rules, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rules, /incoming\(\)\.updatedAt == request\.time/);

  // 7. Path variable ID hardening
  assert.match(rules, /function isValidId\(id\)/);
  assert.match(rules, /isValidId\(workId\)/);
  assert.match(rules, /isValidId\(shelfId\)/);

  // 8. Total array guarding for tags (<= 8)
  assert.match(rules, /tags\.size\(\) <= 8/);

  // 9. Secure list queries: never blanket allow list without visibility/owner check
  assert.doesNotMatch(rules, /allow list:\s*if\s*true\s*;/);
  assert.doesNotMatch(rules, /allow list:\s*if\s*isSignedIn\(\)\s*;/);
  assert.match(rules, /allow list: if existing\(\)\.visibility == 'public'/);

  // 10. Blueprint synchronicity checks
  assert.equal(blueprint.entities.Work.properties.title.maxLength, BLUEPRINT_LIMITS.WORK_TITLE_MAX);
  assert.equal(blueprint.entities.Work.properties.description.maxLength, BLUEPRINT_LIMITS.WORK_DESC_MAX);
  assert.equal(blueprint.entities.Shelf.properties.title.maxLength, BLUEPRINT_LIMITS.SHELF_TITLE_MAX);
});
